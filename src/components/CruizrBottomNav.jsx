import React from 'react';
import { Compass, Users, Bike, User } from 'lucide-react';

export default function CruizrBottomNav({
  activeTab,
  onSelectTab,
  unreadCount = 0
}) {
  const tabs = [
    { id: 'home', label: 'Home', icon: Compass },
    { id: 'clubs', label: 'Clubs', icon: Users, badge: unreadCount },
    { id: 'garage', label: 'Garage', icon: Bike },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <div className="absolute bottom-0 left-0 right-0 z-[600] bg-white border-t border-slate-200/90 shadow-lg px-2 py-1.5 flex items-center justify-around select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex flex-col items-center justify-center py-1 px-3 min-w-[64px] transition-colors relative ${
              isActive ? 'text-[#FF5722]' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <div className="relative">
              <Icon className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${isActive ? 'scale-110' : ''}`} />
              {Boolean(tab.badge) && (
                <span className="absolute -top-1 -right-2 bg-[#FF5722] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full min-w-[16px] text-center">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className={`text-[10px] sm:text-[11px] mt-0.5 font-semibold ${isActive ? 'font-bold' : ''}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
