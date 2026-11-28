import React, { useState } from 'react';
import { Fuel, Coffee, AlertTriangle, Siren, X, Check } from 'lucide-react';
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
          className={`absolute top-16 left-3 right-3 z-[1000] p-3.5 rounded-2xl shadow-2xl backdrop-blur-2xl border flex items-center justify-between animate-in slide-in-from-top-4 duration-300 ${
            activeSignal.type === 'SOS'
              ? 'bg-red-950/90 border-red-500/80 text-white rim-accent-red animate-pulse'
              : 'bg-slate-900/90 border-slate-700/80 text-slate-100 shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              activeSignal.type === 'SOS' ? 'bg-red-500 text-white' : 'bg-white/10 text-amber-400'
            }`}>
              {activeSignal.type === 'SOS' ? (
                <Siren className="w-5 h-5 animate-bounce" />
              ) : activeSignal.type === 'FUEL' ? (
                <Fuel className="w-5 h-5 text-amber-400" />
              ) : activeSignal.type === 'REGROUP' ? (
                <AlertTriangle className="w-5 h-5 text-sky-400" />
              ) : (
                <Coffee className="w-5 h-5 text-amber-300" />
              )}
            </div>
            <div>
              <div className="font-bold text-xs uppercase tracking-wider">
                <span>{activeSignal.type === 'SOS' ? 'Emergency SOS' : `${activeSignal.type} Signal`}</span>
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                <strong className="text-white font-semibold">{activeSignal.senderName}</strong>: {activeSignal.note}
              </div>
            </div>
          </div>

          <button
            onClick={onDismissSignal}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/30 text-white ml-2 shrink-0 btn-tactical"
            title="Acknowledge Signal"
          >
            <Check className="w-4 h-4 font-bold" />
          </button>
        </div>
      )}

      {/* Modern Confirmation Modal for SOS */}
      {showConfirmSOS && (
        <div className="fixed inset-0 z-[2000] bg-black/80 backdrop-blur-md flex items-center justify-center p-5 animate-in fade-in">
          <div className="bg-[#0F172A] border border-red-500/40 rounded-3xl p-6 w-full max-w-sm text-center shadow-2xl rim-accent-red">
            <div className="w-14 h-14 bg-red-500/15 border border-red-500/40 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Siren className="w-7 h-7 text-red-400 animate-pulse" />
            </div>
            <h3 className="text-lg font-black text-white mb-2 tracking-tight">TRIGGER EMERGENCY SOS?</h3>
            <p className="text-slate-300 text-xs leading-relaxed mb-6 font-normal">
              This broadcasts an immediate emergency siren to all connected squad riders and shares your real-time GPS coordinates.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowConfirmSOS(false)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 active:bg-white/15 border border-white/10 rounded-2xl font-semibold text-slate-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={confirmSOS}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 active:bg-red-700 rounded-2xl font-bold text-white text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 btn-tactical"
              >
                Broadcast SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tactical Cockpit Control Dock */}
      <div className="px-3 pb-3 pt-1 z-[400]">
        <div className="glass-panel rounded-2xl p-1.5 flex items-center justify-between gap-1.5 shadow-xl border border-white/[0.08]">
          {/* Fuel Signal */}
          <button
            onClick={() => handleSignalClick('FUEL')}
            className="flex-1 py-2 px-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] active:bg-white/[0.12] border border-white/[0.06] flex flex-col items-center justify-center text-slate-300 hover:text-white transition-all btn-tactical"
          >
            <Fuel className="w-4 h-4 mb-0.5 text-amber-400" />
            <span className="text-[10px] font-bold tracking-tight">Fuel</span>
          </button>

          {/* Break / Chai Signal */}
          <button
            onClick={() => handleSignalClick('BREAK')}
            className="flex-1 py-2 px-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] active:bg-white/[0.12] border border-white/[0.06] flex flex-col items-center justify-center text-slate-300 hover:text-white transition-all btn-tactical"
          >
            <Coffee className="w-4 h-4 mb-0.5 text-amber-300" />
            <span className="text-[10px] font-bold tracking-tight">Break</span>
          </button>

          {/* Regroup Signal */}
          <button
            onClick={() => handleSignalClick('REGROUP')}
            className="flex-1 py-2 px-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] active:bg-white/[0.12] border border-white/[0.06] flex flex-col items-center justify-center text-slate-300 hover:text-white transition-all btn-tactical"
          >
            <AlertTriangle className="w-4 h-4 mb-0.5 text-sky-400" />
            <span className="text-[10px] font-bold tracking-tight">Regroup</span>
          </button>

          {/* Refined Safety SOS Button */}
          <button
            onClick={() => handleSignalClick('SOS')}
            className="flex-[1.15] py-2 px-2 rounded-xl bg-red-600/25 hover:bg-red-600/35 active:bg-red-600/50 border border-red-500/40 text-red-300 hover:text-white flex flex-col items-center justify-center transition-all btn-tactical rim-accent-red"
          >
            <Siren className="w-4 h-4 mb-0.5 text-red-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-wider text-red-300">SOS</span>
          </button>
        </div>
      </div>
    </>
  );
}
