import React, { useState } from 'react';
import { X, Mic, ArrowRight, Headphones, Volume2, Radio, Check, Copy } from 'lucide-react';

export default function BikerwalaQuickIntercomModal({
  isOpen,
  onClose,
  intercomCode,
  setIntercomCode,
  isIntercomConnected,
  onConnectIntercom,
  onDisconnectIntercom,
  isMicMuted,
  onToggleMicMute,
  activePeersCount = 0
}) {
  const [activeSegment, setActiveSegment] = useState('create'); // 'create' or 'enter'
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(intercomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    setIntercomCode(inputCode.trim().toUpperCase());
    onConnectIntercom(inputCode.trim().toUpperCase());
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="w-full flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722]">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5 leading-snug">
                <span>⚡</span> Quick Intercom
              </h3>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="w-full text-left text-xs text-slate-500 mt-2 mb-4 leading-relaxed">
          Check your helmet mic & earphones with a friend before your ride!
        </p>

        {/* Segmented Control Pill */}
        <div className="w-full bg-slate-100 p-1 rounded-2xl flex items-center mb-5">
          <button
            onClick={() => setActiveSegment('create')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeSegment === 'create'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Create Code</span>
          </button>

          <button
            onClick={() => setActiveSegment('enter')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeSegment === 'enter'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Enter Code</span>
          </button>
        </div>

        {/* Center Illustration Graphic */}
        <div className="w-28 h-28 rounded-full bg-[#FFF3EE] flex items-center justify-center mb-4 relative shadow-inner">
          <Headphones className="w-14 h-14 text-[#FF5722]" strokeWidth={2.2} />
          {isIntercomConnected && (
            <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white animate-pulse" />
          )}
        </div>

        {/* Title & Description */}
        <div className="text-center mb-4">
          <h4 className="text-base font-extrabold text-slate-900 tracking-tight">
            {isIntercomConnected ? 'Helmet Voice Mesh Active' : 'Unlimited Voice Mesh Talk'}
          </h4>
          <p className="text-xs text-slate-500 mt-1 max-w-[260px] leading-relaxed mx-auto">
            {isIntercomConnected
              ? `Connected with ${activePeersCount} rider(s). Free & unlimited real-time audio!`
              : 'Test Nearby Talk (offline peer-to-peer) & Mobile Data mesh. 100% free with no time limits!'}
          </p>
        </div>

        {/* Body based on Tab */}
        {activeSegment === 'create' ? (
          <div className="w-full mb-4">
            <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Your Channel Code</span>
                <span className="text-lg font-black font-mono tracking-wider text-[#FF5722]">
                  {intercomCode || 'BW-88'}
                </span>
              </div>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 shadow-sm transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="w-full mb-4">
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. BW-88"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
              />
            </div>
          </form>
        )}

        {/* Intercom Action Button */}
        {isIntercomConnected ? (
          <div className="w-full flex items-center gap-2">
            <button
              onClick={onToggleMicMute}
              className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                isMicMuted
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{isMicMuted ? 'Mic Muted' : 'Mic Live'}</span>
            </button>

            <button
              onClick={onDisconnectIntercom}
              className="py-3 px-4 rounded-2xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              Leave
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              if (activeSegment === 'enter' && inputCode.trim()) {
                setIntercomCode(inputCode.trim().toUpperCase());
                onConnectIntercom(inputCode.trim().toUpperCase());
              } else {
                onConnectIntercom(intercomCode || 'BW-88');
              }
            }}
            className="w-full bikerwala-button-primary py-3.5 text-sm font-bold flex items-center justify-center gap-2"
          >
            <span>⚡</span>
            <span>Start talking</span>
          </button>
        )}
      </div>
    </div>
  );
}
