import React, { useEffect, useState } from 'react';
import type { Chat } from '../types/rubika';
import { startRingtoneLoop, stopRingtoneLoop } from '../utils/soundEffects';
import { ActiveCallView } from './ActiveCallView';

interface ActiveCallOverlayProps {
  call: {
    chat: Chat;
    callType: 'voice' | 'video';
    callId?: string;
    localUsername?: string;
  } | null;
  connected: boolean;
  peerOnline?: boolean | null;
  statusText?: string;
  onEndCall: (durationSec: number) => void;
}

export const ActiveCallOverlay: React.FC<ActiveCallOverlayProps> = ({
  call,
  connected,
  peerOnline,
  statusText,
  onEndCall,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);

  useEffect(() => {
    if (!call) {
      setSeconds(0);
      setMuted(false);
      setSpeaker(false);
      stopRingtoneLoop();
      return;
    }
    setSeconds(0);
    setMuted(false);
    setSpeaker(call.callType === 'video');
    setCameraOn(call.callType === 'video');
  }, [call]);

  useEffect(() => {
    if (call && !connected) {
      startRingtoneLoop();
    } else {
      stopRingtoneLoop();
    }
    return () => {
      stopRingtoneLoop();
    };
  }, [call, connected]);

  useEffect(() => {
    if (!call || !connected) return;
    const interval = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [call, connected]);

  if (!call) return null;

  const computedStatusText =
    statusText ??
    (peerOnline === false
      ? 'کاربر در حال حاضر آفلاین است'
      : peerOnline === true
        ? 'در حال زنگ خوردن آنلاین...'
        : 'در حال ارسال سیگنال تماس آنلاین...');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`تماس فعال با ${call.chat.title}`}
      className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-md flex flex-col"
    >
      <ActiveCallView
        activeCall={call}
        connected={connected}
        statusText={computedStatusText}
        seconds={seconds}
        muted={muted}
        speaker={speaker}
        cameraOn={cameraOn}
        onToggleMute={() => setMuted((v) => !v)}
        onToggleSpeaker={() => setSpeaker((v) => !v)}
        onToggleCamera={() => setCameraOn((v) => !v)}
        onEndCall={() => onEndCall(seconds)}
      />
    </div>
  );
};
