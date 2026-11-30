import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import MapComponent from './components/MapComponent';
import BikerwalaHeaderHUD from './components/BikerwalaHeaderHUD';
import BikerwalaMapControls from './components/BikerwalaMapControls';
import BikerwalaMapDiscovery from './components/BikerwalaMapDiscovery';
import BikerwalaBottomNav from './components/BikerwalaBottomNav';
import BikerwalaQuickIntercomModal from './components/BikerwalaQuickIntercomModal';
import BikerwalaGarageModal from './components/BikerwalaGarageModal';
import BikerwalaProfileModal from './components/BikerwalaProfileModal';
import BikerwalaConvoyModal from './components/BikerwalaConvoyModal';
import BikerwalaAuthModal from './components/BikerwalaAuthModal';
import BikerwalaHelmetMediaModal from './components/BikerwalaHelmetMediaModal';
import NavigationHUD from './components/NavigationHUD';
import BikerwalaDestinationPicker from './components/BikerwalaDestinationPicker';
import BikerwalaRouteOptionsSheet from './components/BikerwalaRouteOptionsSheet';
import BikerwalaRideDetailsModal from './components/BikerwalaRideDetailsModal';
import BikerwalaPreCacheModal from './components/BikerwalaPreCacheModal';
import BikerwalaActiveRideHUD from './components/BikerwalaActiveRideHUD';
import BikerwalaRideCompleteModal from './components/BikerwalaRideCompleteModal';
import BikerwalaRideRecoveryBanner from './components/BikerwalaRideRecoveryBanner';
import BikerwalaHomeRideSheet from './components/BikerwalaHomeRideSheet';
import BikerwalaExplore from './components/BikerwalaExplore';
import BikerwalaProfile from './components/BikerwalaProfile';
import BikerwalaOnboarding from './components/BikerwalaOnboarding';
import BikerwalaRiderSetup from './components/BikerwalaRiderSetup';
import BikerwalaClubs from './components/BikerwalaClubs';
import BikerwalaNotifications from './components/BikerwalaNotifications';
import BikerwalaMyRides from './components/BikerwalaMyRides';
import CrashModal from './components/CrashModal';
import RoutePlannerModal from './components/RoutePlannerModal';
import TripStatsModal from './components/TripStatsModal';
import ScheduleModal from './components/ScheduleModal';
import BikerwalaTripPlannerModal from './components/BikerwalaTripPlannerModal';

import { CrashDetector } from './utils/crashDetection';
import { PeerSyncService } from './services/peerSync';
import { cloudSync } from './services/cloudSync';
import { firebaseAuth } from './services/firebaseAuth';
import { useAuth } from './contexts/AuthContext';
import { navigationService } from './services/navigationService';
import { soundPlayer } from './utils/audioAlert';
import { wakeLockManager } from './utils/wakeLock';
import { speedMpsToKmh, calculateDistanceMeters, formatDistance } from './utils/geo';
import { tripLogger } from './utils/tripLogger';
import { getCompletedRides, saveCompletedRide } from './services/rideHistory';
import { getBatteryStatus } from './utils/battery';
import { fetchCurrentWeather } from './utils/weather';
import { Compass, ArrowLeft, Navigation, X } from 'lucide-react';

export default function App() {
  const { userSession, isAuthLoading, signOut } = useAuth();
  const queryParams = new URLSearchParams(window.location.search);
  const initialRoomFromUrl = queryParams.get('room') || null;
  const initialRoleFromUrl = queryParams.get('role') || null;

  // Active bottom tab; Map leaves the map unobstructed by the home sheet.
  const [activeTab, setActiveTab] = useState('home');
  const [mapMode, setMapMode] = useState('2d');
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');
  const [Map3D, setMap3D] = useState(null);
  const mapViewRef = useRef(null);
  const mapRequestRef = useRef(0);
  const [onboardingComplete, setOnboardingComplete] = useState(() =>
    Boolean(localStorage.getItem('bikerwala_onboarding_complete') ||
      localStorage.getItem('bikerwala_user_session') ||
      localStorage.getItem('bikerwala_rider_profile'))
  );
  const [setupPending, setSetupPending] = useState(() => localStorage.getItem('bikerwala_setup_pending') === '1');
  const [isGarageOpen, setIsGarageOpen] = useState(false);
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
  const [profileEditorTab, setProfileEditorTab] = useState('profile');
  const [convoyInitialTab, setConvoyInitialTab] = useState('convoy');
  const [isConvoyOpen, setIsConvoyOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMyRidesOpen, setIsMyRidesOpen] = useState(false);
  const [completedRides, setCompletedRides] = useState([]);
  const [historyOwner, setHistoryOwner] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [historyRevision, setHistoryRevision] = useState(0);
  const [scheduledRides, setScheduledRides] = useState([]);
  const [ridesLoading, setRidesLoading] = useState(false);
  const [ridesError, setRidesError] = useState('');
  const [ridesRevision, setRidesRevision] = useState(0);
  const [routePreviewError, setRoutePreviewError] = useState('');

  // Rider Profile (Auto-loaded from localStorage for zero friction, without mock data)
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('bikerwala_rider_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      name: '',
      roomCode: initialRoomFromUrl || `BW-${Math.floor(100 + Math.random() * 900)}`,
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
      const saved = localStorage.getItem('bikerwala_last_location');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { lat: 12.9716, lng: 77.5946 }; // Default center
  });
  const [mySpeed, setMySpeed] = useState(null);
  const [hasGpsFix, setHasGpsFix] = useState(false);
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
  const [intercomCode, setIntercomCode] = useState(userProfile?.roomCode || 'BW-88');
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
  // Bikerwala Start a Ride Multi-Step Flow States
  const [isRouteOptionsOpen, setIsRouteOptionsOpen] = useState(false);
  const [selectedRouteOption, setSelectedRouteOption] = useState(null);
  const [isRideDetailsOpen, setIsRideDetailsOpen] = useState(false);
  const [isPreCacheOpen, setIsPreCacheOpen] = useState(false);
  const [isRideActive, setIsRideActive] = useState(false);
  const [rideConfig, setRideConfig] = useState(null);
  const [isRideCompleteOpen, setIsRideCompleteOpen] = useState(false);
  const [completedRideStats, setCompletedRideStats] = useState(null);
  const rideStartTimeRef = useRef(null);
  const previewAbortRef = useRef(null);

  // Active Ride Crash/Refresh Recovery State (Persisted in localStorage)
  const [recoveredRide, setRecoveredRide] = useState(() => {
    try {
      const saved = localStorage.getItem('bikerwala_active_ride');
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
  const profileEditRevisionRef = useRef(0);
  const [mapFocus, setMapFocus] = useState(null);
  const mapRides = useMemo(() => {
    if (activeTab !== 'map' || isRideActive) return [];
    return scheduledRides.filter((ride) => {
      const { lat, lng } = ride.destination || {};
      return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
        typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180;
    });
  }, [activeTab, isRideActive, scheduledRides]);
  const openScheduledRide = useCallback(() => setIsScheduleOpen(true), []);
  const updateMapView = useCallback((view) => { mapViewRef.current = view; }, []);

  const changeMapMode = async (mode) => {
    if (mode === '2d') {
      mapRequestRef.current += 1;
      setMapLoading(false);
      setMapError('');
      setMapMode('2d');
      return;
    }
    if (mapMode === '3d' || mapLoading) return;
    if (!window.confirm('3D view loads map tiles from OpenStreetMap and elevation tiles from Mapterhorn. The approximate area you view is sent to these providers. Traffic is unavailable in 3D. Continue?')) return;
    const request = ++mapRequestRef.current;
    setMapLoading(true);
    setMapError('');
    try {
      const { default: component } = await import('./components/Map3D');
      if (request !== mapRequestRef.current) return;
      setMap3D(() => component);
      setMapMode('3d');
    } catch (error) {
      if (request !== mapRequestRef.current) return;
      console.error('Unable to load 3D map:', error);
      setMapError('Unable to load the 3D map. The 2D map is still available.');
    } finally {
      if (request === mapRequestRef.current) setMapLoading(false);
    }
  };

  const recenterMap = () => {
    setMapFocus(null);
    setFollowMode(true);
    if (!navigator.geolocation) {
      alert('Location is unavailable in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setHasGpsFix(true);
      },
      (error) => {
        console.warn('Unable to recenter map:', error);
        setHasGpsFix(false);
        alert('Unable to get your current location. Check location permissions and try again.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Handle authentication success and initialize the rider profile.
  const handleAuthSuccess = (authUser) => {
    const displayName = authUser.displayName || 'Rider';
    setUserProfile((prev) => {
      const updated = {
        ...prev,
        name: displayName || prev.name || 'Rider',
        email: authUser.email || prev.email || ''
      };
      localStorage.setItem('bikerwala_rider_profile', JSON.stringify(updated));
      return updated;
    });

    soundPlayer.init();
    soundPlayer.speak(`Welcome to Bikerwala, ${displayName}. Ready to ride.`);
  };

  const saveUserProfile = (updated) => {
    try {
      localStorage.setItem('bikerwala_rider_profile', JSON.stringify(updated));
    } catch (error) {
      console.error('Unable to save rider profile:', error);
      return false;
    }
    profileEditRevisionRef.current += 1;
    setUserProfile(updated);
    if (userSession && !userSession.isGuest) {
      void firebaseAuth.syncUserProfileToCloud({
        uid: userSession.uid,
        displayName: updated.name || userSession.displayName,
        email: updated.email || userSession.email,
        photoURL: userSession.photoURL
      }, updated);
    }
    return true;
  };

  // Handle Sign Out / Clear Session
  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out failed:', error);
      window.alert(error.message || 'Sign out failed. Please try again.');
      return;
    }
    localStorage.removeItem('bikerwala_rider_profile');
    setActiveTab('home');
    setIsProfileEditorOpen(false);
    setIsGarageOpen(false);
    setIsMyRidesOpen(false);
    setUserProfile({
      name: '',
      roomCode: `BW-${Math.floor(100 + Math.random() * 900)}`,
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

  useEffect(() => {
    if (userSession && !onboardingComplete) {
      localStorage.setItem('bikerwala_onboarding_complete', '1');
      setOnboardingComplete(true);
    }
  }, [userSession, onboardingComplete]);

  // Persist user profile changes
  useEffect(() => {
    if (userProfile && (onboardingComplete || userSession)) {
      try {
        localStorage.setItem('bikerwala_rider_profile', JSON.stringify(userProfile));
      } catch (error) {
        console.error('Unable to save rider profile:', error);
        window.alert('Unable to save your rider profile on this device.');
      }
    }
  }, [userProfile, onboardingComplete, userSession]);

  useEffect(() => {
    if (isAuthLoading || !userSession || userSession.isGuest) return undefined;

    let active = true;
    const revision = profileEditRevisionRef.current;
    firebaseAuth.fetchUserProfile(userSession.uid).then((profile) => {
      if (active && profile && revision === profileEditRevisionRef.current) {
        setUserProfile((current) => ({
          ...current,
          ...profile,
          name: profile.name || profile.displayName || current.name,
          email: profile.email || current.email
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [isAuthLoading, userSession?.uid, userSession?.isGuest]);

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
    if (crashData?.isTest) {
      alert('Crash alert test finished. No convoy alert or phone call was sent.');
      return;
    }
    soundPlayer.playSOS();
    peerSyncRef.current?.broadcastSignal('SOS', 'CRITICAL CRASH DETECTED: Impact registered, immediate assistance needed!');
    void cloudSync.sendSignal({
      type: 'SOS',
      note: 'Possible crash detected. Assistance may be needed.',
      senderName: userProfile?.name || 'Rider'
    });

    // If emergency contact phone is set, trigger SMS / call
    if (userProfile?.emergencyContact) {
      window.location.href = `tel:${userProfile.emergencyContact}`;
    }
  };

  const handleTestCrash = () => {
    setCrashData({
      isTest: true,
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

  useEffect(() => () => previewAbortRef.current?.abort(), []);

  const previewDestination = (dest, openOptions) => {
    previewAbortRef.current?.abort();
    const controller = new AbortController();
    previewAbortRef.current = controller;
    setPendingDestination(dest);
    setNavigationRoute(null);
    setRoutePreviewError('');
    if (openOptions) setIsRouteOptionsOpen(false);

    if (!hasGpsFix) {
      setRoutePreviewError('Current GPS location unavailable. Enable location access and try again.');
      if (openOptions) setIsRouteOptionsOpen(true);
      return;
    }

    navigationService.calculateRoute(
      myLocation.lat, myLocation.lng, dest.lat, dest.lng, dest.stops || [], { signal: controller.signal }
    ).then((route) => {
      if (!controller.signal.aborted) setNavigationRoute(route);
    }).catch((error) => {
      if (error.name !== 'AbortError') {
        console.warn('Unable to calculate route preview:', error);
        setRoutePreviewError('Unable to calculate a route. Check your connection and try again.');
      }
    }).finally(() => {
      if (openOptions && !controller.signal.aborted) setIsRouteOptionsOpen(true);
    });
  };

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

    setRiders(new Map());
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
    let watchId;
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speed = pos.coords.speed == null ? null : speedMpsToKmh(pos.coords.speed);
          setHasGpsFix(true);
          setMyLocation({ lat, lng });
          setMySpeed(speed);
          localStorage.setItem('bikerwala_last_location', JSON.stringify({ lat, lng }));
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
          setHasGpsFix(false);
          console.warn('GPS init note (using last known location):', err);
          if (myLocation?.lat && myLocation?.lng) {
            fetchCurrentWeather(myLocation.lat, myLocation.lng).then((w) => {
              if (w) setWeather(w);
            });
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const speed = pos.coords.speed == null ? null : speedMpsToKmh(pos.coords.speed);
          setHasGpsFix(true);
          setMyLocation({ lat, lng });
          setMySpeed(speed);
          localStorage.setItem('bikerwala_last_location', JSON.stringify({ lat, lng }));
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
        (err) => {
          setHasGpsFix(false);
          console.warn('GPS continuous watch notice:', err);
        },
        { enableHighAccuracy: true, maximumAge: 1500, timeout: 10000 }
      );

    }
    return () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      syncService.destroy();
      cloudSync.disconnect();
      wakeLockManager.release();
    };
  }, [userSession, userProfile.roomCode]);

  useEffect(() => {
    if (!userSession || isScheduleOpen) return undefined;
    let active = true;
    setRidesLoading(true);
    setScheduledRides([]);
    setRidesError('');
    cloudSync.fetchScheduledRides()
      .then((rides) => {
        if (active) setScheduledRides(rides);
      })
      .catch((error) => {
        console.error('Unable to load scheduled rides:', error);
        if (active) setRidesError('Unable to load scheduled rides.');
      })
      .finally(() => {
        if (active) setRidesLoading(false);
      });
    return () => { active = false; };
  }, [userSession?.uid, userProfile.roomCode, isScheduleOpen, ridesRevision]);

  useEffect(() => {
    if (!userSession) return;
    try {
      setCompletedRides(getCompletedRides(userSession.uid));
      setHistoryError('');
    } catch (error) {
      console.error('Unable to load completed rides:', error);
      setCompletedRides([]);
      setHistoryError('Unable to load completed rides on this device.');
    }
    setHistoryOwner(userSession.uid);
  }, [userSession?.uid, historyRevision]);

  // Handle Browser Visibility & Tab Close (Preserves Active Ride & GPS Recovery)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isRideActive && destination) {
        try {
          const activePacket = {
            rideId: `BW-${rideStartTimeRef.current || Date.now()}`,
            destination,
            startTime: rideStartTimeRef.current || Date.now(),
            lastSavedTime: Date.now()
          };
          localStorage.setItem('bikerwala_active_ride', JSON.stringify(activePacket));
        } catch (e) {}
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isRideActive) {
        // Re-ping GPS accurately when rider switches back to browser tab
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition((pos) => {
            setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setHasGpsFix(true);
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
    if (!hasGpsFix || !pendingDestination || !navigationRoute) {
      alert('A current GPS position and calculated route are required to start this ride.');
      return;
    }
    setIsPreCacheOpen(false);
    setIsDestinationModalOpen(false);

    const startTime = Date.now();
    setDestination(pendingDestination);
    setIsRideActive(true);
    rideStartTimeRef.current = startTime;
    tripLogger.startTrip();

    // Persist active ride to localStorage so closing browser never loses the ride
    try {
      const activePacket = {
        rideId: `BW-${startTime}`,
        destination: pendingDestination,
        startTime,
        config: rideConfig || null
      };
      localStorage.setItem('bikerwala_active_ride', JSON.stringify(activePacket));
    } catch (e) {
      console.warn('Ride persistence note:', e);
    }

    soundPlayer.speak(`Starting ride to ${pendingDestination.name}. Let's cruise!`);
  };

  // Handle completion / stop of active ride
  const handleStopActiveRide = () => {
    const elapsedSecs = Math.max(0, Math.round((Date.now() - (rideStartTimeRef.current || Date.now())) / 1000));
    const h = String(Math.floor(elapsedSecs / 3600)).padStart(2, '0');
    const m = String(Math.floor((elapsedSecs % 3600) / 60)).padStart(2, '0');
    const s = String(elapsedSecs % 60).padStart(2, '0');

    const recordedStats = tripLogger.getStats();
    tripLogger.stopTrip();
    const finalStats = {
      distanceKm: recordedStats.pointCount ? recordedStats.distanceKm : null,
      durationStr: `${h}:${m}:${s}`,
      topSpeedKmh: recordedStats.hasSpeedMeasurement ? Math.round(recordedStats.maxSpeedKmh) : null,
      destinationName: destination?.name || 'Your Destination'
    };
    try {
      saveCompletedRide(userSession.uid, finalStats);
      setHistoryRevision((revision) => revision + 1);
    } catch (error) {
      console.error('Unable to save completed ride:', error);
      alert('The ride summary could not be saved to this device.');
    }

    // Clean up active persisted ride session
    try {
      localStorage.removeItem('bikerwala_active_ride');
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
    if (!hasGpsFix || target.lat == null || target.lng == null) {
      alert('A current GPS position and destination coordinates are required to resume this ride.');
      return;
    }
    try {
      const route = await navigationService.calculateRoute(
        myLocation.lat, myLocation.lng, target.lat, target.lng, target.stops || []
      );
      setNavigationRoute(route);
    } catch (error) {
      console.warn('Unable to calculate recovered route:', error);
      alert('Unable to calculate the route. Check your connection and try again.');
      return;
    }

    setDestination(target);
    setIsRideActive(true);
    if (!tripLogger.isRecording) tripLogger.startTrip();
    rideStartTimeRef.current = recoveredRide.startTime || Date.now();
    setRecoveredRide(null);
    soundPlayer.speak(`Resuming ride to ${target.name}. Welcome back!`);
  };

  // Discard a recovered ride session
  const handleDiscardRecoveredRide = () => {
    try {
      localStorage.removeItem('bikerwala_active_ride');
    } catch (e) {}
    setRecoveredRide(null);
    tripLogger.stopTrip();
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
  if (isAuthLoading) {
    return (
      <div className="h-screen w-screen bg-[#161824] flex items-center justify-center text-white">
        Restoring your session...
      </div>
    );
  }

  if (!userSession) {
    if (!onboardingComplete) {
      return (
        <BikerwalaOnboarding onContinue={() => {
          localStorage.setItem('bikerwala_onboarding_complete', '1');
          localStorage.setItem('bikerwala_setup_pending', '1');
          setOnboardingComplete(true);
          setSetupPending(true);
        }} />
      );
    }
    return (
      <BikerwalaAuthModal
        isOpen={true}
        isLaunchScreen={true}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (setupPending) {
    const finishSetup = () => {
      localStorage.removeItem('bikerwala_setup_pending');
      setSetupPending(false);
    };
    return <BikerwalaRiderSetup onSkip={finishSetup} onSave={(fields) => {
      if (!saveUserProfile({ ...userProfile, ...fields })) return false;
      finishSetup();
      return true;
    }} />;
  }

  const MapRenderer = mapMode === '3d' && Map3D ? Map3D : MapComponent;

  // ONCE AUTHENTICATED: ENTER BIKERWALA COCKPIT
  return (
    <div className="relative h-dvh w-screen bg-bikerwala-surface-muted flex flex-col overflow-hidden font-sans select-none text-bikerwala-text">
      {/* 0. Active Ride Recovery Alert (Triggers if browser was closed or reloaded mid-ride) */}
      <BikerwalaRideRecoveryBanner
        savedRide={recoveredRide}
        onResume={handleResumeRecoveredRide}
        onDiscard={handleDiscardRecoveredRide}
      />

      {/* 1. Bikerwala Top Header Telemetry & 'Where to?' Search Pill (Hidden when active ride) */}
      {!isRideActive && activeTab === 'home' && (
        <BikerwalaHeaderHUD
          weather={hasGpsFix ? weather : null}
          myBattery={myBattery}
          hasGpsFix={hasGpsFix}
          destination={destination}
          onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
          onClearDestination={handleStopNavigation}
          onOpenWeatherModal={() => setIsTripStatsOpen(true)}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
        />
      )}

      {/* 2. Main Map Viewport */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Navigation Turn Banner (Only when navigating outside active ride) */}
        {!isRideActive && (
          <NavigationHUD
            activeRoute={destination ? navigationRoute : null}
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

        {mapError && (
          <div role="alert" className="absolute top-2 left-2 right-2 z-[700] rounded-xl bg-white px-3 py-2 text-xs text-red-700 shadow flex items-center justify-between gap-2">
            <span>{mapError}</span>
            <button type="button" aria-label="Dismiss map error" onClick={() => setMapError('')}><X className="w-4 h-4" /></button>
          </div>
        )}
        <MapRenderer
          initialView={mapViewRef.current}
          onViewChange={updateMapView}
          onFatal={(error) => {
            console.error('Unable to display 3D map:', error);
            setMapMode('2d');
            setMapError('3D view is unavailable on this device. Switched back to 2D.');
          }}
          myLocation={myLocation}
          hasGpsFix={hasGpsFix}
          riders={riders}
          speakingRiders={speakingRiders}
          gpxRoute={gpxRoute}
          navigationRoute={navigationRoute}
          destination={destination || pendingDestination}
          followMode={followMode}
          showTraffic={showTraffic}
          scheduledRides={mapRides}
          mapFocus={mapFocus}
          discoveryMode={activeTab === 'map' && !isRideActive}
          onOpenScheduledRide={openScheduledRide}
          setFollowMode={setFollowMode}
          onOpenRoster={() => {
            setConvoyInitialTab('convoy');
            setActiveTab('clubs');
            setIsConvoyOpen(true);
          }}
          onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
          onMapClick={(lat, lng) => {
            if (!isRideActive) previewDestination({ lat, lng, name: 'Pinned Waypoint' }, false);
          }}
        />

        {/* 3. Bikerwala Right Circular Action Stack & Bottom-Right Mic Button (Hidden during active ride) */}
        {!isRideActive && (
          <BikerwalaMapControls
            onOpenIntercom={() => setIsQuickIntercomOpen(true)}
            onRecenter={recenterMap}
            onToggleTraffic={() => setShowTraffic(prev => !prev)}
            showTraffic={showTraffic}
            onOpenWeather={() => setIsTripStatsOpen(true)}
            onOpenMediaControls={() => setIsMediaModalOpen(true)}
            isIntercomConnected={isVoiceActive}
            isMicActive={isVoiceActive && !isMicMuted}
            discoveryMode={activeTab === 'map'}
            mapMode={mapMode}
            onChangeMapMode={changeMapMode}
            mapLoading={mapLoading}
          />
        )}

        {!isRideActive && activeTab === 'map' && (
          <BikerwalaMapDiscovery
            rides={mapRides}
            loading={ridesLoading}
            error={ridesError}
            onRecenter={recenterMap}
            onSelectRide={(ride) => {
              setFollowMode(false);
              setMapFocus({ lat: ride.destination.lat, lng: ride.destination.lng });
            }}
          />
        )}

        {/* 4. Bikerwala Route Options Sheet (Matching screenshot 14.45.22) */}
        <BikerwalaRouteOptionsSheet
          isOpen={isRouteOptionsOpen && Boolean(pendingDestination)}
          destination={pendingDestination}
          routeData={navigationRoute}
          routeError={routePreviewError}
          onContinueToDetails={(routeOpt) => {
            setSelectedRouteOption(routeOpt);
            setIsRouteOptionsOpen(false);
            setIsRideDetailsOpen(true);
          }}
          onCancel={() => {
            previewAbortRef.current?.abort();
            setIsRouteOptionsOpen(false);
            setIsDestinationModalOpen(false);
            setPendingDestination(null);
            setNavigationRoute(null);
          }}
        />

        {/* Bikerwala Home Ride Quick Action Sheet (Matching screenshot 13.16.04) */}
        {!destination && !pendingDestination && !isRideActive && activeTab === 'home' ? (
          <BikerwalaHomeRideSheet
            onStartRide={() => setIsDestinationModalOpen(true)}
            onJoinFriends={() => {
              setConvoyInitialTab('join');
              setActiveTab('clubs');
              setIsConvoyOpen(true);
            }}
            onSoloRide={() => setIsDestinationModalOpen(true)}
            onOpenDestination={() => setIsDestinationModalOpen(true)}
            onOpenSchedule={() => setIsScheduleOpen(true)}
            onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
            scheduledRides={scheduledRides}
            ridesLoading={ridesLoading}
            ridesError={ridesError}
          />
        ) : null}

        {!isRideActive && activeTab === 'explore' && (
          <BikerwalaExplore
            rides={scheduledRides}
            loading={ridesLoading}
            error={ridesError}
            onOpenSchedule={() => setIsScheduleOpen(true)}
          />
        )}

        {!isRideActive && activeTab === 'profile' && (
          <BikerwalaProfile
            profile={userProfile}
            session={userSession}
            completedRides={historyOwner === userSession.uid ? completedRides : []}
            historyLoading={historyOwner !== userSession.uid}
            historyError={historyOwner === userSession.uid ? historyError : ''}
            onEdit={() => { setProfileEditorTab('profile'); setIsProfileEditorOpen(true); }}
            onSettings={() => { setProfileEditorTab('settings'); setIsProfileEditorOpen(true); }}
            onGarage={() => setIsGarageOpen(true)}
            onRides={() => setIsMyRidesOpen(true)}
            onSignOut={handleSignOut}
          />
        )}

        {!isRideActive && activeTab === 'clubs' && (
          <BikerwalaClubs onOpenConvoy={() => { setConvoyInitialTab('convoy'); setIsConvoyOpen(true); }} />
        )}

        {/* 5. Bikerwala Active Ride Full Cockpit HUD (Matching screenshots 14.45.24 & 14.45.23) */}
        <BikerwalaActiveRideHUD
          isActive={isRideActive}
          destination={destination}
          activeRoute={navigationRoute}
          currentTurn={currentTurn}
          mySpeed={hasGpsFix ? mySpeed : null}
          weather={hasGpsFix ? weather : null}
          myBattery={myBattery}
          onStopRide={handleStopActiveRide}
          onRecenter={() => {
            setFollowMode(true);
            if ('geolocation' in navigator) {
              navigator.geolocation.getCurrentPosition((pos) => {
                setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                setHasGpsFix(true);
              });
            }
          }}
          onToggleTraffic={() => setShowTraffic(prev => !prev)}
          onOpenIntercom={() => setIsQuickIntercomOpen(true)}
          onOpenMedia={() => setIsMediaModalOpen(true)}
          mapMode={mapMode}
          onChangeMapMode={changeMapMode}
          mapLoading={mapLoading}
          onTriggerSOS={() => {
            peerSyncRef.current?.broadcastSignal('SOS', 'Rider requested assistance.');
            void cloudSync.sendSignal({ type: 'SOS', note: 'Rider requested assistance.', senderName: userProfile.name || 'Rider' });
            alert('A convoy alert was attempted. Delivery is not guaranteed and emergency services were not contacted. Contact emergency services directly if needed.');
          }}
        />
      </div>

      {/* 6. Bikerwala Bottom Navigation Bar (Hidden during active ride) */}
      {!isRideActive && (
        <BikerwalaBottomNav
          activeTab={activeTab}
          onSelectTab={(tabId) => {
            setActiveTab(tabId);
          }}
          unreadCount={0}
        />
      )}

      {/* 6. Bikerwala Quick Intercom Modal matching screenshot 13.15.54 */}
      <BikerwalaQuickIntercomModal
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

      {/* 7. Bikerwala 'My Garage' Modal matching screenshot 13.15.59 & 13.16.00 */}
      <BikerwalaGarageModal
        isOpen={isGarageOpen}
        onClose={() => setIsGarageOpen(false)}
        onSelectActiveBike={(bike) => {
          setUserProfile((prev) => ({
            ...prev,
            bikeModel: `${bike.brand} ${bike.model}`,
            bikeCategory: prev.bikeCategory || 'Sports'
          }));
        }}
      />

      {/* 8. Bikerwala Profile & Emergency SOS Modal matching screenshot 13.15.57 & 13.15.56 */}
      {isProfileEditorOpen && (
        <BikerwalaProfileModal
          isOpen
          initialTab={profileEditorTab}
          onClose={() => setIsProfileEditorOpen(false)}
          userProfile={userProfile}
          onSaveProfile={saveUserProfile}
          onSignOut={handleSignOut}
          onTestCrash={handleTestCrash}
        />
      )}

      {/* 9. Bikerwala Convoy & Clubs Modal matching screenshot 13.15.55 */}
      <BikerwalaConvoyModal
        isOpen={isConvoyOpen}
        initialTab={convoyInitialTab}
        onClose={() => setIsConvoyOpen(false)}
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

      {isNotificationsOpen && <BikerwalaNotifications onClose={() => setIsNotificationsOpen(false)} />}
      {isMyRidesOpen && (
        <BikerwalaMyRides
          scheduledRides={scheduledRides}
          completedRides={historyOwner === userSession.uid ? completedRides : []}
          loading={ridesLoading || historyOwner !== userSession.uid}
          error={ridesError || (historyOwner === userSession.uid ? historyError : '')}
          onBack={() => setIsMyRidesOpen(false)}
          onOpenSchedule={() => setIsScheduleOpen(true)}
        />
      )}

      {/* 10. Bikerwala Helmet Audio & Media Modal */}
      <BikerwalaHelmetMediaModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        isPttMode={isPttMode}
        onTogglePttMode={() => setIsPttMode(prev => !prev)}
      />

      {/* 11. Bikerwala Destination Picker matching screenshot 13.15.55 (1) */}
      <BikerwalaDestinationPicker
        isOpen={isDestinationModalOpen}
        isHidden={isRideDetailsOpen || isPreCacheOpen}
        onClose={() => {
          previewAbortRef.current?.abort();
          setIsDestinationModalOpen(false);
          setIsRouteOptionsOpen(false);
          setPendingDestination(null);
          setNavigationRoute(null);
        }}
        myLocation={myLocation}
        currentLocationName="Current Location"
        onSelectDestination={(dest) => {
          previewDestination(dest, true);
        }}
        onRecenter={() => {
          setFollowMode(true);
          if ('geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition((pos) => {
              setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              setHasGpsFix(true);
            });
          }
        }}
      />

      {/* 12. Bikerwala Ride Details Modal matching screenshots 14.45.25 & 14.45.24 (3) */}
      <BikerwalaRideDetailsModal
        isOpen={isRideDetailsOpen}
        onClose={() => {
          setIsRideDetailsOpen(false);
          setIsRouteOptionsOpen(true);
        }}
        destination={pendingDestination}
        selectedRoute={selectedRouteOption}
        currentLocationName="Current Location"
        onStartInstantRide={(config) => {
          setRideConfig(config);
          setIsRideDetailsOpen(false);
          setIsPreCacheOpen(true);
        }}
        onScheduleLater={async (config) => {
          if (!hasGpsFix || !pendingDestination) {
            alert('Current GPS location is unavailable. Enable location access before scheduling this route.');
            return;
          }
          const departureFormatted = config.displayRollout || `${config.rolloutDate} at ${config.rolloutTime}`;
          const rideRecord = {
            title: config.rideName || 'Scheduled Cruise',
            departureTime: `${config.rolloutDate}T${config.rolloutTime}`,
            meetingPoint: {
              name: 'Current Location',
              lat: myLocation.lat,
              lng: myLocation.lng
            },
            destination: {
              name: config.destination?.name || pendingDestination?.name || 'Destination',
              lat: config.destination?.lat ?? pendingDestination.lat,
              lng: config.destination?.lng ?? pendingDestination.lng
            },
            category: config.category,
            difficulty: config.difficulty,
            pelotonLimit: config.pelotonLimit,
            composition: config.composition,
            coverPhoto: config.coverPhoto,
            notes: `Category: ${config.category || 'Casual'} • Difficulty: ${config.difficulty || 'Moderate'} • Peloton: ${config.pelotonLimit || 5}`,
            createdBy: userProfile?.name || 'Organizer',
            rsvps: [userProfile?.name || 'Organizer']
          };

          try {
            const result = await cloudSync.scheduleRide(rideRecord);
            setIsRideDetailsOpen(false);
            setIsDestinationModalOpen(false);
            setRidesRevision((revision) => revision + 1);
            const savedWhere = result.storage === 'cloud' ? 'your convoy' : 'this device only; cloud sync was unavailable';
            soundPlayer.speak(`Ride scheduled for ${departureFormatted}.`);
            alert(`Ride "${rideRecord.title}" (${departureFormatted}) saved to ${savedWhere}.`);
            setPendingDestination(null);
            setNavigationRoute(null);
          } catch (error) {
            console.error('Unable to schedule ride:', error);
            alert('Unable to save the scheduled ride. Please try again.');
          }
        }}
      />

      {/* 13. Bikerwala Pre-Cache Offline Map Modal matching screenshot 14.45.24 (1) */}
      <BikerwalaPreCacheModal
        isOpen={isPreCacheOpen}
        destinationName={pendingDestination?.name || 'Destination'}
        onSkip={handleStartActiveRide}
        onCancel={() => { setIsPreCacheOpen(false); setIsRideDetailsOpen(true); }}
      />

      {/* 14. Bikerwala Ride Complete Summary Modal matching screenshot 14.45.23 & 14.45.22 (1) */}
      <BikerwalaRideCompleteModal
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

      {/* 15. Bikerwala Scheduled Rides & Tour Planning Modal */}
      <ScheduleModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        roomCode={userProfile.roomCode}
        currentUser={userSession}
        myLocation={myLocation}
        hasGpsFix={hasGpsFix}
        onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
        onStartScheduledRide={async (ride) => {
          if (!hasGpsFix || ride.destination?.lat == null || ride.destination?.lng == null) {
            alert('A current GPS position and destination coordinates are required to start navigation.');
            return false;
          }
          try {
            const route = await navigationService.calculateRoute(myLocation.lat, myLocation.lng, ride.destination.lat, ride.destination.lng);
            setNavigationRoute(route);
          } catch (error) {
            console.warn('Unable to calculate scheduled ride route:', error);
            alert('Unable to calculate the route. Check your connection and try again.');
            return false;
          }
          setPendingDestination(ride.destination);
          setDestination(ride.destination);
          setIsRideActive(true);
          rideStartTimeRef.current = Date.now();
          tripLogger.startTrip();
          soundPlayer.speak(`Starting scheduled tour: ${ride.title}`);
          return true;
        }}
      />

      {/* 16. Bikerwala Motorcycle Trip Planner (Multi-day, Waypoints, Fuel Guard, Elevation & T-CLOCS) */}
      <BikerwalaTripPlannerModal
        isOpen={isTripPlannerOpen}
        onClose={() => setIsTripPlannerOpen(false)}
        myLocation={myLocation}
        hasGpsFix={hasGpsFix}
        onShowTrack={(route) => {
          setGpxRoute(route);
          setFollowMode(false);
          setMapFocus({ ...route.trackPoints[0] });
          setActiveTab('map');
          setIsTripPlannerOpen(false);
        }}
        onApplyTripToNavigation={async (tripInfo) => {
          if (tripInfo?.destination && hasGpsFix) {
            try {
              const route = await navigationService.calculateRoute(
                myLocation.lat,
                myLocation.lng,
                tripInfo.destination.lat,
                tripInfo.destination.lng,
                tripInfo.stops || []
              );
              setPendingDestination(tripInfo.destination);
              setDestination(tripInfo.destination);
              setNavigationRoute(route);
              soundPlayer.speak(`Loaded ${tripInfo.title}. Route calculated.`);
              return true;
            } catch (err) {
              console.warn('Navigation calculateRoute error for trip:', err);
              alert('Unable to calculate the route. Check your connection and try again.');
              return false;
            }
          }
          alert('A current GPS position and destination are required to start navigation.');
          return false;
        }}
        onStartActiveRide={(rideInfo) => {
          setIsRideActive(true);
          rideStartTimeRef.current = Date.now();
          tripLogger.startTrip();
          soundPlayer.speak(`Launching active tour: ${rideInfo.name}`);
        }}
      />
    </div>
  );
}
