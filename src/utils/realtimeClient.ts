export type RealtimeEventHandler = (event: Record<string, unknown>) => void;

export interface RealtimeConnectionState {
  connected: boolean;
  reconnecting: boolean;
  connectedClients: number;
}

class RubiRealtimeClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private attempt = 0;
  private outboundQueue: Record<string, unknown>[] = [];
  private listeners = new Set<RealtimeEventHandler>();
  private statusListeners = new Set<(status: RealtimeConnectionState) => void>();
  private identity: { userId: string; username: string; name: string } = {
    userId: '',
    username: '',
    name: '',
  };
  private currentState: RealtimeConnectionState = {
    connected: false,
    reconnecting: false,
    connectedClients: 0,
  };

  subscribe(handler: RealtimeEventHandler): () => void {
    this.listeners.add(handler);
    return () => this.listeners.delete(handler);
  }

  subscribeStatus(handler: (status: RealtimeConnectionState) => void): () => void {
    this.statusListeners.add(handler);
    handler(this.currentState);
    return () => this.statusListeners.delete(handler);
  }

  private emitStatus(patch: Partial<RealtimeConnectionState>) {
    this.currentState = { ...this.currentState, ...patch };
    for (const listener of this.statusListeners) {
      listener(this.currentState);
    }
  }

  connect(identity: { userId: string; username: string; name: string }): void {
    if (typeof window === 'undefined') return;
    const identityChanged =
      this.identity.userId !== identity.userId ||
      this.identity.username !== identity.username ||
      this.identity.name !== identity.name;
    this.identity = identity;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      if (identityChanged) {
        this.send({ type: 'client:hello', ...this.identity });
      }
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.attempt = 0;
        this.emitStatus({ connected: true, reconnecting: false });
        socket.send(JSON.stringify({ type: 'client:hello', ...this.identity }));

        while (this.outboundQueue.length > 0 && socket.readyState === WebSocket.OPEN) {
          const queued = this.outboundQueue.shift();
          if (queued) socket.send(JSON.stringify(queued));
        }

        if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = window.setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25_000);
      };

      socket.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data)) as Record<string, unknown>;
          if (typeof parsed.connectedClients === 'number') {
            this.emitStatus({ connectedClients: parsed.connectedClients });
          }
          for (const listener of this.listeners) {
            listener(parsed);
          }
        } catch {
          // Ignore malformed WS frame
        }
      };

      socket.onclose = () => {
        if (this.heartbeatTimer !== null) {
          window.clearInterval(this.heartbeatTimer);
          this.heartbeatTimer = null;
        }
        this.ws = null;
        this.emitStatus({ connected: false, reconnecting: true });
        this.scheduleReconnect();
      };

      socket.onerror = () => {
        // Closed handler handles exponential-backoff retry
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (typeof window === 'undefined' || this.reconnectTimer !== null) return;
    const delayMs = Math.min(8000, 1000 * Math.pow(1.6, this.attempt));
    this.attempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(this.identity);
    }, delayMs);
  }

  send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
      return;
    }
    if (payload.type !== 'chat:typing' && payload.type !== 'ping') {
      this.outboundQueue = [...this.outboundQueue.slice(-49), payload];
    }
  }

  getStatus(): RealtimeConnectionState {
    return this.currentState;
  }

  forceReconnect(): void {
    this.attempt = 0;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close error
      }
      this.ws = null;
    }
    this.connect(this.identity);
  }

  disconnect(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.emitStatus({ connected: false, reconnecting: false });
  }
}

export const realtimeClient = new RubiRealtimeClient();
