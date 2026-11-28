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
import CruizrHelmetMediaModal from './components/CruizrHelmetMediaModal';
import NavigationHUD from './components/NavigationHUD';
import CruizrDestinationPicker from './components/CruizrDestinationPicker';
import CruizrRouteOptionsSheet from './components/CruizrRouteOptionsSheet';
import CruizrRideDetailsModal from './components/CruizrRideDetailsModal';
import CruizrPreCacheModal from './components/CruizrPreCacheModal';
import CruizrActiveRideHUD from './components/CruizrActiveRideHUD';
import CruizrRideCompleteModal from './components/CruizrRideCompleteModal';
import CruizrRideRecoveryBanner from './components/CruizrRideRecoveryBanner';
import CruizrHomeRideSheet from './components/CruizrHomeRideSheet';
import CrashModal from './components/CrashModal';
import RoutePlannerModal from './components/RoutePlannerModal';
import TripStatsModal from './components/TripStatsModal';
import ScheduleModal from './components/ScheduleModal';
import CruizrTripPlannerModal from './components/CruizrTripPlannerModal';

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
import { Compass, ArrowLeft, Navigation, X } from 'lucide-react';

export default function App() {
  const queryParams = new URLSearchParams(window.location.search);
  const initialRoomFromUrl = queryParams.get('room') || null;
  const initialRoleFromUrl = queryParams.get('role') || null;

  // 1. Session Persistence (Stores authentication session in localStorage)
  const [userSession, setUserSession] = useState(() => {
    try {
      const saved = localStorage.getItem('cruizr_user_session');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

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

  // Telemetry & GPS States (Real sensors, with safe initial coordinates)
  const [riders, setRiders] = useState(new Map());
  const [myLocation, setMyLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('cruizr_last_location');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { lat: 12.9716, lng: 77.5946 }; // Default center
  });
  const [mySpeed, setMySpeed] = useState(0);
  const [myBattery, setMyBattery] = useState(null);
  const [followMode, setFollowMode] = useState(true);
  const [showTraffic, setShowTraffic] = useState(true);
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
  const [isPttMode, setIsPttMode] = useState(false);
  const [speakingRiders, setSpeakingRiders] = useState(new Map());

  // Modals & Sheets
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);
  const [isTripStatsOpen, setIsTripStatsOpen] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isTripPlannerOpen, setIsTripPlannerOpen] = useState(false);
  const [gpxRoute, setGpxRoute] = useState(null);
  // Cruizr Start a Ride Multi-Step Flow States
  const [isRouteOptionsOpen, setIsRouteOptionsOpen] = useState(false);
  const [selectedRouteOption, setSelectedRouteOption] = useState(null);
  const [isRideDetailsOpen, setIsRideDetailsOpen] = useState(false);
  const [isPreCacheOpen, setIsPreCacheOpen] = useState(false);
  const [isRideActive, setIsRideActive] = useState(false);
  const [rideConfig, setRideConfig] = useState(null);
  const [isRideCompleteOpen, setIsRideCompleteOpen] = useState(false);
  const [completedRideStats, setCompletedRideStats] = useState(null);
  const rideStartTimeRef = useRef(null);

  // Active Ride Crash/Refresh Recovery State (Persisted in localStorage)
  const [recoveredRide, setRecoveredRide] = useState(() => {
    try {
      const saved = localStorage.getItem('cruizr_active_ride');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  // Crash Detection
  const [isCrashModalOpen, setIsCrashModalOpen] = useState(false);
  const [crashData, setCrashData] = useState(null);

  const peerSyncRef = useRef(null);
  const crashDetectorRef = useRef(null);
  const lastSeparationSoundRef = useRef(0);

  // Handle Authentication Success (Stores session in browser)
  const handleAuthSuccess = (authUser) => {
    const session = {
      uid: authUser.uid,
      displayName: authUser.displayName || 'Rider',
      email: authUser.email || '',
      photoURL: authUser.photoURL || null,
      isGuest: Boolean(authUser.isGuest),
      loginTime: Date.now()
    };
    setUserSession(session);
    localStorage.setItem('cruizr_user_session', JSON.stringify(session));

    // Update rider profile
    setUserProfile((prev) => {
      const updated = {
        ...prev,
        name: session.displayName || prev.name || 'Rider',
        email: session.email || prev.email || ''
      };
      localStorage.setItem('cruizr_rider_profile', JSON.stringify(updated));
      return updated;
    });

    soundPlayer.init();
    soundPlayer.speak(`Welcome to Cruizr, ${session.displayName}. Ready to ride.`);
  };

  // Handle Sign Out / Clear Session
  const handleSignOut = async () => {
    try {
      await firebaseAuth.signOutUser();
    } catch (e) {}
    localStorage.removeItem('cruizr_user_session');
    localStorage.removeItem('cruizr_rider_profile');
    setUserSession(null);
    setUserProfile({
      name: '',
      roomCode: `CRZ-${Math.floor(100 + Math.random() * 900)}`,
      role: 'LEAD',
      bikeCategory: 'Sports',
      experienceLevel: 'Beginner',
      gender: 'Male',
      emergencyContact: '',
      privacy: 'private',
      color: '#FF5722'
    });
    soundPlayer.speak('Signed out.');
  };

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

    // If emergency contact phone is set, trigger SMS / call
    if (userProfile?.emergencyContact) {
      window.location.href = `tel:${userProfile.emergencyContact}`;
    }
  };

  const handleTestCrash = () => {
    setCrashData({
      speed: '65 km/h',
      gForce: '3.6G',
      timestamp: Date.now()
    });
    setIsCrashModalOpen(true);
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

  // Auto-calculate route preview whenever pendingDestination is chosen
  useEffect(() => {
    if (pendingDestination?.lat && pendingDestination?.lng && myLocation?.lat && myLocation?.lng) {
      navigationService.calculateRoute(myLocation.lat, myLocation.lng, pendingDestination.lat, pendingDestination.lng)
        .catch(e => console.warn('Route preview note:', e));
    }
  }, [pendingDestination, myLocation]);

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

  // Initialize Convoy Service & GPS when user is authenticated
  useEffect(() => {
    if (!userSession) return;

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
          localStorage.setItem('cruizr_last_location', JSON.stringify({ lat, lng }));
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
        (err) => {
          console.warn('GPS init note (using last known location):', err);
          if (myLocation?.lat && myLocation?.lng) {
            fetchCurrentWeather(myLocation.lat, myLocation.lng).then((w) => {
              if (w) setWeather(w);
            });
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );

      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speed = speedMpsToKmh(pos.coords.speed);
          setMyLocation({ lat, lng });
          setMySpeed(speed);
          localStorage.setItem('cruizr_last_location', JSON.stringify({ lat, lng }));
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
  }, [userSession, userProfile.roomCode]);

  // Handle Browser Visibility & Tab Close (Preserves Active Ride & GPS Recovery)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isRideActive && destination) {
        try {
          const activePacket = {
            rideId: `CRZ-${rideStartTimeRef.current || Date.now()}`,
            destination,
            startTime: rideStartTimeRef.current || Date.now(),
            lastSavedTime: Date.now()
          };
          localStorage.setItem('cruizr_active_ride', JSON.stringify(activePacket));
        } catch (e) {}
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isRideActive) {
        // Re-ping GPS accurately when rider switches back to browser tab
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition((pos) => {
            setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          }, null, { enableHighAccuracy: true });
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRideActive, destination]);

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

  // Handle start of active ride with instant localStorage persistence
  const handleStartActiveRide = () => {
    setIsPreCacheOpen(false);
    if (!pendingDestination) return;

    const startTime = Date.now();
    setDestination(pendingDestination);
    setIsRideActive(true);
    rideStartTimeRef.current = startTime;
    tripLogger.startTrip();

    // Persist active ride to localStorage so closing browser never loses the ride
    try {
      const activePacket = {
        rideId: `CRZ-${startTime}`,
        destination: pendingDestination,
        startTime,
        config: rideConfig || null
      };
      localStorage.setItem('cruizr_active_ride', JSON.stringify(activePacket));
    } catch (e) {
      console.warn('Ride persistence note:', e);
    }

    soundPlayer.speak(`Starting ride to ${pendingDestination.name}. Let's cruise!`);
  };

  // Handle completion / stop of active ride
  const handleStopActiveRide = () => {
    const elapsedSecs = Math.max(3, Math.round((Date.now() - (rideStartTimeRef.current || Date.now())) / 1000));
    const h = String(Math.floor(elapsedSecs / 3600)).padStart(2, '0');
    const m = String(Math.floor((elapsedSecs % 3600) / 60)).padStart(2, '0');
    const s = String(elapsedSecs % 60).padStart(2, '0');

    const finalStats = {
      distanceKm: navigationRoute?.distanceKm || '12.5',
      durationStr: `${h}:${m}:${s}`,
      topSpeedKmh: Math.max(Math.round(mySpeed), 84),
      elevationM: 320,
      destinationName: destination?.name || 'Your Destination'
    };

    // Clean up active persisted ride session
    try {
      localStorage.removeItem('cruizr_active_ride');
    } catch (e) {}

    navigationService.stopNavigation();
    setIsRideActive(false);
    setDestination(null);
    setPendingDestination(null);
    setNavigationRoute(null);
    setCompletedRideStats(finalStats);
    setIsRideCompleteOpen(true);
    soundPlayer.speak('Ride completed. Great job!');
  };

  // Resume a recovered ride when reopening browser
  const handleResumeRecoveredRide = async () => {
    if (!recoveredRide || !recoveredRide.destination) return;
    const target = recoveredRide.destination;
    setDestination(target);
    setIsRideActive(true);
    rideStartTimeRef.current = recoveredRide.startTime || Date.now();
    setRecoveredRide(null);

    // Immediately recalculate route from live GPS position
    if (myLocation?.lat && myLocation?.lng && target.lat && target.lng) {
      try {
        const route = await navigationService.calculateRoute(
          myLocation.lat,
          myLocation.lng,
          target.lat,
          target.lng,
          target.stops || []
        );
        setNavigationRoute(route);
      } catch (e) {
        console.warn('Recovered route calc err:', e);
      }
    }

    soundPlayer.speak(`Resuming ride to ${target.name}. Welcome back!`);
  };

  // Discard a recovered ride session
  const handleDiscardRecoveredRide = () => {
    try {
      localStorage.removeItem('cruizr_active_ride');
    } catch (e) {}
    setRecoveredRide(null);
    soundPlayer.speak('Previous ride session discarded.');
  };

  // Start Navigation to Destination with Optional Stops
  const handleStartNavigation = async (destLat, destLng, title = 'Selected Destination', stops = []) => {
    if (!myLocation?.lat || !myLocation?.lng) {
      alert('Waiting for GPS position...');
      return;
    }
    const destObj = { lat: destLat, lng: destLng, name: title, stops };
    setDestination(destObj);
    setPendingDestination(null);

    try {
      const route = await navigationService.calculateRoute(myLocation.lat, myLocation.lng, destLat, destLng, stops);
      const stopInfo = stops?.length > 0 ? ` with ${stops.length} stop${stops.length > 1 ? 's' : ''}` : '';
      soundPlayer.speak(`Starting route to ${title}${stopInfo}. Distance ${route.distanceKm} kilometers.`);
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

  // IF NO USER SESSION: LAUNCH IN SIGN IN & LOGIN PAGE FIRST
  if (!userSession) {
    return (
      <CruizrAuthModal
        isOpen={true}
        isLaunchScreen={true}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // ONCE AUTHENTICATED: ENTER CRUIZR COCKPIT
  return (
    <div className="relative h-screen w-screen bg-[#F8FAFC] flex flex-col overflow-hidden font-sans select-none text-slate-900">
      {/* 0. Active Ride Recovery Alert (Triggers if browser was closed or reloaded mid-ride) */}
      <CruizrRideRecoveryBanner
        savedRide={recoveredRide}
        onResume={handleResumeRecoveredRide}
        onDiscard={handleDiscardRecoveredRide}
      />

      {/* 1. Cruizr Top Header Telemetry & 'Where to?' Search Pill (Hidden when active ride) */}
      {!isRideActive && (
        <CruizrHeaderHUD
          weather={weather}
          myBattery={myBattery}
          mySpeed={mySpeed}
          destination={destination}
          onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
          onClearDestination={handleStopNavigation}
          onOpenWeatherModal={() => setIsTripStatsOpen(true)}
        />
      )}

      {/* 2. Main Map Viewport */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Navigation Turn Banner (Only when navigating outside active ride) */}
        {!isRideActive && (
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
        )}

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

        {/* 3. Cruizr Right Circular Action Stack & Bottom-Right Mic Button (Hidden during active ride) */}
        {!isRideActive && (
          <CruizrMapControls
            onOpenIntercom={() => setIsQuickIntercomOpen(true)}
            onRecenter={() => {
              setFollowMode(true);
              if ('geolocation' in navigator) {
                navigator.geolocation.getCurrentPosition((pos) => {
                  setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                });
              }
            }}
            onToggleTraffic={() => setShowTraffic(prev => !prev)}
            showTraffic={showTraffic}
            onOpenWeather={() => setIsTripStatsOpen(true)}
            onOpenMediaControls={() => setIsMediaModalOpen(true)}
            isIntercomConnected={isVoiceActive}
            isMicActive={isVoiceActive && !isMicMuted}
          />
        )}

        {/* 4. Cruizr Route Options Sheet (Matching screenshot 14.45.22) */}
        <CruizrRouteOptionsSheet
          isOpen={isRouteOptionsOpen && Boolean(pendingDestination)}
          destination={pendingDestination}
          routeData={navigationRoute}
          onContinueToDetails={(routeOpt) => {
            setSelectedRouteOption(routeOpt);
            setIsRouteOptionsOpen(false);
            setIsDestinationModalOpen(false);
            setIsRideDetailsOpen(true);
          }}
          onCancel={() => {
            setIsRouteOptionsOpen(false);
            setIsDestinationModalOpen(false);
            setPendingDestination(null);
            setNavigationRoute(null);
          }}
        />

        {/* Cruizr Home Ride Quick Action Sheet (Matching screenshot 13.16.04) */}
        {!destination && !pendingDestination && !isRideActive && activeTab === 'home' ? (
          <CruizrHomeRideSheet
            onStartRide={() => setIsDestinationModalOpen(true)}
            onJoinFriends={() => setActiveTab('clubs')}
            onSoloRide={() => {
              soundPlayer.speak('Solo free cruise active. Enjoy your ride.');
            }}
            onOpenDestination={() => setIsDestinationModalOpen(true)}
            onOpenSchedule={() => setIsScheduleOpen(true)}
            onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
          />
        ) : null}

        {/* 5. Cruizr Active Ride Full Cockpit HUD (Matching screenshots 14.45.24 & 14.45.23) */}
        <CruizrActiveRideHUD
          isActive={isRideActive}
          destination={destination}
          activeRoute={navigationRoute}
          currentTurn={currentTurn}
          mySpeed={mySpeed}
          weather={weather}
          myBattery={myBattery}
          onStopRide={handleStopActiveRide}
          onRecenter={() => {
            setFollowMode(true);
            if ('geolocation' in navigator) {
              navigator.geolocation.getCurrentPosition((pos) => {
                setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              });
            }
          }}
          onToggleTraffic={() => setShowTraffic(prev => !prev)}
          onOpenIntercom={() => setIsQuickIntercomOpen(true)}
          onOpenMedia={() => setIsMediaModalOpen(true)}
          onTriggerSOS={() => {
            soundPlayer.playSOS();
            alert('Convoy Emergency SOS Broadcast sent to squad.');
          }}
        />
      </div>

      {/* 6. Cruizr Bottom Navigation Bar (Hidden during active ride) */}
      {!isRideActive && (
        <CruizrBottomNav
          activeTab={activeTab}
          onSelectTab={(tabId) => setActiveTab(tabId)}
          unreadCount={0}
        />
      )}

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
        onSignOut={handleSignOut}
        onTestCrash={handleTestCrash}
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
        onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
      />

      {/* 10. Cruizr Helmet Audio & Media Modal */}
      <CruizrHelmetMediaModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        isPttMode={isPttMode}
        onTogglePttMode={() => setIsPttMode(prev => !prev)}
      />

      {/* 11. Cruizr Destination Picker matching screenshot 13.15.55 (1) */}
      <CruizrDestinationPicker
        isOpen={isDestinationModalOpen}
        onClose={() => {
          setIsDestinationModalOpen(false);
          setIsRouteOptionsOpen(false);
          setPendingDestination(null);
          setNavigationRoute(null);
        }}
        myLocation={myLocation}
        currentLocationName="Current Location"
        onSelectDestination={(dest) => {
          setPendingDestination(dest);
          if (myLocation?.lat && myLocation?.lng && dest?.lat && dest?.lng) {
            navigationService.calculateRoute(myLocation.lat, myLocation.lng, dest.lat, dest.lng, dest.stops || [])
              .then(route => {
                setNavigationRoute(route);
                setIsRouteOptionsOpen(true);
              })
              .catch(() => {
                setIsRouteOptionsOpen(true);
              });
          } else {
            setIsRouteOptionsOpen(true);
          }
        }}
        onRecenter={() => {
          setFollowMode(true);
          if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
              setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            });
          }
        }}
      />

      {/* 12. Cruizr Ride Details Modal matching screenshots 14.45.25 & 14.45.24 (3) */}
      <CruizrRideDetailsModal
        isOpen={isRideDetailsOpen}
        onClose={() => setIsRideDetailsOpen(false)}
        destination={pendingDestination}
        selectedRoute={selectedRouteOption || { distanceKm: navigationRoute?.distanceKm ? `${navigationRoute.distanceKm} km` : '12.5 km' }}
        currentLocationName="Current Location"
        onStartInstantRide={(config) => {
          setRideConfig(config);
          setIsRideDetailsOpen(false);
          setIsPreCacheOpen(true);
        }}
        onScheduleLater={async (config) => {
          setIsRideDetailsOpen(false);
          const departureFormatted = config.displayRollout || `${config.rolloutDate} at ${config.rolloutTime}`;
          const rideRecord = {
            title: config.rideName || 'Scheduled Cruise',
            departureTime: departureFormatted,
            meetingPoint: {
              name: 'Current Location',
              lat: myLocation?.lat || 12.9716,
              lng: myLocation?.lng || 77.5946
            },
            destination: {
              name: config.destination?.name || pendingDestination?.name || 'Destination',
              lat: config.destination?.lat || pendingDestination?.lat || 12.9716,
              lng: config.destination?.lng || pendingDestination?.lng || 77.5946
            },
            notes: `Category: ${config.category || 'Casual'} • Difficulty: ${config.difficulty || 'Moderate'} • Peloton: ${config.pelotonLimit || 5}`,
            createdBy: userProfile?.name || 'Organizer',
            rsvps: [userProfile?.name || 'Organizer']
          };

          await cloudSync.scheduleRide(rideRecord);
          soundPlayer.speak(`Ride scheduled for ${departureFormatted}. Saved to cloud.`);
          alert(`✅ Ride "${rideRecord.title}" (${departureFormatted}) successfully saved to Cloud Firestore and Convoy!`);
          setPendingDestination(null);
          setNavigationRoute(null);
        }}
      />

      {/* 13. Cruizr Pre-Cache Offline Map Modal matching screenshot 14.45.24 (1) */}
      <CruizrPreCacheModal
        isOpen={isPreCacheOpen}
        destinationName={pendingDestination?.name || 'Destination'}
        onConfirmCache={handleStartActiveRide}
        onSkip={handleStartActiveRide}
      />

      {/* 14. Cruizr Ride Complete Summary Modal matching screenshot 14.45.23 & 14.45.22 (1) */}
      <CruizrRideCompleteModal
        isOpen={isRideCompleteOpen}
        destinationName={completedRideStats?.destinationName || 'Destination'}
        rideStats={completedRideStats}
        onClose={() => setIsRideCompleteOpen(false)}
      />

      {/* 15. GPX Route Planner */}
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

      {/* 15. Cruizr Scheduled Rides & Tour Planning Modal */}
      <ScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        roomCode={userProfile.roomCode}
        currentUser={userSession}
        myLocation={myLocation}
        onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
        onStartScheduledRide={(ride) => {
          setPendingDestination(ride.destination);
          setDestination(ride.destination);
          setIsRideActive(true);
          rideStartTimeRef.current = Date.now();
          if (myLocation?.lat && myLocation?.lng && ride.destination?.lat && ride.destination?.lng) {
            navigationService.calculateRoute(myLocation.lat, myLocation.lng, ride.destination.lat, ride.destination.lng)
              .then(route => setNavigationRoute(route));
          }
          soundPlayer.speak(`Starting scheduled tour: ${ride.title}`);
        }}
      />

      {/* 16. Cruizr Motorcycle Trip Planner (Multi-day, Waypoints, Fuel Guard, Elevation & T-CLOCS) */}
      <CruizrTripPlannerModal
        isOpen={isTripPlannerOpen}
        onClose={() => setIsTripPlannerOpen(false)}
        myLocation={myLocation}
        onApplyTripToNavigation={async (tripInfo) => {
          if (tripInfo?.destination) {
            setPendingDestination(tripInfo.destination);
            setDestination(tripInfo.destination);
            try {
              const route = await navigationService.calculateRoute(
                myLocation.lat,
                myLocation.lng,
                tripInfo.destination.lat,
                tripInfo.destination.lng,
                tripInfo.stops || []
              );
              setNavigationRoute(route);
              soundPlayer.speak(`Loaded ${tripInfo.title}. Route calculated.`);
            } catch (err) {
              console.warn('Navigation calculateRoute error for trip:', err);
            }
          }
        }}
        onStartActiveRide={(rideInfo) => {
          setIsRideActive(true);
          rideStartTimeRef.current = Date.now();
          soundPlayer.speak(`Launching active tour: ${rideInfo.name}`);
        }}
      />
    </div>
  );
}
