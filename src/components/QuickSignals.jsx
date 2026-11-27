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
      {/* Active High-Priority Emergency / Warning Banner */}
      {activeSignal && (
        <div
          className={`absolute top-0 left-0 right-0 z-[1000] p-4 flex items-center justify-between shadow-2xl backdrop-blur-md border-b-2 ${
            activeSignal.type === 'SOS'
              ? 'bg-dangerred/95 border-red-300 text-white animate-sos'
              : 'bg-darkcard/95 border-tactical text-gray-100'
          }`}
        >
          <div className="flex items-center gap-3">
            {activeSignal.type === 'SOS' ? (
              <Siren className="w-8 h-8 text-white animate-bounce" />
            ) : activeSignal.type === 'FUEL' ? (
              <Fuel className="w-8 h-8 text-tactical" />
            ) : activeSignal.type === 'REGROUP' ? (
              <AlertTriangle className="w-8 h-8 text-dangerred" />
            ) : (
              <Coffee className="w-8 h-8 text-amber-400" />
            )}
            <div>
              <div className="font-extrabold text-lg uppercase tracking-wide">
                {activeSignal.type === 'SOS' ? '🚨 EMERGENCY SOS' : activeSignal.type} ALERT
              </div>
              <div className="text-sm opacity-90">
                <span className="font-bold underline">{activeSignal.senderName}</span>: {activeSignal.note}
              </div>
            </div>
          </div>

          <button
            onClick={onDismissSignal}
            className="p-2.5 rounded-full bg-white/20 active:bg-white/40 text-white ml-2"
            title="Acknowledge Signal"
          >
            <Check className="w-6 h-6 font-bold" />
          </button>
        </div>
      )}

      {/* Confirmation Modal for SOS (prevents accidental tap while hitting bumps) */}
      {showConfirmSOS && (
        <div className="fixed inset-0 z-[2000] bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-[#161F30] border-2 border-dangerred rounded-3xl p-6 w-full max-w-sm text-center shadow-2xl">
            <div className="w-16 h-16 bg-dangerred/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Siren className="w-10 h-10 text-dangerred animate-pulse" />
            </div>
            <h3 className="text-2xl font-black text-white mb-2">TRIGGER SOS ALARM?</h3>
            <p className="text-gray-300 text-sm mb-6">
              This will sound a piercing emergency alarm on all squad members' phones and pinpoint your bike's exact GPS location.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmSOS(false)}
                className="flex-1 py-4 bg-gray-700 active:bg-gray-600 rounded-2xl font-bold text-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={confirmSOS}
                className="flex-1 py-4 bg-dangerred active:bg-red-700 rounded-2xl font-black text-white shadow-lg shadow-red-500/50"
              >
                BROADCAST SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Giant Glove-Friendly Quick Action Bottom Dock */}
      <div className="bg-darkbg/95 backdrop-blur-lg border-t border-white/10 px-3 py-2.5 flex items-center justify-between gap-2 z-[400]">
        {/* Fuel Signal */}
        <button
          onClick={() => handleSignalClick('FUEL')}
          className="flex-1 py-3 px-2 rounded-2xl bg-[#1E293B] active:bg-[#334155] border border-tactical/30 flex flex-col items-center justify-center text-tactical font-bold text-xs btn-tactical shadow-md"
        >
          <Fuel className="w-6 h-6 mb-1 text-tactical" />
          <span>FUEL</span>
        </button>

        {/* Break / Chai Signal */}
        <button
          onClick={() => handleSignalClick('BREAK')}
          className="flex-1 py-3 px-2 rounded-2xl bg-[#1E293B] active:bg-[#334155] border border-amber-400/30 flex flex-col items-center justify-center text-amber-400 font-bold text-xs btn-tactical shadow-md"
        >
          <Coffee className="w-6 h-6 mb-1 text-amber-400" />
          <span>BREAK</span>
        </button>

        {/* Regroup Signal */}
        <button
          onClick={() => handleSignalClick('REGROUP')}
          className="flex-1 py-3 px-2 rounded-2xl bg-[#1E293B] active:bg-[#334155] border border-sky-400/30 flex flex-col items-center justify-center text-sky-400 font-bold text-xs btn-tactical shadow-md"
        >
          <AlertTriangle className="w-6 h-6 mb-1 text-sky-400" />
          <span>REGROUP</span>
        </button>

        {/* GIANT SOS BUTTON */}
        <button
          onClick={() => handleSignalClick('SOS')}
          className="flex-[1.2] py-3.5 px-2 rounded-2xl bg-dangerred active:bg-red-700 border-2 border-red-300 flex flex-col items-center justify-center text-white font-black text-sm btn-tactical shadow-lg shadow-red-600/40"
        >
          <Siren className="w-6 h-6 mb-0.5 animate-pulse" />
          <span>SOS</span>
        </button>
      </div>
    </>
  );
}
