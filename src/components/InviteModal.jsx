import React, { useState } from 'react';
import { QrCode, Copy, Check, Share2, X, Users } from 'lucide-react';

export default function InviteModal({ isOpen, onClose, roomCode }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://biker-pwa.vercel.app';
  const inviteUrl = `${origin}/?room=${roomCode || 'TRIP-77'}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(inviteUrl)}&color=000000&bgcolor=ffffff&margin=10`;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join my BIKERWALA Convoy (${roomCode})`,
          text: `Tap this link to join our live BIKERWALA motorcycle GPS radar and voice intercom:`,
          url: inviteUrl
        });
      } catch (e) {}
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-[3500] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in select-none">
      <div className="bg-[#0B111E] border border-white/10 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6 text-emerald-400" />
        </div>

        <h3 className="text-lg font-bold text-white tracking-tight mb-1">
          Invite Squad Riders
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Scan QR code or share the 1-tap convoy link. No app store installation needed!
        </p>

        {/* QR Code Container */}
        <div className="p-3 bg-white rounded-2xl inline-block shadow-xl mb-4 border-2 border-white/20">
          <img
            src={qrCodeUrl}
            alt="Squad Invite QR Code"
            className="w-44 h-44 rounded-xl"
            loading="lazy"
          />
        </div>

        {/* Room Code Badge */}
        <div className="mb-4">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
            Convoy Room Code
          </span>
          <span className="font-mono font-black text-xl text-amber-400 tracking-widest bg-white/[0.04] px-4 py-1.5 rounded-xl border border-white/[0.08] inline-block">
            {roomCode || 'TRIP-77'}
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="flex-1 py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] active:bg-white/[0.15] border border-white/10 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all btn-tactical"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
          </button>

          <button
            onClick={handleNativeShare}
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all btn-tactical"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Link</span>
          </button>
        </div>
      </div>
    </div>
  );
}
