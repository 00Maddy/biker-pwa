import React, { useState, useEffect, useRef } from 'react';
import { Siren, ShieldAlert, CheckCircle, AlertTriangle } from 'lucide-react';
import { soundPlayer } from '../utils/audioAlert';

export default function CrashModal({ isOpen, crashData, onCancel, onBroadcastSOS }) {
  const [countdown, setCountdown] = useState(30);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setCountdown(30);
      soundPlayer.speak('Crash detected. Emergency SOS will broadcast to your squad in 30 seconds. Tap I am OK to cancel.');

      // Sound warning beeps every 3 seconds
      const beepInterval = setInterval(() => {
        soundPlayer.playSOS();
      }, 3500);

      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            clearInterval(beepInterval);
            onBroadcastSOS?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(timerRef.current);
        clearInterval(beepInterval);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[4000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in select-none">
      <div className="bg-[#12070A] border-2 border-red-500 rounded-3xl p-6 sm:p-7 w-full max-w-sm text-center shadow-2xl rim-accent-red relative">
        {/* Pulsing Emergency Beacon */}
        <div className="w-20 h-20 bg-red-500/20 border-2 border-red-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
          <Siren className="w-10 h-10 text-red-500 animate-bounce" />
        </div>

        <div className="inline-block px-3 py-1 bg-red-500/25 border border-red-500/40 rounded-full text-red-400 font-black text-[11px] uppercase tracking-wider mb-2">
          Automated Impact Detection
        </div>

        <h2 className="text-2xl font-black text-white tracking-tight mb-1">
          CRASH DETECTED!
        </h2>
        
        <p className="text-slate-300 text-xs mb-5 leading-relaxed font-medium">
          High-G impact recorded ({crashData?.magnitude || '32+'} m/s²). Broadcasting GPS distress call to your squad in:
        </p>

        {/* Giant Countdown Clock */}
        <div className="w-24 h-24 rounded-full border-4 border-red-500/30 border-t-red-500 flex items-center justify-center mx-auto mb-6 bg-black/40 shadow-inner">
          <span className="text-4xl font-black font-mono text-red-400 tracking-tight">
            {countdown}
          </span>
        </div>

        {/* Cancel Button - High Visibility Green */}
        <button
          onClick={onCancel}
          className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-black text-base uppercase tracking-wider shadow-xl transition-all btn-tactical mb-3 flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-5 h-5 text-slate-950" />
          <span>I'M OK — CANCEL SOS</span>
        </button>

        {/* Immediate Send SOS Button */}
        <button
          onClick={onBroadcastSOS}
          className="w-full py-2.5 rounded-xl bg-red-600/30 hover:bg-red-600/50 border border-red-500/40 text-red-300 font-bold text-xs uppercase tracking-wider transition-all"
        >
          Send SOS Immediately
        </button>
      </div>
    </div>
  );
}
