import React, { useState } from 'react';
import { Fuel, Coffee, AlertTriangle, Siren, X, Check, Volume2 } from 'lucide-react';
import { soundPlayer } from '../utils/audioAlert';

export default function QuickSignals({ onSendSignal, activeSignal, onDismissSignal }) {
  const [showConfirmSOS, setShowConfirmSOS] = useState(false);

  const handleSignalClick = (type) => {
    if (type === 'SOS') {
      setShowConfirmSOS(true);
      return;
    }

    if (type === 'FUEL') {
      soundPlayer.playFuel();
      onSendSignal('FUEL', 'Fuel stop requested soon');
    } else if (type === 'REGROUP') {
      soundPlayer.playRegroup();
      onSendSignal('REGROUP', 'Regroup / Pull over safely');
    } else if (type === 'BREAK') {
      soundPlayer.playBreak();
      onSendSignal('BREAK', 'Chai / Coffee break stop');
    }
  };

  const confirmSOS = () => {
    setShowConfirmSOS(false);
    soundPlayer.playSOS();
    onSendSignal('SOS', 'CRITICAL SOS: Emergency assistance needed!');
  };

  return (
    <>
      {/* High-Priority Signal Alert Island Banner */}
      {activeSignal && (
        <div
          className={`absolute top-16 left-3 right-3 z-[1000] p-4 rounded-3xl shadow-2xl backdrop-blur-2xl border flex items-center justify-between animate-in slide-in-from-top-4 duration-300 ${
            activeSignal.type === 'SOS'
              ? 'bg-red-950/90 border-red-500 text-white neon-glow-red animate-pulse'
              : 'bg-slate-900/90 border-amber-500/50 text-gray-100 shadow-[0_0_25px_rgba(245,158,11,0.3)]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
              activeSignal.type === 'SOS' ? 'bg-red-500 text-white animate-bounce' : 'bg-amber-500/20 text-amber-400'
            }`}>
              {activeSignal.type === 'SOS' ? (
                <Siren className="w-7 h-7" />
              ) : activeSignal.type === 'FUEL' ? (
                <Fuel className="w-7 h-7 text-amber-400" />
              ) : activeSignal.type === 'REGROUP' ? (
                <AlertTriangle className="w-7 h-7 text-sky-400" />
              ) : (
                <Coffee className="w-7 h-7 text-amber-300" />
              )}
            </div>
            <div>
              <div className="font-black text-sm uppercase tracking-wider flex items-center gap-2">
                <span>{activeSignal.type === 'SOS' ? '🚨 CRITICAL EMERGENCY SOS' : `${activeSignal.type} ALERT`}</span>
              </div>
              <div className="text-xs text-gray-200 mt-0.5">
                <strong className="text-white underline">{activeSignal.senderName}</strong>: {activeSignal.note}
              </div>
            </div>
          </div>

          <button
            onClick={onDismissSignal}
            className="p-3 rounded-2xl bg-white/20 active:bg-white/40 text-white ml-2 shrink-0 btn-tactical"
            title="Acknowledge Signal"
          >
            <Check className="w-5 h-5 font-black" />
          </button>
        </div>
      )}

      {/* Modern Confirmation Modal for SOS */}
      {showConfirmSOS && (
        <div className="fixed inset-0 z-[2000] bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-[#121828] border-2 border-red-500 rounded-3xl p-6 w-full max-w-sm text-center shadow-2xl neon-glow-red">
            <div className="w-16 h-16 bg-red-500/20 border border-red-500/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Siren className="w-9 h-9 text-red-500 animate-pulse" />
            </div>
            <h3 className="text-xl font-black text-white mb-2">TRIGGER EMERGENCY SOS?</h3>
            <p className="text-gray-300 text-xs leading-relaxed mb-6">
              This will sound a piercing emergency alarm on all squad members' phones and pinpoint your bike's exact GPS location.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmSOS(false)}
                className="flex-1 py-3.5 bg-white/10 active:bg-white/20 rounded-2xl font-bold text-gray-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={confirmSOS}
                className="flex-1 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 active:from-red-700 active:to-rose-700 rounded-2xl font-black text-white text-xs uppercase tracking-wider shadow-lg shadow-red-600/50 btn-tactical"
              >
                BROADCAST SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tactical Handlebar Control Dock */}
      <div className="px-3 pb-3 pt-1.5 z-[400]">
        <div className="glass-panel rounded-3xl p-2 flex items-center justify-between gap-2 shadow-2xl">
          {/* Fuel Signal */}
          <button
            onClick={() => handleSignalClick('FUEL')}
            className="flex-1 py-3 px-2 rounded-2xl bg-gradient-to-b from-slate-800/80 to-slate-900/80 active:from-slate-700 active:to-slate-800 border border-amber-500/30 flex flex-col items-center justify-center text-amber-400 font-black text-[11px] btn-tactical shadow-md hover:border-amber-500/60 transition-all"
          >
            <Fuel className="w-5 h-5 mb-1 text-amber-400" />
            <span>FUEL</span>
          </button>

          {/* Break / Chai Signal */}
          <button
            onClick={() => handleSignalClick('BREAK')}
            className="flex-1 py-3 px-2 rounded-2xl bg-gradient-to-b from-slate-800/80 to-slate-900/80 active:from-slate-700 active:to-slate-800 border border-amber-300/30 flex flex-col items-center justify-center text-amber-300 font-black text-[11px] btn-tactical shadow-md hover:border-amber-300/60 transition-all"
          >
            <Coffee className="w-5 h-5 mb-1 text-amber-300" />
            <span>CHAI</span>
          </button>

          {/* Regroup Signal */}
          <button
            onClick={() => handleSignalClick('REGROUP')}
            className="flex-1 py-3 px-2 rounded-2xl bg-gradient-to-b from-slate-800/80 to-slate-900/80 active:from-slate-700 active:to-slate-800 border border-sky-400/30 flex flex-col items-center justify-center text-sky-400 font-black text-[11px] btn-tactical shadow-md hover:border-sky-400/60 transition-all"
          >
            <AlertTriangle className="w-5 h-5 mb-1 text-sky-400" />
            <span>REGROUP</span>
          </button>

          {/* GIANT SOS BUTTON */}
          <button
            onClick={() => handleSignalClick('SOS')}
            className="flex-[1.2] py-3.5 px-2 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 active:from-red-700 active:to-rose-700 border-2 border-red-400/80 flex flex-col items-center justify-center text-white font-black text-xs btn-tactical shadow-xl neon-glow-red"
          >
            <Siren className="w-5 h-5 mb-0.5 animate-pulse" />
            <span>SOS</span>
          </button>
        </div>
      </div>
    </>
  );
}
