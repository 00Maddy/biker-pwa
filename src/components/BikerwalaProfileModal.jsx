import React, { useState, useEffect, useRef } from 'react';
import { 
  X, User, Shield, Lock, Globe, Phone, Camera, 
  Trash2, Check, ChevronRight, Zap, Compass, BookOpen, Send, Disc,
  Calendar, MapPin, Edit3
} from 'lucide-react';

export default function BikerwalaProfileModal({
  isOpen,
  onClose,
  userProfile,
  onSaveProfile,
  onSignOut,
  onTestCrash,
  initialTab = 'profile'
}) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'profile' or 'settings'

  // Personal Details Fields (No mock data)
  const [fullName, setFullName] = useState(userProfile?.name || '');
  const [age, setAge] = useState(userProfile?.age || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [mobileNumber, setMobileNumber] = useState(userProfile?.phone || '');
  const [avatarImage, setAvatarImage] = useState(userProfile?.avatar || null);

  // Rider Attributes
  const [bikeCategory, setBikeCategory] = useState(userProfile?.bikeCategory || 'Sports');
  const [experienceLevel, setExperienceLevel] = useState(userProfile?.experienceLevel || 'Beginner');
  const [gender, setGender] = useState(userProfile?.gender || 'Male');

  // Emergency SOS & Privacy
  const [emergencyPhone, setEmergencyPhone] = useState(userProfile?.emergencyContact || '');
  const [privacy] = useState(userProfile?.privacy || 'private'); // 'public' or 'private'
  const [avatarError, setAvatarError] = useState('');
  const [avatarReading, setAvatarReading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const avatarReaderRef = useRef(null);

  // Settings
  const [cacheCleared, setCacheCleared] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      avatarReaderRef.current?.abort();
      setAvatarReading(false);
    }
    return () => avatarReaderRef.current?.abort();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    avatarReaderRef.current?.abort();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 300 * 1024) {
      setAvatarReading(false);
      setAvatarError('Choose a JPEG, PNG or WebP image up to 300 KB.');
      e.target.value = '';
      return;
    }
    setAvatarError('');
    setAvatarReading(true);
    const reader = new FileReader();
    avatarReaderRef.current = reader;
    reader.onload = () => {
      setAvatarImage(reader.result);
      setAvatarReading(false);
    };
    reader.onerror = () => {
      console.error('Unable to read profile photo:', reader.error);
      setAvatarError('Unable to read this image. Please try another.');
      setAvatarReading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e?.preventDefault();
    if (avatarReading || avatarError) return;
    const updated = {
      ...userProfile,
      name: fullName.trim() || 'Rider',
      age: age.toString().trim(),
      city: city.trim(),
      phone: mobileNumber.trim(),
      avatar: avatarImage,
      bikeCategory,
      experienceLevel,
      gender,
      emergencyContact: emergencyPhone.trim(),
      privacy
    };
    if (!onSaveProfile(updated)) {
      setSaveError('Unable to save your rider profile on this device. Please try again.');
      return;
    }
    onClose();
  };

  const handleClearCache = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      setCacheCleared(true);
      setTimeout(() => {
        setCacheCleared(false);
        window.location.reload();
      }, 1200);
    } catch (err) {
      console.warn('Cache clear error:', err);
    }
  };

  const bikeCategories = [
    { id: 'Sports', label: 'Sports', icon: Zap },
    { id: 'Cruiser', label: 'Cruiser', icon: Compass },
    { id: 'Adventure', label: 'Adventure', icon: BookOpen },
    { id: 'Touring', label: 'Touring', icon: Send },
    { id: 'Scooter', label: 'Scooter', icon: Disc },
    { id: 'Electric', label: 'Electric', icon: Zap }
  ];

  const experienceLevels = [
    { id: 'Beginner', title: 'Beginner', desc: 'New to riding' },
    { id: 'Intermediate', title: 'Intermediate', desc: 'Regular rider' },
    { id: 'Advanced', title: 'Advanced', desc: 'Pro / Track' }
  ];

  const genders = ['Male', 'Female', 'Other'];

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      <div 
        className="w-full max-w-md bg-[#F4F6F9] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header matching Bikerwala screenshot */}
        <div className="bg-white px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <button 
            type="button"
            aria-label="Close profile editor"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex bg-slate-100 p-0.5 rounded-full">
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                activeTab === 'profile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Profile
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                activeTab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Settings
            </button>
          </div>

          <div className="w-8" />
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {activeTab === 'profile' ? (
            /* Bikerwala Edit Rider Profile Form matching screenshots 13.15.57 (2), 13.15.57 (1), 13.15.57 */
            <form onSubmit={handleSave} className="space-y-4">
              {/* Top Banner Graphic & Title */}
              <div className="flex flex-col items-center text-center pt-1">
                <div className="w-36 h-24 mb-1">
                  <svg viewBox="0 0 200 140" className="w-full h-full">
                    <circle cx="50" cy="105" r="22" fill="#1E293B" stroke="#475569" strokeWidth="5" />
                    <circle cx="150" cy="105" r="20" fill="#1E293B" stroke="#475569" strokeWidth="5" />
                    <path d="M50 105 L95 105 L110 80 L70 80 Z" fill="#1E293B" />
                    <path d="M70 105 L125 105" stroke="#E2E8F0" strokeWidth="4" />
                    <path d="M85 75 C85 62 108 62 115 75 Z" fill="#FACC15" />
                    <line x1="150" y1="105" x2="115" y2="40" stroke="#94A3B8" strokeWidth="3.5" />
                    <path d="M70 78 L85 92 L105 85 L120 98" stroke="#3B82F6" strokeWidth="8" strokeLinecap="round" />
                    <path d="M85 65 L95 48 L108 55 L98 75 Z" fill="#1E293B" />
                    <line x1="98" y1="52" x2="112" y2="34" stroke="#D97706" strokeWidth="4" />
                    <circle cx="118" cy="30" r="10" fill="#FACC15" />
                  </svg>
                </div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight leading-snug">
                  Edit Rider Profile
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize your details and safety settings
                </p>
              </div>

              {/* Card 1: Avatar Card matching screenshot 13.15.57 (2) */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col items-center">
                <label className="relative cursor-pointer group">
                  <div className="w-24 h-24 rounded-full border-2 border-dashed border-slate-300 p-1 flex items-center justify-center overflow-hidden bg-slate-50 group-hover:border-[#FF5722] group-focus-within:ring-2 group-focus-within:ring-orange-400 transition">
                    {avatarImage ? (
                      <img src={avatarImage} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <User className="w-10 h-10" />
                      </div>
                    )}
                  </div>

                  {/* Orange Camera Badge */}
                  <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#FF5722] text-white flex items-center justify-center shadow-md border-2 border-white group-hover:scale-105 transition">
                    <Camera className="w-4 h-4" />
                  </div>

                  <input type="file" aria-label="Profile photo" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="sr-only" />
                </label>
                <span className="text-xs text-slate-500 font-medium mt-3">
                  Tap photo to update avatar
                </span>
                <span className="text-xs text-slate-500">JPEG, PNG or WebP up to 300 KB.</span>
                {avatarError && <p role="alert" className="mt-2 text-xs text-red-600">{avatarError}</p>}
              </div>

              {/* Card 2: Personal Details matching screenshot 13.15.57 (2) */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <User className="w-4 h-4 text-[#FF5722]" />
                  <h4>Personal Details</h4>
                </div>

                {/* Full Name */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    FULL NAME
                  </label>
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 focus-within:border-[#FF5722] focus-within:bg-white transition">
                    <Edit3 className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Age & City Side by Side */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      AGE
                    </label>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 focus-within:border-[#FF5722] focus-within:bg-white transition">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="Age"
                        className="w-full bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      CITY
                    </label>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 focus-within:border-[#FF5722] focus-within:bg-white transition">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City"
                        className="w-full bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    MOBILE NUMBER (OPTIONAL)
                  </label>
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 focus-within:border-[#FF5722] focus-within:bg-white transition">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="+91 Mobile number"
                      className="w-full bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Rider Attributes matching screenshot 13.15.57 (1) */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3.5">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <span className="text-[#FF5722]">⚡</span>
                  <h4>Rider Attributes</h4>
                </div>

                {/* Bike Category */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    BIKE CATEGORY
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {bikeCategories.map((cat) => {
                      const Icon = cat.icon;
                      const isSelected = bikeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setBikeCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 border transition ${
                            isSelected
                              ? 'bg-[#FF5722] border-[#FF5722] text-white shadow-sm'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Experience Level */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    EXPERIENCE LEVEL
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {experienceLevels.map((lvl) => {
                      const isSelected = experienceLevel === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setExperienceLevel(lvl.id)}
                          className={`p-2.5 rounded-2xl border text-center transition flex flex-col items-center justify-center ${
                            isSelected
                              ? 'bg-orange-50/60 border-[#FF5722] text-[#FF5722]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-xs font-bold leading-tight">{lvl.title}</span>
                          <span className="text-[9px] text-slate-500 leading-tight mt-0.5">{lvl.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Gender */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    GENDER
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {genders.map((g) => {
                      const isSelected = gender === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGender(g)}
                          className={`py-2 rounded-2xl text-xs font-bold border transition ${
                            isSelected
                              ? 'bg-[#0F172A] border-[#0F172A] text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Card 4: Safety & Emergency SOS matching screenshot 13.15.57 */}
              <div className="bg-[#FFF5F5] rounded-3xl p-4 border border-red-200/80 shadow-sm space-y-2.5">
                <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
                  <Shield className="w-4 h-4 text-red-600 fill-red-100" />
                  <h4>Safety & Emergency SOS</h4>
                </div>
                <p className="text-xs text-red-800 leading-relaxed">
                  If a possible crash is detected, the app may open your dialer for this number. Alerts are not guaranteed and emergency services are not contacted automatically.
                </p>

                <div>
                  <label className="text-[10px] font-bold text-red-700 uppercase tracking-wider block mb-1">
                    EMERGENCY CONTACT PHONE
                  </label>
                  <div className="flex items-center gap-2 bg-white border border-red-200 rounded-2xl px-3.5 py-2.5 shadow-inner focus-within:border-red-400">
                    <Phone className="w-4 h-4 text-red-500 shrink-0" />
                    <input
                      type="tel"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="+91 Emergency phone (Family / Guardian)"
                      className="w-full bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                {onTestCrash && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTestCrash();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <span>⚡ Test Crash Alert (No Alert Sent)</span>
                  </button>
                )}
              </div>

              {/* Card 5: Profile Privacy matching screenshot 13.15.57 */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-2.5">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Lock className="w-4 h-4 text-[#FF5722]" />
                  <h4>Profile Privacy</h4>
                </div>
                <p className="text-xs text-slate-500">The saved preference is not enforced. Public discovery and approved-friend controls are unavailable.</p>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled
                    aria-pressed={privacy === 'public'}
                    className={`p-3 rounded-2xl border text-left transition ${
                      privacy === 'public'
                        ? 'bg-orange-50/50 border-[#FF5722] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <Globe className="w-4 h-4 mb-1 text-slate-700" />
                    <span className="text-xs font-bold block">Public Profile</span>
                    <span className="text-[10px] text-slate-500 block leading-tight">Not available</span>
                  </button>

                  <button
                    type="button"
                    disabled
                    aria-pressed={privacy === 'private'}
                    className={`p-3 rounded-2xl border text-left transition ${
                      privacy === 'private'
                        ? 'bg-orange-50/50 border-[#FF5722] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <Lock className="w-4 h-4 mb-1 text-[#FF5722]" />
                    <span className="text-xs font-bold block text-[#FF5722]">Private Profile</span>
                    <span className="text-[10px] text-slate-500 block leading-tight">Not enforced</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons matching screenshot 13.15.57 */}
              {saveError && <p role="alert" className="text-xs text-red-600">{saveError}</p>}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={avatarReading || Boolean(avatarError)}
                  className="flex-[2] py-3.5 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-bold shadow-md shadow-[#FF5722]/30 flex items-center justify-center gap-1.5 transition active:scale-98 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Profile</span>
                </button>
              </div>

              {/* Sign out */}
              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-3 rounded-2xl bg-[#FFF5F5] border border-red-200 text-red-600 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-red-100 transition"
              >
                <span>Sign Out</span>
              </button>
            </form>
          ) : (
            /* Bikerwala App Settings matching screenshot 13.15.56 */
            <div className="space-y-4">
              {/* Preferences */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  PREFERENCES
                </span>

                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-semibold text-slate-800">Auto-Post Completed Rides</span>
                  <input
                    type="checkbox"
                    checked={false}
                    readOnly
                    disabled
                    className="w-5 h-5 accent-[#FF5722]"
                  />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-800">Language</span>
                  <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                    <span>English</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Notifications */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  NOTIFICATIONS
                </span>
                <p className="text-xs text-slate-500">Push and email notifications are not connected.</p>

                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-semibold text-slate-800">Push Notifications</span>
                  <input
                    type="checkbox"
                    checked={false}
                    readOnly
                    disabled
                    className="w-5 h-5 accent-[#FF5722]"
                  />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-800">Email Notifications</span>
                  <input
                    type="checkbox"
                    checked={false}
                    readOnly
                    disabled
                    className="w-5 h-5 accent-[#FF5722]"
                  />
                </div>
              </div>

              {/* Privacy & Data */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  PRIVACY & DATA
                </span>

                <button
                  type="button"
                  onClick={handleClearCache}
                  className="w-full py-2.5 flex items-center justify-between text-red-600 hover:text-red-700 transition"
                >
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    <span className="text-xs font-bold">
                      {cacheCleared ? 'Cache Cleared! Reloading...' : 'Clear App Cache'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* About Bikerwala */}
              <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  ABOUT
                </span>

                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-semibold text-slate-800">App Version</span>
                  <span className="text-xs text-slate-500 font-mono">1.0.29</span>
                </div>

                <div className="flex items-center justify-between py-1 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-800">Terms of Service</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-800">Privacy Policy</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
