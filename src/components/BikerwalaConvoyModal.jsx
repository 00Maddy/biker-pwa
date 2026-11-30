import React, { useEffect, useState } from 'react';
import { 
  X, Users, QrCode, Copy, Check, Share2, Shield, Navigation, 
  ArrowRight, Radio, UserPlus, Compass, AlertTriangle, Play
} from 'lucide-react';

export default function BikerwalaConvoyModal({
  isOpen,
  onClose,
  roomCode,
  setRoomCode,
  riders,
  userProfile,
  onJoinRoom,
  onOpenGpxPlanner,
  onOpenTripPlanner,
  initialTab = 'convoy',
  separationDistance,
  setSeparationDistance
}) {
  const [activeTab, setActiveTab] = useState('convoy'); // 'convoy' or 'join'
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  const inviteUrl = `${window.location.origin}/?room=${roomCode}`;

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Bikerwala Convoy Ride: ${roomCode}`,
          text: `Join our live motorcycle convoy on Bikerwala with code: ${roomCode}`,
          url: inviteUrl
        });
      } catch (err) {
        handleCopyInvite();
      }
    } else {
      handleCopyInvite();
    }
  };

  const handleToggleQr = () => {
    if (!qrDataUrl) {
      setQrDataUrl(`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(inviteUrl)}&color=000000&bgcolor=ffffff&margin=8`);
    }
    setShowQr(!showQr);
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    const clean = inputCode.trim().toUpperCase();
    setRoomCode(clean);
    onJoinRoom(clean);
    setActiveTab('convoy');
  };

  if (!isOpen) return null;

  const riderList = Array.from(riders?.values?.() || []).filter((rider) => !rider.isSelf);

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div 
        className="w-full max-w-md bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <button 
            type="button"
            aria-label="Close convoy"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex bg-slate-100 p-0.5 rounded-full">
            <button
              onClick={() => setActiveTab('convoy')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                activeTab === 'convoy' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              My Convoy
            </button>
            <button
              onClick={() => setActiveTab('join')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                activeTab === 'join' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Join Ride
            </button>
          </div>

          <div className="w-8" />
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {activeTab === 'join' ? (
            /* Bikerwala Join Private Ride matching screenshot 13.15.55 */
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722] mb-1">
                  <Compass className="w-6 h-6" />
                </div>

                <h3 className="text-base font-bold text-slate-900">Join Private Ride</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Enter the invite code shared by the ride creator to join their live convoy radar & voice mesh.
                </p>

                <div className="pt-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    INVITE CODE
                  </label>
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    placeholder="e.g. TRIP-77"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-900 tracking-wider focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!inputCode.trim()}
                  className="w-full bikerwala-button-primary py-3.5 text-xs font-bold shadow-md shadow-[#FF5722]/30 flex items-center justify-center gap-1.5 transition active:scale-98 disabled:opacity-50"
                >
                  <span>Join Ride</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* Current Convoy Screen */
            <div className="space-y-4">
              {/* Convoy Code Card */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      ACTIVE CONVOY CODE
                    </span>
                    <span className="text-xl font-black font-mono tracking-wider text-[#FF5722]">
                      {roomCode}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleToggleQr}
                      className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-sm"
                      title="Show QR Code"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>

                    <button
                      onClick={handleShare}
                      className="px-3.5 py-2.5 rounded-2xl bg-[#FF5722] text-white text-xs font-bold hover:bg-[#F4511E] transition flex items-center gap-1.5 shadow-sm shadow-[#FF5722]/30"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                      <span>{copied ? 'Copied' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                {showQr && qrDataUrl && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col items-center animate-in fade-in">
                    <img src={qrDataUrl} alt="Convoy QR" className="w-44 h-44 rounded-xl border border-slate-200" />
                    <p className="text-[10px] text-slate-400 font-mono mt-2">Scan to auto-join convoy</p>
                  </div>
                )}
              </div>

              {/* Rider Roster */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                    <Users className="w-4 h-4 text-[#FF5722]" />
                    <h4>Convoy Pack ({riderList.length + 1})</h4>
                  </div>
                </div>

                {/* Current User */}
                <div className="flex items-center justify-between p-3 rounded-2xl bg-orange-50/40 border border-orange-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#FF5722] text-white font-bold text-xs flex items-center justify-center">
                      {(userProfile?.name || 'R')[0]}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block leading-tight">
                        {userProfile?.name || 'You (Host)'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {userProfile?.bikeCategory || 'Rider'} • {userProfile?.role || 'Rider'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#FF5722]">{userProfile?.role || 'RIDER'}</span>
                </div>

                {/* Peer Riders */}
                {riderList.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    Share your convoy code to bring fellow riders onto your live radar!
                  </p>
                ) : (
                  riderList.map((peer, idx) => (
                    <div key={peer.id || idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">
                          {(peer.name || 'R')[0]}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-900 block leading-tight">
                            {peer.name || 'Convoy Member'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {peer.speed != null ? `${Math.round(peer.speed)} km/h` : 'Speed unavailable'}{peer.battery != null ? ` • ${peer.battery}% batt` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">MEMBER</span>
                    </div>
                  ))
                )}
              </div>

              {/* Tour & Route Planner Buttons */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Multi-Day Tour Itinerary</h4>
                  <p className="text-[10px] text-slate-500">Plan multi-day legs, fuel stops & T-CLOCS</p>
                </div>
                <button
                  onClick={onOpenTripPlanner}
                  className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#FF5722] to-amber-500 text-white text-xs font-bold transition shadow-sm active:scale-95"
                >
                  Plan Tour
                </button>
              </div>

              {/* GPX Button */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">GPX Route & Waypoints</h4>
                  <p className="text-[10px] text-slate-500">Load GPX trail files or set convoy stops</p>
                </div>
                <button
                  onClick={onOpenGpxPlanner}
                  className="px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                >
                  Open GPX
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
