import React, { useState, useRef } from 'react';
import { Fuel, AlertTriangle, Coffee, Siren, X, Sparkles } from 'lucide-react';

export default function GloveSwipeOverlay({ isOpen, onClose, onAction }) {
  const [hudFeedback, setHudFeedback] = useState(null);
  const [holdProgress, setHoldProgress] = useState(0);

  const touchStartRef = useRef({ x: 0, y: 0, time: 0 });
  const holdTimerRef = useRef(null);
  const progressIntervalRef = useRef(null);

  if (!isOpen) return null;

  const triggerAction = (type, title, icon, note) => {
    if (navigator.vibrate) {
      navigator.vibrate([150, 60, 150]);
    }
    setHudFeedback({ title, icon, color: type === 'SOS' ? 'text-dangerred' : 'text-tactical' });
    onAction(type, note);

    setTimeout(() => {
      setHudFeedback(null);
    }, 1800);
  };

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };

    // Start 2.2-second SOS hold detection
    setHoldProgress(0);
    let current = 0;
    progressIntervalRef.current = setInterval(() => {
      current += 5;
      setHoldProgress(Math.min(current, 100));
    }, 100);

    holdTimerRef.current = setTimeout(() => {
      clearInterval(progressIntervalRef.current);
      triggerAction('SOS', 'EMERGENCY SOS BROADCASTED', <Siren className="w-16 h-16 animate-bounce text-dangerred" />, 'CRITICAL SOS: Emergency assistance needed!');
      setHoldProgress(0);
    }, 2000);
  };

  const handleTouchEnd = (e) => {
    clearTimeout(holdTimerRef.current);
    clearInterval(progressIntervalRef.current);
    setHoldProgress(0);

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    // Minimum swipe threshold (50px)
    if (absX > 60 || absY > 60) {
      if (absX > absY) {
        // Horizontal swipe
        if (deltaX > 0) {
          // Swipe Right -> FUEL
          triggerAction('FUEL', 'FUEL ALERT SENT', <Fuel className="w-16 h-16 text-tactical" />, 'Fuel stop requested soon');
        } else {
          // Swipe Left -> REGROUP
          triggerAction('REGROUP', 'REGROUP HORN SENT', <AlertTriangle className="w-16 h-16 text-sky-400" />, 'Regroup / Pull over safely');
        }
      } else {
        // Vertical swipe
        if (deltaY < 0) {
          // Swipe Up -> BREAK
          triggerAction('BREAK', 'CHAI BREAK SENT', <Coffee className="w-16 h-16 text-amber-400" />, 'Chai / Coffee break stop');
        }
      }
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="absolute inset-0 z-[800] bg-black/40 backdrop-blur-[2px] flex flex-col justify-between p-4 select-none touch-none"
    >
      {/* Top Banner & Exit Button */}
      <div className="flex items-center justify-between bg-[#161F30]/90 border border-tactical/50 rounded-2xl px-4 py-2.5 shadow-xl">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧤</span>
          <div>
            <div className="text-xs font-black text-tactical uppercase tracking-wider">
              GLOVE MODE ACTIVE
            </div>
            <div className="text-[10px] text-gray-300">
              Knuckle Swipes: <strong>Right</strong> = Fuel &bull; <strong>Left</strong> = Regroup &bull; <strong>Up</strong> = Chai
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-xl bg-white/10 active:bg-white/20 text-white flex items-center gap-1 text-xs font-bold"
        >
          <X className="w-4 h-4" />
          <span>EXIT</span>
        </button>
      </div>

      {/* Central Visual HUD Feedback or SOS Hold Progress */}
      <div className="flex-1 flex flex-col items-center justify-center pointer-events-none">
        {hudFeedback ? (
          <div className="bg-[#121826]/95 border-2 border-white/20 rounded-3xl p-6 flex flex-col items-center gap-3 shadow-2xl animate-in zoom-in-95">
            {hudFeedback.icon}
            <div className="text-base font-black text-white uppercase tracking-wider text-center">
              {hudFeedback.title}
            </div>
          </div>
        ) : holdProgress > 0 ? (
          <div className="bg-[#121826]/95 border-2 border-dangerred rounded-3xl p-6 flex flex-col items-center gap-3 shadow-2xl">
            <Siren className="w-12 h-12 text-dangerred animate-pulse" />
            <div className="text-xs font-black text-white uppercase tracking-wider">
              HOLD FOR SOS ({holdProgress}%)
            </div>
            <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-dangerred transition-all duration-100"
                style={{ width: `${holdProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 max-w-xs w-full opacity-60">
            <div className="p-4 rounded-2xl bg-[#161F30] border border-white/10 text-center">
              <div className="text-2xl mb-1">👉 ⛽</div>
              <div className="text-[11px] font-bold text-gray-300">Swipe Right</div>
              <div className="text-[10px] text-tactical font-black">NEED FUEL</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#161F30] border border-white/10 text-center">
              <div className="text-2xl mb-1">👈 🛑</div>
              <div className="text-[11px] font-bold text-gray-300">Swipe Left</div>
              <div className="text-[10px] text-sky-400 font-black">REGROUP</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#161F30] border border-white/10 text-center col-span-2">
              <div className="text-2xl mb-1">👆 ☕</div>
              <div className="text-[11px] font-bold text-gray-300">Swipe Up</div>
              <div className="text-[10px] text-amber-400 font-black">CHAI / BREAK</div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Hint */}
      <div className="text-center text-[11px] text-gray-300 font-semibold bg-black/60 rounded-xl py-1.5 px-3">
        Hold screen for 2 sec anywhere to sound Emergency SOS
      </div>
    </div>
  );
}
