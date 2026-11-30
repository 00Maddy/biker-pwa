import React from 'react';
import { Compass, Map, Search, Users, User } from 'lucide-react';

export default function BikerwalaBottomNav({
  activeTab,
  onSelectTab,
  unreadCount = 0
}) {
  const tabs = [
    { id: 'home', label: 'Home', icon: Compass },
    { id: 'map', label: 'Map', icon: Map },
    { id: 'explore', label: 'Explore', icon: Search },
    { id: 'clubs', label: 'Clubs', icon: Users, badge: unreadCount },
    { id: 'profile', label: 'Profile', icon: User }
  ];

  return (
    <div className="bikerwala-bottom-nav absolute bottom-0 left-0 right-0 z-[600] border-t shadow-lg px-2 py-1.5 flex items-center justify-around select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-1 min-w-0 flex-col items-center justify-center py-1 px-1 transition-colors relative ${
              isActive ? 'text-bikerwala-primary' : 'text-bikerwala-text-muted hover:text-bikerwala-text'
            }`}
          >
            <div className="relative">
              <Icon className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${isActive ? 'scale-110' : ''}`} />
              {Boolean(tab.badge) && (
                <span className="absolute -top-1 -right-2 bg-bikerwala-primary text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full min-w-[16px] text-center">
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
