import React, { useState } from 'react';
import { X, Copy, Check, Users, Shield, Battery, HeartPulse, Share2, Info } from 'lucide-react';
import { calculateDistanceMeters, formatDistance } from '../utils/geo';

export default function RosterModal({
  isOpen,
  onClose,
  riders,
  myLocation,
  roomCode,
  onOpenIce
}) {
  const [copiedRole, setCopiedRole] = useState(null);

  if (!isOpen) return null;

  const handleShareRoleLink = (role) => {
    const url = `${window.location.origin}/?room=${roomCode}&role=${role}`;
    if (navigator.share) {
      navigator.share({
        title: `Join my Bike Trip on MotoSquad`,
        text: `Join squad room ${roomCode} as ${role} rider:`,
        url
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      setCopiedRole(role);
      setTimeout(() => setCopiedRole(null), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-[1500] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="glass-panel border-t sm:border border-white/15 rounded-t-[32px] sm:rounded-3xl w-full max-w-md p-6 max-h-[85vh] overflow-y-auto shadow-2xl animate-drawer">
        {/* Grab Handle */}
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-400" />
            <h3 className="text-xl font-black text-white">SQUAD ROSTER</h3>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Room & Invite Header Card */}
        <div className="my-4 p-4 rounded-2xl bg-[#0B0F19] border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-[10px] text-gray-400 uppercase font-semibold">Shared Room Code</div>
              <div className="text-2xl font-black font-mono tracking-wider text-tactical">{roomCode}</div>
            </div>
            <div className="text-right">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                riders.size >= 3 ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-300'
              }`}>
                {riders.size}/3 Connected
              </span>
            </div>
          </div>

          {/* Quick WhatsApp Invite Buttons for the 2 other slots */}
          <div className="text-[11px] font-bold text-gray-400 mb-2">Send WhatsApp link to friends:</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleShareRoleLink('Mid')}
              className="py-2.5 px-3 rounded-xl bg-[#1E293B] active:bg-[#334155] border border-white/15 text-white font-bold text-xs flex items-center justify-center gap-1.5 btn-tactical"
            >
              {copiedRole === 'Mid' ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Share2 className="w-3.5 h-3.5 text-tactical" />}
              <span>{copiedRole === 'Mid' ? 'COPIED!' : 'Invite Mid Rider'}</span>
            </button>

            <button
              onClick={() => handleShareRoleLink('Sweep')}
              className="py-2.5 px-3 rounded-xl bg-[#1E293B] active:bg-[#334155] border border-white/15 text-white font-bold text-xs flex items-center justify-center gap-1.5 btn-tactical"
            >
              {copiedRole === 'Sweep' ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Share2 className="w-3.5 h-3.5 text-neonblue" />}
              <span>{copiedRole === 'Sweep' ? 'COPIED!' : 'Invite Sweep Rider'}</span>
            </button>
          </div>
        </div>

        {/* Riders List */}
        <div className="space-y-3 mb-6">
          <div className="text-xs uppercase font-bold tracking-wider text-gray-400 flex items-center justify-between">
            <span>Riders in Formation</span>
            <button onClick={onOpenIce} className="text-dangerred text-[11px] font-bold flex items-center gap-1">
              <HeartPulse className="w-3.5 h-3.5" /> View ICE Cards
            </button>
          </div>

          {Array.from(riders.values()).map((rider) => {
            let distStr = 'Current User';
            let isSeparated = false;
            if (!rider.isSelf && myLocation?.lat && rider.lat) {
              const d = calculateDistanceMeters(myLocation.lat, myLocation.lng, rider.lat, rider.lng);
              distStr = `${formatDistance(d)} away`;
              if (d > 1000) isSeparated = true;
            }

            return (
              <div
                key={rider.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                  isSeparated ? 'bg-red-950/30 border-red-500/40' : 'bg-[#1E293B] border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-md border-2 border-white/30"
                    style={{ backgroundColor: rider.color || '#00E676' }}
                  >
                    🏍️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-base">{rider.name}</span>
                      {rider.isSelf && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#00E676]/20 text-[#00E676] font-bold">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                      <span className="text-amber-400 font-semibold">{rider.role || 'Rider'}</span>
                      <span>•</span>
                      <span className={isSeparated ? 'text-dangerred font-bold' : ''}>{distStr}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono font-bold text-sm text-gray-200">
                    {rider.speed != null ? `${rider.speed} km/h` : '0 km/h'}
                  </div>
                  <div className="text-[11px] text-gray-400 flex items-center justify-end gap-1 mt-0.5">
                    {rider.battery != null && (
                      <span className="flex items-center gap-0.5">
                        <Battery className={`w-3 h-3 ${rider.battery < 20 ? 'text-red-400' : 'text-gray-300'}`} />
                        {rider.battery}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {riders.size < 3 && (
            <div className="p-3 rounded-2xl bg-white/5 border border-dashed border-white/15 text-center text-xs text-gray-400">
              Waiting for {3 - riders.size} other rider(s) to join room <strong className="text-tactical">{roomCode}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
