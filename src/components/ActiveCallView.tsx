import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  ShieldCheck,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Chat } from '../types/rubika';
import { toPersianDigits } from '../utils/chatLogic';
import {
  type CallQualityLevel,
  type VideoResolutionTier,
  buildHighQualityMediaConstraints,
  getCallQualityInfo,
  mapRtcStatsToQualityInfo,
} from '../utils/callQualityLogic';
import { realtimeClient } from '../utils/realtimeClient';
import { formatCallDuration } from '../utils/superAppLogic';
import { Avatar } from './Avatar';

export interface ActiveCallState {
  chat: Chat;
  callType: 'voice' | 'video';
  callId?: string;
  localUsername?: string;
}

interface ActiveCallViewProps {
  activeCall: ActiveCallState;
  connected: boolean;
  statusText?: string;
  seconds: number;
  muted: boolean;
  speaker: boolean;
  cameraOn: boolean;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
}

const VIDEO_FALLBACK_ORDER: VideoResolutionTier[] = ['8k', '4k', '1080p', '720p'];

export const ActiveCallView: React.FC<ActiveCallViewProps> = ({
  activeCall,
  connected,
  statusText,
  seconds,
  muted,
  speaker,
  cameraOn,
  onToggleMute,
  onToggleSpeaker,
  onToggleCamera,
  onEndCall,
}) => {
  const [qualityOverride, setQualityOverride] = useState<
    Exclude<CallQualityLevel, 'connecting'> | undefined
  >(undefined);
  const [hasLiveVideoTrack, setHasLiveVideoTrack] = useState(false);
  const [hasRemoteVideoTrack, setHasRemoteVideoTrack] = useState(false);
  const [negotiatedResolution, setNegotiatedResolution] = useState<string>('8K UHD');
  const [liveStats, setLiveStats] = useState<{
    rttMs?: number;
    packetLossPct?: number;
    bitrateKbps?: number;
  } | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const prevBytesRef = useRef<{ bytes: number; ts: number }>({ bytes: 0, ts: 0 });

  // Acquire local audio/video stream up to 8K UHD with progressive fallback
  useEffect(() => {
    let cancelled = false;
    const stopTracks = () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setHasLiveVideoTrack(false);
    };

    const startMedia = async () => {
      stopTracks();
      setMediaNotice(null);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setMediaNotice('دستگاه در حالت تماس صوتی استاندارد فعال است');
        return;
      }

      let acquiredStream: MediaStream | null = null;
      let acquiredTier: VideoResolutionTier = '8k';

      const tiersToTry: VideoResolutionTier[] = cameraOn ? VIDEO_FALLBACK_ORDER : ['720p'];
      for (const tier of tiersToTry) {
        try {
          const constraints = buildHighQualityMediaConstraints(cameraOn, tier);
          acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
          acquiredTier = tier;
          break;
        } catch {
          // Try lower resolution tier or audio-only fallback
        }
      }

      if (!acquiredStream && cameraOn) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        } catch {
          acquiredStream = null;
        }
      }

      if (!acquiredStream) {
        if (!cancelled) {
          setHasLiveVideoTrack(false);
          setMediaNotice('دسترسی مستقیم دوربین/میکروفون در مرورگر محدود است');
        }
        return;
      }

      if (cancelled) {
        acquiredStream.getTracks().forEach((t) => t.stop());
        return;
      }

      acquiredStream.getAudioTracks().forEach((t) => {
        t.enabled = !muted;
      });
      localStreamRef.current = acquiredStream;

      const videoTracks = acquiredStream.getVideoTracks();
      const hasVid = videoTracks.length > 0;
      setHasLiveVideoTrack(hasVid);
      if (hasVid) {
        const settings = videoTracks[0].getSettings?.();
        if (settings?.height && settings.height >= 4000) {
          setNegotiatedResolution('8K UHD');
        } else if (settings?.height && settings.height >= 2000) {
          setNegotiatedResolution('4K UHD');
        } else if (settings?.height && settings.height >= 1000) {
          setNegotiatedResolution('1080p HD');
        } else {
          setNegotiatedResolution(acquiredTier.toUpperCase());
        }
      }

      if (localVideoRef.current && hasVid) {
        localVideoRef.current.srcObject = acquiredStream;
      }

      const pc = pcRef.current;
      if (pc) {
        const senders = pc.getSenders();
        acquiredStream.getTracks().forEach((track) => {
          const existing = senders.find((s) => s.track?.kind === track.kind);
          if (existing) {
            void existing.replaceTrack(track);
          } else {
            pc.addTrack(track, acquiredStream!);
          }
        });
      }
    };

    void startMedia();
    return () => {
      cancelled = true;
      stopTracks();
    };
  }, [cameraOn]);

  // Sync mute & speaker state to live tracks/audio element
  useEffect(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !muted;
      });
    }
  }, [muted]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.volume = speaker ? 1 : 0.65;
    }
  }, [speaker]);

  // Establish WebRTC peer connection & realtimeClient SDP/ICE signaling
  useEffect(() => {
    if (typeof window === 'undefined' || typeof RTCPeerConnection === 'undefined') {
      return;
    }

    const callId = activeCall.callId || `call-${activeCall.chat.id}`;
    const targetUsername = activeCall.chat.peerUsername || activeCall.chat.title;
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    });
    pcRef.current = pc;

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.ontrack = (evt) => {
      evt.streams[0]?.getTracks().forEach((t) => {
        if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
          remoteStream.addTrack(t);
        }
      });
      if (!evt.streams[0] && evt.track) {
        remoteStream.addTrack(evt.track);
      }
      if (remoteVideoRef.current && remoteStream.getVideoTracks().length > 0) {
        remoteVideoRef.current.srcObject = remoteStream;
        setHasRemoteVideoTrack(true);
      }
      if (remoteAudioRef.current && remoteStream.getAudioTracks().length > 0) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    pc.onicecandidate = (evt) => {
      if (!evt.candidate) return;
      realtimeClient.send({
        type: 'call:signal',
        callId,
        targetUsername,
        signalType: 'rtc-ice',
        candidate: evt.candidate.toJSON(),
        callType: activeCall.callType,
      });
    };

    const unsubscribe = realtimeClient.subscribe((event) => {
      if (event.type !== 'call:signal') return;
      if (String(event.callId ?? '') !== callId) return;
      const sigType = String(event.signalType ?? '');

      if (sigType === 'rtc-offer' && event.sdp) {
        void (async () => {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(event.sdp as RTCSessionDescriptionInit));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            realtimeClient.send({
              type: 'call:signal',
              callId,
              targetUsername,
              signalType: 'rtc-answer',
              sdp: pc.localDescription,
              callType: activeCall.callType,
            });
          } catch {
            // Ignore negotiation race
          }
        })();
      } else if (sigType === 'rtc-answer' && event.sdp) {
        void pc
          .setRemoteDescription(new RTCSessionDescription(event.sdp as RTCSessionDescriptionInit))
          .catch(() => {});
      } else if (sigType === 'rtc-ice' && event.candidate) {
        void pc
          .addIceCandidate(new RTCIceCandidate(event.candidate as RTCIceCandidateInit))
          .catch(() => {});
      }
    });

    if (connected) {
      void (async () => {
        try {
          const offer = await pc.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: activeCall.callType === 'video' || cameraOn,
          });
          await pc.setLocalDescription(offer);
          realtimeClient.send({
            type: 'call:signal',
            callId,
            targetUsername,
            signalType: 'rtc-offer',
            sdp: pc.localDescription,
            callType: activeCall.callType,
          });
        } catch {
          // Ignore offer failure when peer media unavailable
        }
      })();
    }

    const statsInterval = window.setInterval(() => {
      if (!pcRef.current) return;
      void pcRef.current.getStats().then((report) => {
        let rttMs: number | undefined;
        let packetsLost = 0;
        let packetsSent = 0;
        let totalBytes = 0;

        report.forEach((stat) => {
          if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
            if (typeof stat.currentRoundTripTime === 'number') {
              rttMs = Math.round(stat.currentRoundTripTime * 1000);
            }
          }
          if (stat.type === 'outbound-rtp') {
            packetsSent += Number(stat.packetsSent ?? 0);
            totalBytes += Number(stat.bytesSent ?? 0);
          }
          if (stat.type === 'remote-inbound-rtp') {
            packetsLost += Number(stat.packetsLost ?? 0);
            if (rttMs === undefined && typeof stat.roundTripTime === 'number') {
              rttMs = Math.round(stat.roundTripTime * 1000);
            }
          }
        });

        const now = Date.now();
        let bitrateKbps: number | undefined;
        if (prevBytesRef.current.ts > 0 && totalBytes >= prevBytesRef.current.bytes) {
          const dtSec = Math.max(0.5, (now - prevBytesRef.current.ts) / 1000);
          bitrateKbps = Math.round(((totalBytes - prevBytesRef.current.bytes) * 8) / (dtSec * 1000));
        }
        prevBytesRef.current = { bytes: totalBytes, ts: now };

        if (rttMs !== undefined || bitrateKbps !== undefined) {
          const totalPackets = Math.max(1, packetsSent + packetsLost);
          const packetLossPct = Number(((packetsLost / totalPackets) * 100).toFixed(2));
          setLiveStats({ rttMs, packetLossPct, bitrateKbps });
        }
      }).catch(() => {});
    }, 2000);

    return () => {
      unsubscribe();
      window.clearInterval(statsInterval);
      setHasRemoteVideoTrack(false);
      setLiveStats(null);
      pc.close();
      pcRef.current = null;
      remoteStreamRef.current = null;
    };
  }, [activeCall.callId, activeCall.chat.id, activeCall.chat.peerUsername, activeCall.chat.title, activeCall.callType, connected]);

  const quality =
    connected && !qualityOverride && liveStats
      ? mapRtcStatsToQualityInfo(
          { ...liveStats, resolutionLabel: activeCall.callType === 'video' ? negotiatedResolution : undefined },
          activeCall.callType
        )
      : getCallQualityInfo(connected, seconds, activeCall.callType, qualityOverride);

  const cycleQualityPreview = () => {
    if (!connected) return;
    setQualityOverride((prev) => {
      if (!prev) return 'good';
      if (prev === 'good') return 'fair';
      if (prev === 'fair') return 'excellent';
      return undefined;
    });
  };

  const showVideoStage = activeCall.callType === 'video' || cameraOn;

  return (
    <div
      data-testid="active-call-view"
      className="w-full max-w-lg mx-auto h-full flex flex-col items-center justify-between py-6 sm:py-10 px-4 sm:px-6 text-white"
    >
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Top Status & Call-Quality Indicator */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-teal-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {activeCall.callType === 'video'
              ? `تماس تصویری ${negotiatedResolution} رمزنگاری‌شده`
              : 'تماس صوتی ۴۸kHz رمزنگاری‌شده'}
          </span>
        </div>

        <button
          type="button"
          onClick={cycleQualityPreview}
          data-testid="call-quality-indicator"
          aria-label={`وضعیت کیفیت تماس: ${quality.label}`}
          title="وضعیت اتصال و کیفیت تماس"
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer ${quality.badgeBgClass} ${quality.textClass}`}
        >
          <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
            <span
              className={`w-1 h-1.5 rounded-xs ${
                quality.bars >= 1 ? quality.dotClass : 'bg-white/25'
              }`}
            />
            <span
              className={`w-1 h-2.5 rounded-xs ${
                quality.bars >= 2 ? quality.dotClass : 'bg-white/25'
              }`}
            />
            <span
              className={`w-1 h-3.5 rounded-xs ${
                quality.bars >= 3 ? quality.dotClass : 'bg-white/25'
              }`}
            />
          </span>
          <span>{quality.label}</span>
          {connected && quality.latencyMs > 0 && (
            <span className="text-[11px] opacity-85 tabular-nums" dir="ltr">
              {toPersianDigits(quality.latencyMs)}ms
            </span>
          )}
        </button>
      </div>

      {/* Center Contact & Video/Audio Stage */}
      <div className="w-full flex flex-col items-center justify-center gap-5 my-auto py-4">
        <div className="text-center space-y-1.5">
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {activeCall.chat.title}
          </h3>
          <p
            data-testid="active-call-timer"
            className="text-base font-bold text-teal-300 tabular-nums"
          >
            {connected
              ? formatCallDuration(seconds)
              : statusText || 'در حال برقراری ارتباط...'}
          </p>
          <p className="text-xs text-slate-400">{quality.detail}</p>
        </div>

        {showVideoStage ? (
          <div className="relative w-full max-w-sm aspect-4/3 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 border border-white/10 shadow-2xl overflow-hidden flex flex-col items-center justify-center p-5">
            {hasRemoteVideoTrack ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <>
                <Avatar
                  initials={activeCall.chat.avatarInitials}
                  bgClass={activeCall.chat.avatarBg}
                  size="lg"
                />
                <p className="mt-3 text-xs font-semibold text-slate-300">
                  {connected
                    ? 'جریان رمزنگاری‌شده WebRTC برقرار است'
                    : 'در حال آماده‌سازی جریان ویدیو 8K...'}
                </p>
              </>
            )}

            {/* Local Self-View PiP */}
            <div className="absolute bottom-3 left-3 w-28 h-22 rounded-2xl bg-slate-950/90 border border-white/15 overflow-hidden flex flex-col items-center justify-center gap-1 text-center p-1 shadow-lg">
              {cameraOn && hasLiveVideoTrack ? (
                <video
                  ref={localVideoRef}
                  muted
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : cameraOn ? (
                <>
                  <Video className="w-4 h-4 text-teal-400" />
                  <span className="text-[10px] font-bold text-teal-200 leading-tight">
                    {mediaNotice ?? 'دوربین فعال'}
                  </span>
                </>
              ) : (
                <>
                  <VideoOff className="w-4 h-4 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400">
                    دوربین خاموش
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="relative flex items-center justify-center py-6">
            <div
              className={`w-36 h-36 rounded-full flex items-center justify-center transition-all ${
                connected
                  ? 'bg-teal-500/15 ring-8 ring-teal-500/10'
                  : 'bg-amber-500/10 ring-8 ring-amber-500/10'
              }`}
            >
              <Avatar
                initials={activeCall.chat.avatarInitials}
                bgClass={activeCall.chat.avatarBg}
                size="lg"
              />
            </div>
          </div>
        )}

        {(muted || speaker || cameraOn) && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
            {muted && (
              <span className="px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-200">
                میکروفون قطع است
              </span>
            )}
            {speaker && (
              <span className="px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-200">
                بلندگو روشن است
              </span>
            )}
            {activeCall.callType === 'voice' && cameraOn && (
              <span className="px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200">
                دوربین فعال شد
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls Dock */}
      <div className="w-full max-w-sm rounded-3xl bg-slate-900/90 border border-white/10 px-4 py-3.5 flex items-center justify-around gap-2 shadow-2xl">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'وصل کردن میکروفون' : 'قطع میکروفون'}
          aria-pressed={muted}
          className="flex flex-col items-center gap-1 min-w-[56px] cursor-pointer group"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              muted
                ? 'bg-white text-slate-900'
                : 'bg-slate-800 text-white group-hover:bg-slate-700'
            }`}
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </span>
          <span className="text-[10px] font-semibold text-slate-300">
            {muted ? 'وصل صدا' : 'بی‌صدا'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSpeaker}
          aria-label={speaker ? 'خاموش کردن بلندگو' : 'روشن کردن بلندگو'}
          aria-pressed={speaker}
          className="flex flex-col items-center gap-1 min-w-[56px] cursor-pointer group"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              speaker
                ? 'bg-white text-slate-900'
                : 'bg-slate-800 text-white group-hover:bg-slate-700'
            }`}
          >
            {speaker ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </span>
          <span className="text-[10px] font-semibold text-slate-300">
            بلندگو
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          aria-label={cameraOn ? 'خاموش کردن دوربین' : 'روشن کردن دوربین'}
          aria-pressed={cameraOn}
          className="flex flex-col items-center gap-1 min-w-[56px] cursor-pointer group"
        >
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              cameraOn
                ? 'bg-white text-slate-950 group-hover:bg-slate-200'
                : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
            }`}
          >
            {cameraOn ? (
              <Video className="w-5 h-5" />
            ) : (
              <VideoOff className="w-5 h-5" />
            )}
          </span>
          <span className="text-[10px] font-semibold text-slate-300">
            ویدیو
          </span>
        </button>

        <button
          type="button"
          onClick={onEndCall}
          aria-label="پایان تماس"
          className="flex flex-col items-center gap-1 min-w-[60px] cursor-pointer group"
        >
          <span className="w-14 h-12 rounded-full bg-rose-600 group-hover:bg-rose-700 text-white flex items-center justify-center transition-colors">
            <PhoneOff className="w-5 h-5" />
          </span>
          <span className="text-[10px] font-bold text-rose-300">قطع تماس</span>
        </button>
      </div>
    </div>
  );
};
