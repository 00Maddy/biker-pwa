import React, { useState } from 'react';
import { HeartPulse, Phone, Bike, AlertCircle, X, ShieldAlert, Check } from 'lucide-react';

export default function IceModal({ isOpen, onClose, riders, currentUserId }) {
  const [activeTab, setActiveTab] = useState('MY_ICE');
  const [bloodGroup, setBloodGroup] = useState(localStorage.getItem('motosquad_ice_blood') || 'O+');
  const [contactName, setContactName] = useState(localStorage.getItem('motosquad_ice_name') || '');
  const [contactPhone, setContactPhone] = useState(localStorage.getItem('motosquad_ice_phone') || '');
  const [bikeInfo, setBikeInfo] = useState(localStorage.getItem('motosquad_ice_bike') || '');
  const [allergies, setAllergies] = useState(localStorage.getItem('motosquad_ice_notes') || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('motosquad_ice_blood', bloodGroup);
    localStorage.setItem('motosquad_ice_name', contactName);
    localStorage.setItem('motosquad_ice_phone', contactPhone);
    localStorage.setItem('motosquad_ice_bike', bikeInfo);
    localStorage.setItem('motosquad_ice_notes', allergies);

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[2500] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="glass-panel border-t sm:border border-red-500/30 rounded-t-[32px] sm:rounded-3xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto shadow-2xl animate-drawer">
        {/* Grab Handle */}
        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 text-red-500">
            <HeartPulse className="w-6 h-6 animate-pulse" />
            <h3 className="text-lg font-black text-white tracking-wide">ICE EMERGENCY CARD</h3>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full bg-white/5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: My Card vs Squad Cards */}
        <div className="flex rounded-2xl bg-black/40 p-1 my-4 border border-white/10">
          <button
            onClick={() => setActiveTab('MY_ICE')}
            className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all ${
              activeTab === 'MY_ICE' ? 'bg-red-600 text-white shadow-lg neon-glow-red' : 'text-gray-400 hover:text-white'
            }`}
          >
            My Medical / Bike Info
          </button>
          <button
            onClick={() => setActiveTab('SQUAD_ICE')}
            className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all ${
              activeTab === 'SQUAD_ICE' ? 'bg-white/15 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            Squad Emergency Cards
          </button>
        </div>

        {activeTab === 'MY_ICE' ? (
          <form onSubmit={handleSave} className="space-y-4">
            <p className="text-xs text-gray-400">
              Crucial information accessible offline in case of accident, hospital triage, or traffic checkpost.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {/* Blood Group */}
              <div>
                <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-3 text-white font-black text-sm focus:border-red-500 focus:outline-none"
                >
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                    <option key={b} value={b} className="bg-slate-900 text-white">
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bike Details */}
              <div>
                <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">Bike Model & Reg</label>
                <input
                  type="text"
                  placeholder="e.g. Himalayan / KA-01"
                  value={bikeInfo}
                  onChange={(e) => setBikeInfo(e.target.value)}
                  className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-3 text-xs text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
              <div className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> Emergency Contact (Family / Doctor)
              </div>
              <input
                type="text"
                placeholder="Contact Name (e.g. Spouse / Parent)"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Emergency Phone Number"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder-gray-500 focus:outline-none"
              />
            </div>

            {/* Allergies / Medical Notes */}
            <div>
              <label className="block text-[11px] font-black text-gray-400 uppercase mb-1">Allergies / Medical Notes</label>
              <input
                type="text"
                placeholder="e.g. Penicillin allergy, Diabetic, None"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-2xl px-3.5 py-3 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 active:from-red-700 active:to-rose-700 text-white font-black text-xs uppercase tracking-wider shadow-xl neon-glow-red btn-tactical flex items-center justify-center gap-2"
            >
              {savedSuccess ? <Check className="w-4 h-4 font-black" /> : null}
              <span>{savedSuccess ? 'SAVED TO PHONE' : 'SAVE ICE CARD'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-gray-400 mb-2">Emergency cards for riders in this trip room:</p>
            {Array.from(riders.values()).map((r) => (
              <div key={r.id} className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-white text-sm">
                    {r.name} {r.isSelf && '(You)'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-black">
                    Blood: {r.isSelf ? bloodGroup : r.ice?.bloodGroup || 'O+'}
                  </span>
                </div>
                <div className="text-xs text-gray-400">
                  Bike: <span className="text-gray-200">{r.isSelf ? bikeInfo || 'N/A' : r.ice?.bikeInfo || 'N/A'}</span>
                </div>
                {(r.isSelf ? contactPhone : r.ice?.contactPhone) && (
                  <a
                    href={`tel:${r.isSelf ? contactPhone : r.ice?.contactPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 font-bold text-xs border border-emerald-500/30"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call ICE ({r.isSelf ? contactName : r.ice?.contactName})
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
