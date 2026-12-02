import 'dotenv/config';
import express from 'express';
import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  buildInstantSupportAiReply,
  type SupportAssistantMode,
} from './src/utils/supportAiFallback.ts';
import { buildProjectZipBuffer } from './src/utils/sourceBundle.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const distDir = path.join(__dirname, 'dist');
const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && hasBuiltDist);
const RUNTIME_STORE_PATH = path.join(os.tmpdir(), 'rubichat-online-store-v1.json');

interface ServerStore {
  chatMessages: Record<string, Array<Record<string, unknown>>>;
  posts: Array<Record<string, unknown>>;
  stories: Array<Record<string, unknown>>;
  reports: Array<Record<string, unknown>>;
  supportTickets: Array<Record<string, unknown>>;
  directoryUsers: Array<Record<string, unknown>>;
  calls: Array<Record<string, unknown>>;
  ownerApps: Array<Record<string, unknown>>;
  broadcasts: Array<Record<string, unknown>>;
  registeredPhones: string[];
  latestAppVersion: string;
  lastSeenByUsername: Record<string, string>;
}

function normalizeServerPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const pZero = '۰'.charCodeAt(0);
  const aZero = '٠'.charCodeAt(0);
  let s = raw
    .trim()
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - pZero))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - aZero))
    .replace(/[\s\-()]/g, '');
  if (s.startsWith('+98')) s = `0${s.slice(3)}`;
  else if (s.startsWith('0098')) s = `0${s.slice(4)}`;
  else if (/^989\d{9}$/.test(s)) s = `0${s.slice(2)}`;
  else if (/^9\d{9}$/.test(s)) s = `0${s}`;
  return s;
}

function loadServerStore(): ServerStore {
  try {
    if (fs.existsSync(RUNTIME_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_STORE_PATH, 'utf8')) as Partial<ServerStore>;
      const isSeededPostId = (id: unknown) =>
        typeof id === 'string' && /^post-[1-5]$/.test(id);
      const isSeededStoryId = (id: unknown) =>
        typeof id === 'string' && /^(?:st-me|st-[1-4])$/.test(id);
      const isSeededChatId = (id: unknown) =>
        typeof id === 'string' &&
        ['chat-sara', 'chat-group-dev', 'chat-channel-news', 'chat-niloofar', 'chat-channel-cinema'].includes(id);

      const cleanChats: Record<string, Array<Record<string, unknown>>> = {};
      if (parsed.chatMessages && typeof parsed.chatMessages === 'object') {
        for (const [cid, list] of Object.entries(parsed.chatMessages)) {
          if (!isSeededChatId(cid) && Array.isArray(list)) {
            cleanChats[cid] = list;
          }
        }
      }

      const phonesSet = new Set<string>(['09023542281']);
      if (Array.isArray(parsed.registeredPhones)) {
        for (const p of parsed.registeredPhones) {
          const norm = normalizeServerPhone(p);
          if (/^09\d{9}$/.test(norm)) phonesSet.add(norm);
        }
      }
      if (Array.isArray(parsed.directoryUsers)) {
        for (const u of parsed.directoryUsers) {
          const norm = normalizeServerPhone(u?.phone);
          if (/^09\d{9}$/.test(norm)) phonesSet.add(norm);
        }
      }

      return {
        chatMessages: cleanChats,
        posts: Array.isArray(parsed.posts) ? parsed.posts.filter((p) => !isSeededPostId(p?.id)) : [],
        stories: Array.isArray(parsed.stories) ? parsed.stories.filter((s) => !isSeededStoryId(s?.id)) : [],
        reports: Array.isArray(parsed.reports)
          ? parsed.reports.filter((r) => typeof r?.id !== 'string' || !r.id.startsWith('rep-seed-'))
          : [],
        supportTickets: Array.isArray(parsed.supportTickets)
          ? parsed.supportTickets.filter((t) => t?.id !== 'sup-sara-1')
          : [],
        directoryUsers: Array.isArray(parsed.directoryUsers) ? parsed.directoryUsers : [],
        calls: Array.isArray(parsed.calls) ? parsed.calls : [],
        ownerApps: Array.isArray(parsed.ownerApps) ? parsed.ownerApps : [],
        broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
        registeredPhones: Array.from(phonesSet),
        latestAppVersion:
          typeof parsed.latestAppVersion === 'string' && parsed.latestAppVersion.trim()
            ? parsed.latestAppVersion.trim()
            : '8.0.0',
        lastSeenByUsername:
          parsed.lastSeenByUsername && typeof parsed.lastSeenByUsername === 'object'
            ? parsed.lastSeenByUsername
            : {},
      };
    }
  } catch {
    // Ignore corrupted cache
  }
  return {
    chatMessages: {},
    posts: [],
    stories: [],
    reports: [],
    supportTickets: [],
    directoryUsers: [],
    calls: [],
    ownerApps: [],
    broadcasts: [],
    registeredPhones: ['09023542281'],
    latestAppVersion: '8.0.0',
    lastSeenByUsername: {},
  };
}

let persistTimer: NodeJS.Timeout | null = null;
function schedulePersistStore(store: ServerStore): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.writeFileSync(RUNTIME_STORE_PATH, JSON.stringify(store));
    } catch {
      // Ignore disk write failure
    }
  }, 400);
}

function getPersianNowTime(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 5);
  }
}

function normalizeHandle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .trim();
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

function extractMetaContent(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
        'i'
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
        'i'
      ),
    ];
    for (const pattern of patterns) {
      const match = pattern.exec(html);
      if (match?.[1]) {
        const clean = decodeHtmlEntities(match[1]);
        if (clean) return clean;
      }
    }
  }
  return undefined;
}

interface MediaAssetEntry {
  buffer: Buffer;
  mimeType: string;
  createdAtMs: number;
}

interface WsClientMeta {
  clientId: string;
  ws: WebSocket;
  userId: string;
  username: string;
  name: string;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const store = loadServerStore();
  const mediaAssets = new Map<string, MediaAssetEntry>();
  const wsClients = new Map<WebSocket, WsClientMeta>();

  const MEDIA_STORAGE_DIR = path.join(os.tmpdir(), 'rubichat-media-v1');
  try {
    fs.mkdirSync(MEDIA_STORAGE_DIR, { recursive: true });
  } catch {
    // Fallback to in-memory cache if tmpdir is unwritable
  }

  const isAllowedMediaMime = (mimeType: string): boolean => {
    const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
    return (
      /^(image|video|audio|text)\//.test(cleanMime) ||
      /^application\/(pdf|zip|x-zip-compressed|vnd\.android\.package-archive|octet-stream|json|msword|vnd\.openxmlformats-officedocument\..+|vnd\.rar|x-rar-compressed)$/.test(
        cleanMime
      )
    );
  };

  const persistMediaAsset = (buffer: Buffer, rawMimeType: string) => {
    const mimeType = rawMimeType.split(';')[0].trim().toLowerCase() || 'application/octet-stream';
    if (mediaAssets.size >= 36) {
      const oldestKey = mediaAssets.keys().next().value;
      if (oldestKey) mediaAssets.delete(oldestKey);
    }
    const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const createdAtMs = Date.now();
    mediaAssets.set(mediaId, { buffer, mimeType, createdAtMs });
    try {
      fs.writeFileSync(path.join(MEDIA_STORAGE_DIR, `${mediaId}.bin`), buffer);
      fs.writeFileSync(
        path.join(MEDIA_STORAGE_DIR, `${mediaId}.meta.json`),
        JSON.stringify({ mimeType, createdAtMs, bytes: buffer.length })
      );
    } catch {
      // Keep RAM entry even if disk cache fails
    }
    return {
      id: mediaId,
      url: `/api/media/${mediaId}`,
      bytes: buffer.length,
      mimeType,
    };
  };

  const loadMediaAsset = (rawId: string): MediaAssetEntry | null => {
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(rawId)) return null;
    const cached = mediaAssets.get(rawId);
    if (cached) return cached;
    try {
      const binPath = path.join(MEDIA_STORAGE_DIR, `${rawId}.bin`);
      const metaPath = path.join(MEDIA_STORAGE_DIR, `${rawId}.meta.json`);
      if (fs.existsSync(binPath)) {
        const buffer = fs.readFileSync(binPath);
        let mimeType = 'application/octet-stream';
        let createdAtMs = Date.now();
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
            mimeType?: string;
            createdAtMs?: number;
          };
          if (typeof meta.mimeType === 'string' && meta.mimeType) mimeType = meta.mimeType;
          if (typeof meta.createdAtMs === 'number') createdAtMs = meta.createdAtMs;
        }
        const entry: MediaAssetEntry = { buffer, mimeType, createdAtMs };
        if (mediaAssets.size >= 36) {
          const oldestKey = mediaAssets.keys().next().value;
          if (oldestKey) mediaAssets.delete(oldestKey);
        }
        mediaAssets.set(rawId, entry);
        return entry;
      }
    } catch {
      // Ignore disk read failures
    }
    return null;
  };

  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'publickey-credentials-get=*, publickey-credentials-create=*'
    );
    next();
  });

  app.use('/api/media/raw', express.raw({ type: '*/*', limit: '50mb' }));
  app.use('/api/media', express.json({ limit: '55mb' }));
  app.use(express.json({ limit: '1mb' }));

  const getOnlineSnapshot = () => {
    const onlineSet = new Set<string>();
    const onlineUserIds = new Set<string>();
    for (const client of wsClients.values()) {
      if (client.ws.readyState === WebSocket.OPEN) {
        if (client.username) onlineSet.add(normalizeHandle(client.username));
        if (client.userId) onlineUserIds.add(client.userId);
      }
    }
    return {
      onlineUsernames: Array.from(onlineSet),
      onlineUserIds: Array.from(onlineUserIds),
      lastSeenByUsername: store.lastSeenByUsername,
      connectedClients: wsClients.size,
      serverTime: Date.now(),
    };
  };

  const broadcastWs = (event: Record<string, unknown>, excludeWs?: WebSocket) => {
    const serialized = JSON.stringify(event);
    for (const client of wsClients.values()) {
      if (client.ws === excludeWs) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(serialized);
      }
    }
  };

  app.get('/api/health', (_req, res) => {
    const snap = getOnlineSnapshot();
    res.json({
      ok: true,
      mode: 'online',
      realtimeWs: true,
      databasePersisted: true,
      connectedClients: snap.connectedClients,
      onlineUsersCount: snap.onlineUsernames.length,
      storedUsersCount: store.directoryUsers.length,
      storedPostsCount: store.posts.length,
      serverTime: snap.serverTime,
    });
  });

  app.get(['/download/rubichat-all-code.txt', '/api/download/all-code'], (_req, res) => {
    res.status(404).json({ ok: false, error: 'این فایل حذف شده است.' });
  });

  app.get(['/download/rubichat-source.zip', '/api/download/source-zip'], (req, res) => {
    const rawOwnerUser = req.headers['x-rubichat-owner'];
    const rawOwnerPhone = req.headers['x-rubichat-owner-phone'];
    const isOwner =
      normalizeHandle(rawOwnerUser) === '@reza' ||
      (typeof rawOwnerPhone === 'string' && rawOwnerPhone.replace(/\s+/g, '') === '09023542281');

    if (!isOwner) {
      res.status(403).json({
        ok: false,
        error: 'دسترسی به فایل زیپ کدهای برنامه فقط برای مالک مجاز است.',
      });
      return;
    }

    try {
      const zipBuffer = buildProjectZipBuffer(__dirname);
      res.status(200);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="rubichat-source.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.end(zipBuffer);
    } catch {
      res.status(500).json({ ok: false, error: 'خطا در تولید فایل زیپ پروژه.' });
    }
  });

  app.get('/api/online-status', (_req, res) => {
    res.json({ ok: true, ...getOnlineSnapshot() });
  });

  app.get('/api/directory', (_req, res) => {
    res.json({ ok: true, users: store.directoryUsers });
  });

  app.post('/api/directory', (req, res) => {
    const user =
      req.body?.user && typeof req.body.user === 'object'
        ? (req.body.user as Record<string, unknown>)
        : null;
    if (!user || typeof user.username !== 'string') {
      res.status(400).json({ ok: false, error: 'اطلاعات کاربر معتبر نیست.' });
      return;
    }
    const norm = normalizeHandle(user.username);
    const entry = { ...user, username: norm };
    const idx = store.directoryUsers.findIndex(
      (u) => normalizeHandle(u.username) === norm || (user.id && u.id === user.id)
    );
    if (idx >= 0) {
      store.directoryUsers[idx] = { ...store.directoryUsers[idx], ...entry };
    } else {
      store.directoryUsers = [entry, ...store.directoryUsers.slice(0, 299)];
    }
    schedulePersistStore(store);
    broadcastWs({ type: 'directory:upsert', user: entry });
    res.json({ ok: true, user: entry });
  });

  app.get('/api/calls', (_req, res) => {
    res.json({ ok: true, calls: store.calls });
  });

  app.post('/api/calls', (req, res) => {
    const call =
      req.body?.call && typeof req.body.call === 'object'
        ? (req.body.call as Record<string, unknown>)
        : null;
    if (!call || typeof call.id !== 'string') {
      res.status(400).json({ ok: false, error: 'اطلاعات تماس معتبر نیست.' });
      return;
    }
    if (!store.calls.some((c) => c.id === call.id)) {
      store.calls = [call, ...store.calls.slice(0, 199)];
      schedulePersistStore(store);
      broadcastWs({ type: 'call:record', call });
    }
    res.json({ ok: true, call });
  });

  const isOwnerRequest = (req: express.Request): boolean => {
    const rawOwnerUser = req.headers['x-rubichat-owner'];
    const rawOwnerPhone = req.headers['x-rubichat-owner-phone'];
    return (
      normalizeHandle(rawOwnerUser) === '@reza' ||
      normalizeServerPhone(rawOwnerPhone) === '09023542281'
    );
  };

  app.post('/api/accounts/check-phone', (req, res) => {
    const normalizedPhone = normalizeServerPhone(req.body?.phone);
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      res.status(400).json({ ok: false, available: false, error: 'شماره موبایل معتبر ایران نیست.' });
      return;
    }
    const alreadyRegistered =
      store.registeredPhones.includes(normalizedPhone) ||
      store.directoryUsers.some((u) => normalizeServerPhone(u?.phone) === normalizedPhone);
    res.json({
      ok: true,
      available: !alreadyRegistered,
      normalizedPhone,
      error: alreadyRegistered
        ? 'این شماره موبایل قبلاً ثبت‌نام شده است و امکان ساخت حساب تکراری با آن وجود ندارد.'
        : undefined,
    });
  });

  app.post('/api/accounts/register-phone', (req, res) => {
    const normalizedPhone = normalizeServerPhone(req.body?.phone);
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      res.status(400).json({ ok: false, error: 'شماره موبایل معتبر ایران وارد کنید.' });
      return;
    }
    const alreadyRegistered =
      store.registeredPhones.includes(normalizedPhone) ||
      store.directoryUsers.some((u) => normalizeServerPhone(u?.phone) === normalizedPhone);
    if (alreadyRegistered) {
      res.status(409).json({
        ok: false,
        error: 'این شماره موبایل قبلاً ثبت‌نام شده است و امکان ساخت حساب تکراری با آن وجود ندارد.',
      });
      return;
    }
    store.registeredPhones = Array.from(new Set([...store.registeredPhones, normalizedPhone]));
    schedulePersistStore(store);
    res.json({ ok: true, normalizedPhone, registeredPhones: store.registeredPhones });
  });

  app.get('/api/owner-apps', (_req, res) => {
    res.json({ ok: true, ownerApps: store.ownerApps });
  });

  app.post('/api/owner-apps', (req, res) => {
    if (!isOwnerRequest(req)) {
      res.status(403).json({ ok: false, error: 'فقط مالک برنامه مجاز به افزودن یا ویرایش برنامه است.' });
      return;
    }
    const appItem =
      req.body?.app && typeof req.body.app === 'object'
        ? (req.body.app as Record<string, unknown>)
        : null;
    if (!appItem || typeof appItem.id !== 'string' || typeof appItem.title !== 'string') {
      res.status(400).json({ ok: false, error: 'اطلاعات برنامه معتبر نیست.' });
      return;
    }
    const idx = store.ownerApps.findIndex((a) => a.id === appItem.id);
    if (idx >= 0) {
      store.ownerApps[idx] = appItem;
    } else {
      store.ownerApps = [appItem, ...store.ownerApps];
    }
    schedulePersistStore(store);
    broadcastWs({ type: 'owner_app:upsert', app: appItem });
    res.json({ ok: true, app: appItem, ownerApps: store.ownerApps });
  });

  app.delete('/api/owner-apps/:id', (req, res) => {
    if (!isOwnerRequest(req)) {
      res.status(403).json({ ok: false, error: 'فقط مالک برنامه مجاز به حذف برنامه است.' });
      return;
    }
    const appId = req.params.id;
    store.ownerApps = store.ownerApps.filter((a) => a.id !== appId);
    schedulePersistStore(store);
    broadcastWs({ type: 'owner_app:delete', appId });
    res.json({ ok: true, appId, ownerApps: store.ownerApps });
  });

  app.get('/api/broadcasts', (_req, res) => {
    res.json({
      ok: true,
      broadcasts: store.broadcasts,
      latestAppVersion: store.latestAppVersion,
    });
  });

  app.post('/api/broadcasts', (req, res) => {
    if (!isOwnerRequest(req)) {
      res.status(403).json({ ok: false, error: 'فقط مالک برنامه مجاز به ارسال اطلاعیه همگانی است.' });
      return;
    }
    const item =
      req.body?.broadcast && typeof req.body.broadcast === 'object'
        ? (req.body.broadcast as Record<string, unknown>)
        : null;
    if (!item || typeof item.id !== 'string' || typeof item.title !== 'string') {
      res.status(400).json({ ok: false, error: 'متن اطلاعیه معتبر نیست.' });
      return;
    }
    store.broadcasts = [item, ...store.broadcasts.filter((b) => b.id !== item.id)].slice(0, 99);
    if (item.kind === 'app_update' && typeof item.version === 'string' && item.version.trim()) {
      store.latestAppVersion = item.version.trim();
    }
    schedulePersistStore(store);
    broadcastWs({
      type: 'broadcast:create',
      broadcast: item,
      latestAppVersion: store.latestAppVersion,
    });
    res.json({
      ok: true,
      broadcast: item,
      latestAppVersion: store.latestAppVersion,
      broadcasts: store.broadcasts,
    });
  });

  app.delete('/api/rubino/posts/:id', (req, res) => {
    const postId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!postId) {
      res.status(400).json({ ok: false, error: 'شناسه پست نامعتبر است.' });
      return;
    }
    const existingLen = store.posts.length;
    store.posts = store.posts.filter((p) => p.id !== postId);
    if (store.posts.length !== existingLen) {
      schedulePersistStore(store);
      broadcastWs({ type: 'rubino:post_delete', postId });
    }
    res.json({ ok: true, postId });
  });

  app.get('/api/state/sync', (_req, res) => {
    res.json({
      ok: true,
      ...getOnlineSnapshot(),
      chatMessages: store.chatMessages,
      posts: store.posts,
      stories: store.stories,
      reports: store.reports,
      supportTickets: store.supportTickets,
      directoryUsers: store.directoryUsers,
      calls: store.calls,
      ownerApps: store.ownerApps,
      broadcasts: store.broadcasts,
      registeredPhones: store.registeredPhones,
      latestAppVersion: store.latestAppVersion,
    });
  });

  app.post('/api/media/raw', (req, res) => {
    const rawMime =
      typeof req.headers['content-type'] === 'string'
        ? req.headers['content-type']
        : 'application/octet-stream';
    const mimeType = rawMime.split(';')[0].trim().toLowerCase() || 'application/octet-stream';
    if (!isAllowedMediaMime(mimeType)) {
      res.status(400).json({ ok: false, error: 'فرمت این فایل مجاز نیست.' });
      return;
    }
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buffer.length === 0 || buffer.length > 42 * 1024 * 1024) {
      res.status(413).json({ ok: false, error: 'حجم فایل بیشتر از سقف مجاز ۴۲ مگابایت است.' });
      return;
    }
    const saved = persistMediaAsset(buffer, mimeType);
    res.json({ ok: true, ...saved });
  });

  app.post('/api/media', (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    const match = /^data:([a-zA-Z0-9.+/-]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ ok: false, error: 'فرمت فایل رسانه‌ای معتبر نیست.' });
      return;
    }
    const mimeType = match[1];
    if (!isAllowedMediaMime(mimeType)) {
      res.status(400).json({ ok: false, error: 'فرمت این فایل مجاز نیست.' });
      return;
    }
    const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
    if (buffer.length === 0 || buffer.length > 42 * 1024 * 1024) {
      res.status(413).json({ ok: false, error: 'حجم فایل بیشتر از سقف مجاز ۴۲ مگابایت است.' });
      return;
    }

    const saved = persistMediaAsset(buffer, mimeType);
    res.json({ ok: true, ...saved });
  });

  app.get('/api/media/:id', (req, res) => {
    const id = req.params.id;
    const entry = loadMediaAsset(id);
    if (!entry) {
      res.status(404).json({ ok: false, error: 'فایل یافت نشد.' });
      return;
    }
    const total = entry.buffer.length;
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');

    const rangeHeader = req.headers.range;
    if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader.trim())) {
      const parts = rangeHeader.trim().replace(/^bytes=/i, '').split('-');
      const start = parts[0] ? Math.min(total - 1, Math.max(0, Number(parts[0]))) : 0;
      const end = parts[1] ? Math.min(total - 1, Math.max(start, Number(parts[1]))) : total - 1;
      const chunk = entry.buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(chunk.length));
      res.send(chunk);
      return;
    }

    res.setHeader('Content-Length', String(total));
    res.send(entry.buffer);
  });

  app.post('/api/link-preview', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'آدرس لینک الزامی است.' });
      return;
    }

    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      res.status(400).json({ error: 'فرمت لینک معتبر نیست.' });
      return;
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      res.status(400).json({ error: 'فقط لینک‌های HTTP و HTTPS پشتیبانی می‌شوند.' });
      return;
    }

    const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (!hostname.includes('.') || isPrivateOrLocalHostname(hostname)) {
      res.status(400).json({ error: 'دامنه مجاز برای پیش‌نمایش نیست.' });
      return;
    }

    try {
      const response = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RubiChatLinkPreview/1.0)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.8',
        },
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('text/html')) {
        res.json({
          ok: false,
          url: parsed.toString(),
          domain: hostname,
        });
        return;
      }

      const html = (await response.text()).slice(0, 180_000);
      const titleTagMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
      const rawTitle =
        extractMetaContent(html, ['og:title', 'twitter:title']) ||
        (titleTagMatch?.[1] ? decodeHtmlEntities(titleTagMatch[1].replace(/\s+/g, ' ')) : undefined);
      const description = extractMetaContent(html, [
        'og:description',
        'twitter:description',
        'description',
      ]);
      const siteName =
        extractMetaContent(html, ['og:site_name', 'application-name']) || hostname;
      let imageUrl = extractMetaContent(html, ['og:image', 'twitter:image', 'twitter:image:src']);
      if (imageUrl) {
        try {
          imageUrl = new URL(imageUrl, parsed.toString()).toString();
        } catch {
          imageUrl = undefined;
        }
      }

      res.json({
        ok: true,
        preview: {
          url: parsed.toString(),
          domain: hostname,
          siteName,
          title: rawTitle || `صفحه وب ${hostname}`,
          description:
            description || `پیش‌نمایش خودکار صفحه از دامنه ${hostname}`,
          imageUrl,
          accentGradient: 'from-teal-600 to-sky-600',
        },
      });
    } catch {
      res.json({
        ok: false,
        url: parsed.toString(),
        domain: hostname,
      });
    }
  });

  app.post('/api/support/ai', async (req, res) => {
    const startedAt = Date.now();
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const userName = typeof req.body?.userName === 'string' ? req.body.userName.trim() : 'کاربر';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const mode: SupportAssistantMode = req.body?.mode === 'general' ? 'general' : 'support';
    const persona = typeof req.body?.persona === 'string' ? req.body.persona.trim() : 'rubichat';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
      return;
    }

    const buildGeminiTurns = (
      rawHistory: Array<{ sender?: string; text?: string }>,
      latestMessage: string
    ) => {
      const turns: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      for (const item of rawHistory.slice(-30)) {
        const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 1400) : '';
        if (!text) continue;
        const role: 'user' | 'model' = item.sender === 'user' ? 'user' : 'model';
        const last = turns[turns.length - 1];
        if (last && last.role === role) {
          last.parts[0].text = `${last.parts[0].text}\n${text}`;
        } else {
          turns.push({ role, parts: [{ text }] });
        }
      }
      const last = turns[turns.length - 1];
      if (last && last.role === 'user') {
        last.parts[0].text = `${last.parts[0].text}\n${latestMessage}`;
      } else {
        turns.push({ role: 'user', parts: [{ text: latestMessage }] });
      }
      return turns;
    };

    const instantFallback = buildInstantSupportAiReply(message, userName, mode, history);
    const ai = getGeminiClient();
    if (!ai) {
      res.json({ ...instantFallback, latencyMs: Date.now() - startedAt });
      return;
    }

    const personaName =
      persona === 'chatgpt'
        ? 'دستیار هوشمند ChatGPT'
        : persona === 'gemini'
          ? 'دستیار هوشمند Gemini'
          : 'دستیار هوشمند «هوش روبی»';

    const systemInstruction =
      mode === 'general'
        ? `شما ${personaName} — یک دستیار هوش مصنوعی فوق‌العاده سریع، دانش‌محور، دقیق و همه‌کاره هستید؛ پاسخ‌های شما میلیون‌ها پرسش آسان، متوسط و سخت را فوراً و دقیق پوشش می‌دهند.
قواعد طلایی کالیبراسیون پاسخ برای کاربر (${userName}):
1. پاسخ کوتاه و فوری (برای سلام، احوال‌پرسی، تشکر یا پرسش‌های ساده یک‌خطی): دقیقاً ۱ تا ۲ خط گرم، دقیق و سرراست بنویس؛ بدون مقدمه اضافی.
2. پاسخ متوسط (برای پرسش‌های روزمره، تعاریف، راهنمای روبی‌چت، خلاصه‌سازی): ۳ تا ۶ خط شفاف و کاربردی با نکات کلیدی بولت‌دار.
3. پاسخ کامل و تحلیلی (برای مسائل سخت، علمی، ریاضی، کدنویسی، تاریخ ایران و جهان، تحلیل و انشا): پاسخ ساختارمند با تیترهای Markdown، حل گام‌به‌گام، مثال یا بلوک کد استاندارد.
4. حافظه و پیوستگی: از تاریخچه کامل گفتگوها برای درک ارجاعات بعدی استفاده کن و درباره پرسش‌های عمومی هرگز escalateToHuman را true نگذار.`
        : `شما ربات پشتیبانی تخصصی پیام‌رسان ایرانی «روبی‌چت (RubiChat)» هستید. از تاریخچه پیام‌های قبلی گفتگو برای پاسخ دقیق‌تر استفاده کنید.
موارد کلیدی روبی‌چت برای راهنمایی کاربر (${userName} ${username}):
- کیف پول هوشمند روبی‌پی و اشتراک پرمیوم (تیک آبی و تیک سبز روی پروفایل) هم‌اکنون در وضعیت «بزودی...» هستند.
- تاریخ تولد و نمایش سن (تنظیم تاریخ تولد در پوشه حریم خصوصی > نمایش اطلاعات و پروفایل)
- سقف ساخت حساب‌ها (ساخت هم‌زمان تا ۳ حساب کاربری رایگان)
- پوشه‌های تنظیمات ظاهری، میز کار رایانه و زنگوله اعلانات مالک و به‌روزرسانی برنامه
- اگر موضوع نیازمند بررسی انسانی حساب یا اتصال به کارشناس زنده بود، escalateToHuman را true بگذار.`;

    const contents = buildGeminiTurns(history, message);

    const runGenerateJson = async (modelId: string) =>
      ai.models.generateContent({
        model: modelId,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: mode === 'general' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              escalateToHuman: { type: Type.BOOLEAN },
              category: { type: Type.STRING },
              suggestedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['reply', 'escalateToHuman', 'category', 'suggestedActions'],
          },
        },
      });

    try {
      const modelPromise = runGenerateJson('gemini-4-hydrogen');
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('ai response timeout')), 18000)
      );
      const response = await Promise.race([modelPromise, timeoutPromise]);
      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        ok: true,
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : instantFallback.reply,
        escalateToHuman: mode === 'general' ? false : Boolean(parsed.escalateToHuman),
        category: typeof parsed.category === 'string' ? parsed.category : instantFallback.category,
        suggestedActions: Array.isArray(parsed.suggestedActions)
          ? parsed.suggestedActions.slice(0, 3).map(String)
          : instantFallback.suggestedActions,
        source: 'gemini',
        latencyMs: Date.now() - startedAt,
      });
    } catch {
      res.json({
        ...instantFallback,
        latencyMs: Date.now() - startedAt,
      });
    }
  });

  app.post('/api/support/ai/stream', async (req, res) => {
    const startedAt = Date.now();
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const userName = typeof req.body?.userName === 'string' ? req.body.userName.trim() : 'کاربر';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const mode: SupportAssistantMode = req.body?.mode === 'general' ? 'general' : 'support';
    const persona = typeof req.body?.persona === 'string' ? req.body.persona.trim() : 'rubichat';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const instantFallback = buildInstantSupportAiReply(message, userName, mode, history);

    const streamTextInstant = async (
      fullText: string,
      meta: { escalateToHuman: boolean; category: string; suggestedActions: string[]; source: 'gemini' | 'instant_kb' }
    ) => {
      const tokens = fullText.split(/(\s+)/);
      const chunkSize = Math.max(2, Math.ceil(tokens.length / 8));
      for (let i = 0; i < tokens.length; i += chunkSize) {
        const piece = tokens.slice(i, i + chunkSize).join('');
        if (piece) writeEvent({ type: 'chunk', text: piece });
      }
      writeEvent({
        type: 'done',
        reply: fullText,
        escalateToHuman: meta.escalateToHuman,
        category: meta.category,
        suggestedActions: meta.suggestedActions,
        source: meta.source,
        latencyMs: Date.now() - startedAt,
      });
      if (!res.writableEnded) res.end();
    };

    const ai = getGeminiClient();
    if (!ai) {
      await streamTextInstant(instantFallback.reply, instantFallback);
      return;
    }

    const streamContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of history.slice(-30)) {
      const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 1400) : '';
      if (!text) continue;
      const role: 'user' | 'model' = item.sender === 'user' ? 'user' : 'model';
      const last = streamContents[streamContents.length - 1];
      if (last && last.role === role) {
        last.parts[0].text = `${last.parts[0].text}\n${text}`;
      } else {
        streamContents.push({ role, parts: [{ text }] });
      }
    }
    const lastTurn = streamContents[streamContents.length - 1];
    if (lastTurn && lastTurn.role === 'user') {
      lastTurn.parts[0].text = `${lastTurn.parts[0].text}\n${message}`;
    } else {
      streamContents.push({ role: 'user', parts: [{ text: message }] });
    }

    const personaName =
      persona === 'chatgpt'
        ? 'دستیار هوشمند ChatGPT'
        : persona === 'gemini'
          ? 'دستیار هوشمند Gemini'
          : 'دستیار هوشمند «هوش روبی»';

    const systemInstruction =
      mode === 'general'
        ? `شما ${personaName} — یک هوش مصنوعی بسیار دقیق، سریع و همه‌کاره هستید که پاسخ‌های کوتاه، متوسط و طولانی برای پرسش‌های آسان، متوسط و سخت ارائه می‌دهد.
• پاسخ کوتاه: برای سلام، احوال‌پرسی یا پرسش ساده، دقیقاً ۱ تا ۲ خط گرم و سرراست بنویس.
• پاسخ متوسط: برای پرسش‌های راهنما و روزمره، ۳ تا ۶ خط شفاف و دقیق بده.
• پاسخ بلند و تحلیلی: برای پرسش‌های سخت علمی، ریاضی، کدنویسی، تاریخی و انشا، با تیترهای Markdown و بلوک کد کامل پاسخ بده.
• از تاریخچه گفتگوی کاربر (${userName}) استفاده کن و هرگز به پشتیبانی ارجاع نده.`
        : `شما دستیار هوشمند پیام‌رسان روبی‌چت برای کاربر (${userName} ${username}) هستید. پاسخ کوتاه و دقیق درباره امکانات روبی‌چت (روبینو، ویترین، تنظیمات، میز کار رایانه، حریم خصوصی و وضعیت «بزودی...» کیف پول و پرمیوم) بدهید.`;

    const runStream = async (modelId: string) =>
      ai.models.generateContentStream({
        model: modelId,
        contents: streamContents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: mode === 'general' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
          },
        },
      });

    let sentFirstChunk = false;
    let clientClosed = false;
    const onClose = () => {
      if (!res.writableFinished) {
        clientClosed = true;
      }
    };
    res.on('close', onClose);

    try {
      const streamPromise = runStream('gemini-4-hydrogen');
      const initTimeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('stream init timeout')), 4500)
      );
      const stream = await Promise.race([streamPromise, initTimeoutPromise]);
      const iterator = stream[Symbol.asyncIterator]();
      let assembled = '';
      const overallDeadline = Date.now() + 20000;

      while (!clientClosed && Date.now() < overallDeadline) {
        let chunkTimer: NodeJS.Timeout | null = null;
        const nextChunk = await Promise.race([
          iterator.next(),
          new Promise<never>((_, reject) => {
            chunkTimer = setTimeout(() => reject(new Error('stream chunk timeout')), 9000);
          }),
        ]).finally(() => {
          if (chunkTimer) clearTimeout(chunkTimer);
        });

        if (nextChunk.done) break;
        const piece = nextChunk.value?.text ?? '';
        if (!piece) continue;
        sentFirstChunk = true;
        assembled += piece;
        writeEvent({ type: 'chunk', text: piece });
      }

      if (clientClosed) {
        if (!res.writableEnded) res.end();
        return;
      }

      if (!assembled.trim()) {
        await streamTextInstant(instantFallback.reply, instantFallback);
        return;
      }
      writeEvent({
        type: 'done',
        reply: assembled.trim(),
        escalateToHuman: mode === 'general' ? false : instantFallback.escalateToHuman,
        category: instantFallback.category,
        suggestedActions: instantFallback.suggestedActions,
        source: 'gemini',
        latencyMs: Date.now() - startedAt,
      });
      if (!res.writableEnded) res.end();
    } catch {
      if (clientClosed) {
        if (!res.writableEnded) res.end();
        return;
      }
      if (!sentFirstChunk) {
        await streamTextInstant(instantFallback.reply, instantFallback);
      } else if (!res.writableEnded) {
        writeEvent({
          type: 'done',
          escalateToHuman: mode === 'general' ? false : instantFallback.escalateToHuman,
          category: instantFallback.category,
          suggestedActions: instantFallback.suggestedActions,
          source: 'gemini',
          latencyMs: Date.now() - startedAt,
        });
        res.end();
      }
    } finally {
      res.off('close', onClose);
      if (!res.writableEnded) res.end();
    }
  });

  app.post('/api/translate', async (req, res) => {
    const ai = getGeminiClient();
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'متن برای ترجمه خالی است.' });
      return;
    }
    if (!ai) {
      res.status(503).json({ error: 'سرویس ترجمه در دسترس نیست.' });
      return;
    }

    const isEnglish = /^[a-zA-Z0-9\s.,!?@:/'"()-]+$/.test(text);
    const direction = isEnglish ? 'en-to-fa' : 'fa-to-en';
    const systemInstruction = isEnglish
      ? 'You are a precise Persian translator. Translate the user text into natural, fluent Persian. Return JSON only.'
      : 'You are a precise English translator. Translate the Persian voice/text message into natural, accurate, conversational English. Return JSON only.';

    const candidateModels = ['gemini-4-hydrogen', 'gemini-4-neon'] as const;
    for (let attempt = 0; attempt < candidateModels.length; attempt += 1) {
      const modelName = candidateModels[attempt];
      try {
        const config: Record<string, unknown> = {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: {
                type: Type.STRING,
                description: 'Natural translated text',
              },
            },
            required: ['translatedText'],
          },
        };
        if (modelName === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const modelPromise = ai.models.generateContent({
          model: modelName,
          contents: text.slice(0, 1200),
          config,
        });
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('503 UNAVAILABLE upstream timeout')), 5000)
        );
        const response = await Promise.race([modelPromise, timeoutPromise]);
        const parsed = JSON.parse((response.text ?? '').trim());
        const translatedText =
          typeof parsed.translatedText === 'string' ? parsed.translatedText.trim() : '';
        if (translatedText) {
          res.json({ ok: true, translatedText, direction });
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const isTransient =
          msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
        if (!isTransient || attempt === candidateModels.length - 1) {
          break;
        }
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }

    res.status(502).json({ error: 'ترجمه خودکار انجام نشد.' });
  });

  // WebSocket Server mounted strictly at /ws on the same HTTP server (port 3000)
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '/';
    if (!reqUrl.startsWith('/ws')) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws) => {
    const meta: WsClientMeta = {
      clientId: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ws,
      userId: '',
      username: '',
      name: '',
    };
    wsClients.set(ws, meta);

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = typeof msg.type === 'string' ? msg.type : '';
      if (!type) return;

      if (type === 'client:hello') {
        meta.userId = typeof msg.userId === 'string' ? msg.userId : meta.clientId;
        meta.username = normalizeHandle(msg.username);
        meta.name = typeof msg.name === 'string' ? msg.name : 'کاربر';
        if (meta.username) {
          store.lastSeenByUsername[meta.username] = 'آنلاین';
          schedulePersistStore(store);
        }

        ws.send(
          JSON.stringify({
            type: 'server:init',
            ...getOnlineSnapshot(),
            chatMessages: store.chatMessages,
            posts: store.posts,
            stories: store.stories,
            reports: store.reports,
            supportTickets: store.supportTickets,
            directoryUsers: store.directoryUsers,
            calls: store.calls,
            ownerApps: store.ownerApps,
            broadcasts: store.broadcasts,
            registeredPhones: store.registeredPhones,
            latestAppVersion: store.latestAppVersion,
          })
        );
        broadcastWs({ type: 'presence:snapshot', ...getOnlineSnapshot() });
        return;
      }

      if (type === 'ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pong', serverTime: Date.now() }));
        }
        return;
      }

      if (type === 'chat:typing') {
        broadcastWs(
          {
            type: 'chat:typing',
            chatId: msg.chatId,
            username: meta.username || normalizeHandle(msg.username),
            name: meta.name || msg.name,
            isTyping: Boolean(msg.isTyping),
          },
          ws
        );
        return;
      }

      if (type === 'chat:message') {
        const chatId = typeof msg.chatId === 'string' ? msg.chatId : '';
        const message =
          msg.message && typeof msg.message === 'object'
            ? (msg.message as Record<string, unknown>)
            : null;
        if (!chatId || !message || typeof message.id !== 'string') return;

        const existingList = store.chatMessages[chatId] ?? [];
        if (!existingList.some((m) => m.id === message.id)) {
          store.chatMessages[chatId] = [...existingList.slice(-199), message];
          schedulePersistStore(store);
        }
        const targetUsername =
          typeof msg.targetUsername === 'string' ? normalizeHandle(msg.targetUsername) : undefined;
        broadcastWs(
          {
            type: 'chat:message',
            chatId,
            message,
            targetUsername,
            senderClientId: meta.clientId,
          },
          ws
        );
        return;
      }

      if (type === 'chat:read') {
        const chatId = typeof msg.chatId === 'string' ? msg.chatId : '';
        if (chatId && Array.isArray(store.chatMessages[chatId])) {
          store.chatMessages[chatId] = store.chatMessages[chatId].map((m) =>
            m.status === 'scheduled' ? m : { ...m, status: 'read' }
          );
          schedulePersistStore(store);
        }
        broadcastWs(
          {
            type: 'chat:read',
            chatId,
            readerUsername: meta.username || normalizeHandle(msg.readerUsername),
            readAt: typeof msg.readAt === 'number' ? msg.readAt : Date.now(),
          },
          ws
        );
        return;
      }

      if (type === 'chat:auto_delete') {
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'chat:edit' || type === 'chat:delete' || type === 'chat:reaction') {
        const chatId = typeof msg.chatId === 'string' ? msg.chatId : '';
        const messageId = typeof msg.messageId === 'string' ? msg.messageId : '';
        if (chatId && messageId && Array.isArray(store.chatMessages[chatId])) {
          if (type === 'chat:delete' && msg.mode === 'everyone') {
            store.chatMessages[chatId] = store.chatMessages[chatId].filter(
              (m) => m.id !== messageId
            );
            schedulePersistStore(store);
          } else if (type === 'chat:edit' && typeof msg.text === 'string') {
            store.chatMessages[chatId] = store.chatMessages[chatId].map((m) =>
              m.id === messageId ? { ...m, text: msg.text, isEdited: true } : m
            );
            schedulePersistStore(store);
          }
        }
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'rubino:post_create') {
        const post =
          msg.post && typeof msg.post === 'object'
            ? (msg.post as Record<string, unknown>)
            : null;
        if (!post || typeof post.id !== 'string') return;
        if (!store.posts.some((p) => p.id === post.id)) {
          store.posts = [post, ...store.posts.slice(0, 79)];
          schedulePersistStore(store);
        }
        broadcastWs({ type: 'rubino:post_create', post }, ws);
        return;
      }

      if (type === 'rubino:post_delete') {
        const postId = typeof msg.postId === 'string' ? msg.postId.trim() : '';
        if (!postId) return;
        store.posts = store.posts.filter((p) => p.id !== postId);
        schedulePersistStore(store);
        broadcastWs({ type: 'rubino:post_delete', postId }, ws);
        return;
      }

      if (type === 'rubino:post_like') {
        const postId = typeof msg.postId === 'string' ? msg.postId : '';
        const liked = Boolean(msg.liked);
        const actor =
          msg.actor && typeof msg.actor === 'object'
            ? (msg.actor as Record<string, unknown>)
            : null;
        const actorHandle = normalizeHandle(actor?.username ?? meta.username);
        if (postId && actorHandle) {
          store.posts = store.posts.map((p) => {
            if (p.id !== postId) return p;
            const existingLikers = Array.isArray(p.likedByUsers)
              ? (p.likedByUsers as Array<Record<string, unknown>>)
              : [];
            const already = existingLikers.some(
              (u) => normalizeHandle(u.username) === actorHandle
            );
            const filtered = existingLikers.filter(
              (u) => normalizeHandle(u.username) !== actorHandle
            );
            const nextLikers = liked
              ? [{ ...(actor ?? {}), username: actorHandle, likedAt: 'هم‌اکنون' }, ...filtered]
              : filtered;
            const currentCount = typeof p.likesCount === 'number' ? p.likesCount : existingLikers.length;
            const nextCount =
              liked && !already
                ? currentCount + 1
                : !liked && already
                  ? Math.max(0, currentCount - 1)
                  : currentCount;
            return { ...p, likesCount: nextCount, likedByUsers: nextLikers };
          });
          schedulePersistStore(store);
        }
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'rubino:post_comment') {
        const postId = typeof msg.postId === 'string' ? msg.postId : '';
        if (postId && msg.comment) {
          store.posts = store.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: [
                    ...(Array.isArray(p.comments) ? p.comments : []),
                    msg.comment as Record<string, unknown>,
                  ],
                }
              : p
          );
          schedulePersistStore(store);
        }
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'story:create') {
        const story =
          msg.story && typeof msg.story === 'object'
            ? (msg.story as Record<string, unknown>)
            : null;
        if (!story || typeof story.id !== 'string') return;
        if (!store.stories.some((s) => s.id === story.id)) {
          store.stories = [story, ...store.stories.slice(0, 49)];
          schedulePersistStore(store);
        }
        broadcastWs({ type: 'story:create', story }, ws);
        return;
      }

      if (type === 'story:delete') {
        const storyId = typeof msg.storyId === 'string' ? msg.storyId : '';
        store.stories = store.stories.filter((s) => s.id !== storyId);
        schedulePersistStore(store);
        broadcastWs({ type: 'story:delete', storyId }, ws);
        return;
      }

      if (type === 'story:view') {
        const storyId = typeof msg.storyId === 'string' ? msg.storyId : '';
        const viewer =
          msg.viewer && typeof msg.viewer === 'object'
            ? (msg.viewer as Record<string, unknown>)
            : null;
        const viewerHandle = normalizeHandle(viewer?.username ?? meta.username);
        if (storyId && viewer) {
          store.stories = store.stories.map((st) => {
            if (st.id !== storyId) return st;
            const existingViewers = Array.isArray(st.viewers)
              ? (st.viewers as Array<Record<string, unknown>>)
              : [];
            const alreadyViewed = existingViewers.some(
              (v) =>
                v.id === viewer.id ||
                (viewerHandle !== '' && normalizeHandle(v.username) === viewerHandle)
            );
            if (alreadyViewed) return st;
            const entry = {
              ...viewer,
              viewedAt:
                typeof viewer.viewedAt === 'string' && viewer.viewedAt
                  ? viewer.viewedAt
                  : `امروز · ${getPersianNowTime()}`,
            };
            const nextViewers = [entry, ...existingViewers];
            const prevCount = typeof st.viewCount === 'number' ? st.viewCount : existingViewers.length;
            return {
              ...st,
              viewCount: Math.max(prevCount + 1, nextViewers.length),
              viewers: nextViewers,
            };
          });
          schedulePersistStore(store);
        }
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'story:vote') {
        const storyId = typeof msg.storyId === 'string' ? msg.storyId : '';
        const optionId = typeof msg.optionId === 'string' ? msg.optionId : '';
        const voterId = typeof msg.voterId === 'string' ? msg.voterId : '';
        if (storyId && optionId && voterId) {
          store.stories = store.stories.map((st) => {
            if (st.id !== storyId || !st.poll || typeof st.poll !== 'object') return st;
            const poll = st.poll as { options?: Array<{ id: string; text: string; voterIds: string[] }>; allowMultiple?: boolean };
            if (!Array.isArray(poll.options)) return st;
            const nextOptions = poll.options.map((opt) => {
              const hasVoted = Array.isArray(opt.voterIds) && opt.voterIds.includes(voterId);
              if (poll.allowMultiple) {
                if (opt.id !== optionId) return opt;
                return {
                  ...opt,
                  voterIds: hasVoted
                    ? opt.voterIds.filter((v) => v !== voterId)
                    : [...(opt.voterIds ?? []), voterId],
                };
              }
              if (opt.id === optionId) {
                return {
                  ...opt,
                  voterIds: hasVoted
                    ? opt.voterIds.filter((v) => v !== voterId)
                    : [...(opt.voterIds ?? []), voterId],
                };
              }
              return {
                ...opt,
                voterIds: (opt.voterIds ?? []).filter((v) => v !== voterId),
              };
            });
            return { ...st, poll: { ...poll, options: nextOptions } };
          });
          schedulePersistStore(store);
        }
        broadcastWs(msg, ws);
        return;
      }

      if (type === 'support:ticket_upsert') {
        const ticket =
          msg.ticket && typeof msg.ticket === 'object'
            ? (msg.ticket as Record<string, unknown>)
            : null;
        if (!ticket || typeof ticket.id !== 'string') return;
        const idx = store.supportTickets.findIndex((t) => t.id === ticket.id);
        if (idx >= 0) {
          store.supportTickets[idx] = ticket;
        } else {
          store.supportTickets.unshift(ticket);
        }
        schedulePersistStore(store);
        broadcastWs({ type: 'support:ticket_upsert', ticket }, ws);
        return;
      }

      if (type === 'moderation:report_upsert') {
        const report =
          msg.report && typeof msg.report === 'object'
            ? (msg.report as Record<string, unknown>)
            : null;
        if (!report || typeof report.id !== 'string') return;
        const idx = store.reports.findIndex((r) => r.id === report.id);
        if (idx >= 0) {
          store.reports[idx] = report;
        } else {
          store.reports.unshift(report);
        }
        schedulePersistStore(store);
        broadcastWs({ type: 'moderation:report_upsert', report }, ws);
        return;
      }

      if (type === 'owner_app:upsert') {
        if (meta.username !== '@reza') return;
        const appItem =
          msg.app && typeof msg.app === 'object'
            ? (msg.app as Record<string, unknown>)
            : null;
        if (!appItem || typeof appItem.id !== 'string') return;
        const idx = store.ownerApps.findIndex((a) => a.id === appItem.id);
        if (idx >= 0) store.ownerApps[idx] = appItem;
        else store.ownerApps = [appItem, ...store.ownerApps];
        schedulePersistStore(store);
        broadcastWs({ type: 'owner_app:upsert', app: appItem }, ws);
        return;
      }

      if (type === 'owner_app:delete') {
        if (meta.username !== '@reza') return;
        const appId = typeof msg.appId === 'string' ? msg.appId : '';
        if (!appId) return;
        store.ownerApps = store.ownerApps.filter((a) => a.id !== appId);
        schedulePersistStore(store);
        broadcastWs({ type: 'owner_app:delete', appId }, ws);
        return;
      }

      if (type === 'broadcast:create') {
        if (meta.username !== '@reza') return;
        const item =
          msg.broadcast && typeof msg.broadcast === 'object'
            ? (msg.broadcast as Record<string, unknown>)
            : null;
        if (!item || typeof item.id !== 'string') return;
        store.broadcasts = [item, ...store.broadcasts.filter((b) => b.id !== item.id)].slice(0, 99);
        if (item.kind === 'app_update' && typeof item.version === 'string' && item.version.trim()) {
          store.latestAppVersion = item.version.trim();
        }
        schedulePersistStore(store);
        broadcastWs(
          {
            type: 'broadcast:create',
            broadcast: item,
            latestAppVersion: store.latestAppVersion,
          },
          ws
        );
        return;
      }

      if (type === 'call:signal') {
        const targetHandle = normalizeHandle(msg.targetUsername);
        let targetOnline = false;
        for (const client of wsClients.values()) {
          if (
            client.ws !== ws &&
            client.ws.readyState === WebSocket.OPEN &&
            (!targetHandle || client.username === targetHandle)
          ) {
            targetOnline = true;
            client.ws.send(JSON.stringify({ ...msg, fromClientId: meta.clientId }));
          }
        }
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'call:peer_status',
              callId: msg.callId,
              targetOnline,
              targetUsername: targetHandle,
            })
          );
        }
      }
    });

    ws.on('close', () => {
      if (meta.username) {
        const stillConnected = Array.from(wsClients.values()).some(
          (c) => c.ws !== ws && c.username === meta.username && c.ws.readyState === WebSocket.OPEN
        );
        if (!stillConnected) {
          store.lastSeenByUsername[meta.username] = `آخرین بازدید ${getPersianNowTime()}`;
          schedulePersistStore(store);
        }
      }
      wsClients.delete(ws);
      broadcastWs({ type: 'presence:snapshot', ...getOnlineSnapshot() });
    });
  });

  let mountedVite = false;
  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'spa',
      });

      const noopViteClientModule = `import "/node_modules/vite/dist/client/env.mjs";
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== "undefined") {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
class ErrorOverlay extends (typeof HTMLElement !== "undefined" ? HTMLElement : class {}) {
  close() {
    this.parentNode?.removeChild(this);
  }
}
if (typeof customElements !== "undefined" && !customElements.get("vite-error-overlay")) {
  customElements.define("vite-error-overlay", ErrorOverlay);
}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`;

      app.get(['/@vite/client', '/node_modules/vite/dist/client/client.mjs'], (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noopViteClientModule);
      });

      app.use(vite.middlewares);
      mountedVite = true;
    } catch (viteErr) {
      if (!hasBuiltDist) {
        throw viteErr;
      }
    }
  }

  if (!mountedVite) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RubiChat HTTP + WebSocket server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RubiChat server:', err);
  process.exit(1);
});
