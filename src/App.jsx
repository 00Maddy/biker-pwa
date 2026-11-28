import React, { useState, useEffect, useRef } from 'react';
import MapComponent from './components/MapComponent';
import CruizrHeaderHUD from './components/CruizrHeaderHUD';
import CruizrMapControls from './components/CruizrMapControls';
import CruizrBottomNav from './components/CruizrBottomNav';
import CruizrQuickIntercomModal from './components/CruizrQuickIntercomModal';
import CruizrGarageModal from './components/CruizrGarageModal';
import CruizrProfileModal from './components/CruizrProfileModal';
import CruizrConvoyModal from './components/CruizrConvoyModal';
import CruizrAuthModal from './components/CruizrAuthModal';
import NavigationHUD from './components/NavigationHUD';
import DestinationModal from './components/DestinationModal';
import CrashModal from './components/CrashModal';
import RoutePlannerModal from './components/RoutePlannerModal';
import TripStatsModal from './components/TripStatsModal';

import { CrashDetector } from './utils/crashDetection';
import { PeerSyncService } from './services/peerSync';
import { cloudSync } from './services/cloudSync';
import { firebaseAuth } from './services/firebaseAuth';
import { navigationService } from './services/navigationService';
import { soundPlayer } from './utils/audioAlert';
import { wakeLockManager } from './utils/wakeLock';
import { speedMpsToKmh, calculateDistanceMeters, formatDistance } from './utils/geo';
import { tripLogger } from './utils/tripLogger';
import { getBatteryStatus } from './utils/battery';
import { fetchCurrentWeather } from './utils/weather';
import { HelmetVoiceCommander } from './utils/speechCommands';
import { HeadsetButtonManager } from './utils/mediaButtons';
import { Compass, ArrowLeft, Navigation, X } from 'lucide-react';

export default function App() {
  const queryParams = new URLSearchParams(window.location.search);
  const initialRoomFromUrl = queryParams.get('room') || null;
  const initialRoleFromUrl = queryParams.get('role') || null;

  // Active Bottom Tab: 'home', 'clubs', 'garage', 'profile'
  const [activeTab, setActiveTab] = useState('home');

  // Rider Profile (Auto-loaded from localStorage for zero friction, without mock data)
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('cruizr_rider_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      name: '',
      roomCode: initialRoomFromUrl || `CRZ-${Math.floor(100 + Math.random() * 900)}`,
      role: initialRoleFromUrl || 'LEAD',
      bikeCategory: 'Sports',
      experienceLevel: 'Beginner',
      gender: 'Male',
      emergencyContact: '',
      privacy: 'private',
      color: '#FF5722'
    };
  });

  // Telemetry & GPS States (Real sensors, no mock telemetry)
  const [riders, setRiders] = useState(new Map());
  const [myLocation, setMyLocation] = useState(null);
  const [mySpeed, setMySpeed] = useState(0);
  const [myBattery, setMyBattery] = useState(null);
  const [followMode, setFollowMode] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [weather, setWeather] = useState(null);

  // Turn-by-Turn Navigation States
  const [destination, setDestination] = useState(null);
  const [pendingDestination, setPendingDestination] = useState(null);
  const [navigationRoute, setNavigationRoute] = useState(null);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [isRerouting, setIsRerouting] = useState(false);

  // Intercom & Voice States (100% Free - Unlimited Mesh)
  const [isQuickIntercomOpen, setIsQuickIntercomOpen] = useState(false);
  const [intercomCode, setIntercomCode] = useState(userProfile?.roomCode || 'CRZ-88');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [speakingRiders, setSpeakingRiders] = useState(new Map());

  // Modals & Sheets
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);
  const [isTripStatsOpen, setIsTripStatsOpen] = useState(false);
  const [gpxRoute, setGpxRoute] = useState(null);

  // Crash Detection
  const [isCrashModalOpen, setIsCrashModalOpen] = useState(false);
  const [crashData, setCrashData] = useState(null);

  const peerSyncRef = useRef(null);
  const crashDetectorRef = useRef(null);
  const lastSeparationSoundRef = useRef(0);
  const voiceCommanderRef = useRef(null);
  const headsetButtonsRef = useRef(null);

  // Persist user profile changes
  useEffect(() => {
    if (userProfile) {
      localStorage.setItem('cruizr_rider_profile', JSON.stringify(userProfile));
    }
  }, [userProfile]);

  // Setup Automated Crash Detection
  useEffect(() => {
    crashDetectorRef.current = new CrashDetector((data) => {
      setCrashData(data);
      setIsCrashModalOpen(true);
    });
    crashDetectorRef.current.requestPermissionAndStart();
    return () => crashDetectorRef.current?.stop();
  }, []);

  const handleCancelCrash = () => {
    setIsCrashModalOpen(false);
    soundPlayer.speak('Crash alert cancelled.');
  };

  const handleBroadcastCrashSOS = () => {
    setIsCrashModalOpen(false);
    soundPlayer.playSOS();
    peerSyncRef.current?.broadcastSignal('SOS', 'CRITICAL CRASH DETECTED: Impact registered, immediate assistance needed!');
    cloudSync.sendSignal('SOS', 'CRITICAL CRASH DETECTED!', userProfile?.name);
  };

  // Turn Navigation Service updates
  useEffect(() => {
    navigationService.onRouteUpdate = (route) => setNavigationRoute(route);
    navigationService.onTurnInstruction = (turn) => setCurrentTurn(turn);
    navigationService.onRerouting = () => {
      setIsRerouting(true);
      setTimeout(() => setIsRerouting(false), 3500);
    };
  }, []);

  // Update battery level
  useEffect(() => {
    const updateBat = async () => {
      const b = await getBatteryStatus();
      if (b.level != null) setMyBattery(b.level);
    };
    updateBat();
    const interval = setInterval(updateBat, 30000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Convoy Service & GPS
  useEffect(() => {
    soundPlayer.init();
    const syncService = new PeerSyncService();
    peerSyncRef.current = syncService;

    syncService.init(userProfile.roomCode, userProfile, {
      onRiderUpdate: (updatedRiders) => {
        setRiders(new Map(updatedRiders));
        checkSeparation(updatedRiders);
      },
      onSignalReceived: (signal) => {
        if (signal.type === 'SOS') soundPlayer.playSOS();
        else if (signal.type === 'FUEL') soundPlayer.playFuel();
        else if (signal.type === 'REGROUP') soundPlayer.playRegroup();
        else if (signal.type === 'BREAK') soundPlayer.playBreak();
      },
      onSpeakingChange: (speakingMap) => {
        setSpeakingRiders(new Map(speakingMap));
      },
      onRouteUpdate: (remoteRoute) => {
        setGpxRoute(remoteRoute);
      },
      onVoiceStatusChange: (status) => {
        if (status === 'ACTIVE') setIsVoiceActive(true);
      }
    });

    wakeLockManager.request().then((ok) => setWakeLockActive(ok));

    // Cloud Room Sync
    cloudSync.connectRoom(userProfile.roomCode, syncService.myPeerId, {
      onRidersUpdate: (cloudRiders) => {
        setRiders((prev) => {
          const next = new Map(prev);
          cloudRiders.forEach((r, id) => {
            if (id !== syncService.myPeerId) {
              next.set(id, { ...r, id, isSelf: false });
              syncService.connectDirect(id);
            }
          });
          return next;
        });
      },
      onSignalUpdate: (sig) => {
        if (sig.type === 'SOS') soundPlayer.playSOS();
      }
    });

    // Start GPS Watcher
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speed = speedMpsToKmh(pos.coords.speed);
          setMyLocation({ lat, lng });
          setMySpeed(speed);
          tripLogger.recordPosition(lat, lng, speed, pos.coords.altitude);

          syncService.broadcastLocation({
            lat,
            lng,
            speed,
            heading: pos.coords.heading || 0,
            battery: myBattery
          });

          fetchCurrentWeather(lat, lng).then((w) => {
            if (w) setWeather(w);
          });
        },
        (err) => console.warn('GPS init err:', err),
        { enableHighAccuracy: true, timeout: 8000 }
      );

      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speed = speedMpsToKmh(pos.coords.speed);
          setMyLocation({ lat, lng });
          setMySpeed(speed);
          tripLogger.recordPosition(lat, lng, speed, pos.coords.altitude);

          syncService.broadcastLocation({
            lat,
            lng,
            speed,
            heading: pos.coords.heading || 0,
            battery: myBattery
          });

          navigationService.updatePosition(lat, lng, speed);
        },
        (err) => console.warn('GPS continuous watch notice:', err),
        { enableHighAccuracy: true, maximumAge: 1500, timeout: 10000 }
      );

      return () => {
        navigator.geolocation.clearWatch(watchId);
        syncService.destroy();
        wakeLockManager.release();
      };
    }
  }, [userProfile.roomCode]);

  // Separation alert
  const checkSeparation = (allRiders) => {
    if (!myLocation?.lat) return;
    let maxDist = 0;
    let separatedRider = null;

    allRiders.forEach((r) => {
      if (!r.isSelf && r.lat && r.lng) {
        const dist = calculateDistanceMeters(myLocation.lat, myLocation.lng, r.lat, r.lng);
        if (dist > maxDist) {
          maxDist = dist;
          separatedRider = { name: r.name, distance: dist };
        }
      }
    });

    if (separatedRider && separatedRider.distance > 1000) {
      const now = Date.now();
      if (now - lastSeparationSoundRef.current > 45000) {
        soundPlayer.playSeparation();
        soundPlayer.speak(`Convoy Alert: ${separatedRider.name} is ${formatDistance(separatedRider.distance)} behind.`);
        lastSeparationSoundRef.current = now;
      }
    }
  };

  // Start Navigation to Destination
  const handleStartNavigation = async (destLat, destLng, title = 'Selected Destination') => {
    if (!myLocation?.lat || !myLocation?.lng) {
      alert('Waiting for GPS position...');
      return;
    }
    const destObj = { lat: destLat, lng: destLng, name: title };
    setDestination(destObj);
    setPendingDestination(null);

    try {
      const route = await navigationService.calculateRoute(myLocation.lat, myLocation.lng, destLat, destLng);
      soundPlayer.speak(`Starting route to ${title}. Distance ${route.distanceKm} kilometers.`);
    } catch (e) {
      console.warn('Nav route calculation err:', e);
    }
  };

  const handleStopNavigation = () => {
    navigationService.stopNavigation();
    setNavigationRoute(null);
    setCurrentTurn(null);
    setDestination(null);
    setPendingDestination(null);
    soundPlayer.speak('Navigation stopped');
  };

  // Intercom start/stop
  const handleConnectIntercom = async (code) => {
    setIntercomCode(code);
    if (!peerSyncRef.current?.voiceIntercom) return;
    const ok = await peerSyncRef.current.voiceIntercom.startIntercom();
    if (ok) {
      setIsVoiceActive(true);
      setIsMicMuted(false);
      soundPlayer.speak('Voice mesh connected.');
    }
  };

  const handleDisconnectIntercom = () => {
    peerSyncRef.current?.voiceIntercom?.stopIntercom();
    setIsVoiceActive(false);
    soundPlayer.speak('Voice mesh disconnected.');
  };

  const handleToggleMicMute = () => {
    if (!peerSyncRef.current?.voiceIntercom) return;
    const muted = peerSyncRef.current.voiceIntercom.toggleMute();
    setIsMicMuted(muted);
  };

  return (
    <div className="relative h-screen w-screen bg-[#F8FAFC] flex flex-col overflow-hidden font-sans select-none text-slate-900">
      {/* 1. Cruizr Top Header Telemetry & 'Where to?' Search Pill */}
      <CruizrHeaderHUD
        weather={weather}
        myBattery={myBattery}
        mySpeed={mySpeed}
        destination={destination}
        onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
        onClearDestination={handleStopNavigation}
        onOpenWeatherModal={() => setIsTripStatsOpen(true)}
      />

      {/* 2. Main Map Viewport */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Navigation Turn Banner */}
        <NavigationHUD
          activeRoute={navigationRoute}
          currentTurn={currentTurn}
          isRerouting={isRerouting}
          onStopNavigation={handleStopNavigation}
          onOpenGoogleMaps={() => {
            if (destination) {
              window.open(`https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`, '_blank');
            }
          }}
        />

        <MapComponent
          myLocation={myLocation}
          riders={riders}
          speakingRiders={speakingRiders}
          gpxRoute={gpxRoute}
          navigationRoute={navigationRoute}
          destination={destination || pendingDestination}
          followMode={followMode}
          setFollowMode={setFollowMode}
          onOpenRoster={() => setActiveTab('clubs')}
          onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
          onMapClick={(lat, lng) => {
            // Stage pending destination for Cruizr bottom sheet
            setPendingDestination({ lat, lng, name: 'Pinned Waypoint' });
          }}
        />

        {/* 3. Cruizr Right Circular Action Stack & Bottom-Right Mic Button */}
        <CruizrMapControls
          onOpenIntercom={() => setIsQuickIntercomOpen(true)}
          onRecenter={() => {
            setFollowMode(true);
          }}
          onToggleTraffic={() => {}}
          showTraffic={true}
          onOpenWeather={() => setIsTripStatsOpen(true)}
          onOpenMediaControls={() => setIsQuickIntercomOpen(true)}
          isIntercomConnected={isVoiceActive}
          isMicActive={isVoiceActive && !isMicMuted}
        />

        {/* 4. Cruizr Destination Bottom Sheet matching screenshot 13.15.54 (1) */}
        {pendingDestination && (
          <div className="absolute bottom-16 sm:bottom-18 left-0 right-0 z-[550] px-3 pb-3 flex flex-col items-center animate-in slide-in-from-bottom duration-200">
            <div className="w-full max-w-sm bg-white rounded-3xl p-4 shadow-2xl border border-slate-100 flex flex-col items-center space-y-2.5">
              <div className="w-10 h-1 bg-slate-200 rounded-full mb-1" />

              <p className="text-xs font-bold text-slate-800">
                Destination Selected: {pendingDestination.name}
              </p>

              {/* Cruizr Coral Button: Set Destination */}
              <button
                onClick={() => handleStartNavigation(pendingDestination.lat, pendingDestination.lng, pendingDestination.name)}
                className="w-full py-3.5 rounded-2xl bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-bold shadow-md shadow-[#FF5722]/30 flex items-center justify-center gap-2 transition active:scale-98"
              >
                <Compass className="w-4 h-4" />
                <span>Set Destination</span>
              </button>

              {/* Cruizr Gray Button: Cancel & Go Back */}
              <button
                onClick={() => setPendingDestination(null)}
                className="w-full py-3 rounded-2xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-98"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancel & Go Back</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Cruizr Bottom Navigation Bar (4 Tabs: Home, Clubs, Garage, Profile) */}
      <CruizrBottomNav
        activeTab={activeTab}
        onSelectTab={(tabId) => setActiveTab(tabId)}
        unreadCount={0}
      />

      {/* 6. Cruizr Quick Intercom Modal matching screenshot 13.15.54 */}
      <CruizrQuickIntercomModal
        isOpen={isQuickIntercomOpen}
        onClose={() => setIsQuickIntercomOpen(false)}
        intercomCode={intercomCode}
        setIntercomCode={setIntercomCode}
        isIntercomConnected={isVoiceActive}
        onConnectIntercom={handleConnectIntercom}
        onDisconnectIntercom={handleDisconnectIntercom}
        isMicMuted={isMicMuted}
        onToggleMicMute={handleToggleMicMute}
        activePeersCount={riders.size}
      />

      {/* 7. Cruizr 'My Garage' Modal matching screenshot 13.15.59 & 13.16.00 */}
      <CruizrGarageModal
        isOpen={activeTab === 'garage'}
        onClose={() => setActiveTab('home')}
        onSelectActiveBike={(bike) => {
          setUserProfile((prev) => ({
            ...prev,
            bikeModel: `${bike.brand} ${bike.model}`,
            bikeCategory: prev.bikeCategory || 'Sports'
          }));
        }}
      />

      {/* 8. Cruizr Profile & Emergency SOS Modal matching screenshot 13.15.57 & 13.15.56 */}
      <CruizrProfileModal
        isOpen={activeTab === 'profile'}
        onClose={() => setActiveTab('home')}
        userProfile={userProfile}
        onSaveProfile={(updated) => setUserProfile(updated)}
        onSignOut={() => {
          localStorage.removeItem('cruizr_rider_profile');
          setIsAuthOpen(true);
        }}
      />

      {/* 9. Cruizr Convoy & Clubs Modal matching screenshot 13.15.55 */}
      <CruizrConvoyModal
        isOpen={activeTab === 'clubs'}
        onClose={() => setActiveTab('home')}
        roomCode={userProfile.roomCode}
        setRoomCode={(newCode) => {
          setUserProfile((prev) => ({ ...prev, roomCode: newCode }));
        }}
        riders={riders}
        userProfile={userProfile}
        onJoinRoom={(newCode) => {
          setUserProfile((prev) => ({ ...prev, roomCode: newCode }));
        }}
        onOpenGpxPlanner={() => setIsRoutePlannerOpen(true)}
      />

      {/* 10. Cruizr Auth / Sign In Modal matching screenshot 13.16.06 */}
      <CruizrAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(authUser) => {
          setUserProfile((prev) => ({
            ...prev,
            name: authUser.displayName || prev.name,
            email: authUser.email || prev.email
          }));
        }}
      />

      {/* 11. Destination Picker Modal */}
      <DestinationModal
        isOpen={isDestinationModalOpen}
        onClose={() => setIsDestinationModalOpen(false)}
        myLocation={myLocation}
        onStartNavigation={(lat, lng, name) => {
          setIsDestinationModalOpen(false);
          handleStartNavigation(lat, lng, name);
        }}
      />

      {/* 12. GPX Route Planner */}
      <RoutePlannerModal
        isOpen={isRoutePlannerOpen}
        onClose={() => setIsRoutePlannerOpen(false)}
        onApplyRoute={(route) => {
          setGpxRoute(route);
          setIsRoutePlannerOpen(false);
          peerSyncRef.current?.broadcastRoute(route);
        }}
      />

      {/* 13. Automated Crash Detection Modal */}
      <CrashModal
        isOpen={isCrashModalOpen}
        crashData={crashData}
        onCancel={handleCancelCrash}
        onBroadcastSOS={handleBroadcastCrashSOS}
      />

      {/* 14. Trip Telemetry & Weather Modal */}
      <TripStatsModal
        isOpen={isTripStatsOpen}
        onClose={() => setIsTripStatsOpen(false)}
        stats={tripLogger.getStats()}
        weather={weather}
        onExportGPX={() => tripLogger.exportGPX(`Ride_${userProfile?.name}`)}
        onLoadGPXRoute={(route) => setGpxRoute(route)}
        onOpenRoutePlanner={() => setIsRoutePlannerOpen(true)}
        onResetStats={() => tripLogger.reset()}
        myLocation={myLocation}
      />
    </div>
  );
}
