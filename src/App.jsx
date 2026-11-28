import React, { useState, useEffect, useRef } from 'react';
import MapComponent from './components/MapComponent';
import QuickSignals from './components/QuickSignals';
import DashboardBar from './components/DashboardBar';
import IntercomBar from './components/IntercomBar';
import RosterModal from './components/RosterModal';
import JoinModal from './components/JoinModal';
import IceModal from './components/IceModal';
import TripStatsModal from './components/TripStatsModal';
import RoutePlannerModal from './components/RoutePlannerModal';
import GloveSwipeOverlay from './components/GloveSwipeOverlay';
import CloudModal from './components/CloudModal';
import AuthModal from './components/AuthModal';
import NavigationHUD from './components/NavigationHUD';
import DestinationModal from './components/DestinationModal';
import CrashModal from './components/CrashModal';
import InviteModal from './components/InviteModal';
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
import { AlertCircle, Mic, X } from 'lucide-react';

export default function App() {
  const [userProfile, setUserProfile] = useState(null);
  const [riders, setRiders] = useState(new Map());
  const [myLocation, setMyLocation] = useState(null);
  const [mySpeed, setMySpeed] = useState(0);
  const [myBattery, setMyBattery] = useState(null);
  const [followMode, setFollowMode] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [activeSignal, setActiveSignal] = useState(null);
  const [separationWarning, setSeparationWarning] = useState(null);
  const [gpxRoute, setGpxRoute] = useState(null);
  const [weather, setWeather] = useState(null);

  // Glove & Hands-Free States
  const [isGloveModeOpen, setIsGloveModeOpen] = useState(false);
  const [isVoiceCommandsActive, setIsVoiceCommandsActive] = useState(false);
  const [voiceCommandBanner, setVoiceCommandBanner] = useState(null);

  // Modals
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isIceOpen, setIsIceOpen] = useState(false);
  const [isTripStatsOpen, setIsTripStatsOpen] = useState(false);
  const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);
  const [isCloudOpen, setIsCloudOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isCrashModalOpen, setIsCrashModalOpen] = useState(false);
  const [crashData, setCrashData] = useState(null);
  const [currentUser, setCurrentUser] = useState(firebaseAuth.currentUser);
  const [tripStats, setTripStats] = useState(tripLogger.getStats());

  // Turn-by-Turn Navigation & Auto Re-Routing States
  const [navigationRoute, setNavigationRoute] = useState(null);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [destination, setDestination] = useState(null);
  const [isRerouting, setIsRerouting] = useState(false);
  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const crashDetectorRef = useRef(null);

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

  useEffect(() => {
    navigationService.onRouteUpdate = (route) => setNavigationRoute(route);
    navigationService.onTurnInstruction = (turn) => setCurrentTurn(turn);
    navigationService.onRerouting = () => {
      setIsRerouting(true);
      setTimeout(() => setIsRerouting(false), 3500);
    };
  }, []);

  const handleStartNavigation = async (destLat, destLng, title = 'Destination') => {
    if (!myLocation?.lat || !myLocation?.lng) {
      alert('Waiting for GPS signal before calculating route...');
      return;
    }
    setDestination({ lat: destLat, lng: destLng, title });
    try {
      const route = await navigationService.calculateRoute(myLocation.lat, myLocation.lng, destLat, destLng);
      soundPlayer.speak(`Starting route to ${title}. Distance ${route.distanceKm} kilometers.`);
    } catch (e) {
      console.warn('Navigation error:', e);
    }
  };

  const handleStopNavigation = () => {
    navigationService.stopNavigation();
    setNavigationRoute(null);
    setCurrentTurn(null);
    setDestination(null);
    soundPlayer.speak('Navigation ended');
  };

  const handleOpenGoogleMaps = () => {
    if (destination?.lat && destination?.lng) {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}&travelmode=driving`,
        '_blank'
      );
    }
  };

  useEffect(() => {
    const unsub = firebaseAuth.onAuthChange((u) => setCurrentUser(u));
    return () => unsub();
  }, []);

  const [isSimulating, setIsSimulating] = useState(false);
  const [networkStatus, setNetworkStatus] = useState('DISCONNECTED');
  const [installPrompt, setInstallPrompt] = useState(null);

  // Group Voice Intercom States
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPttMode, setIsPttMode] = useState(false);
  const [speakingRiders, setSpeakingRiders] = useState(new Map());

  const peerSyncRef = useRef(null);
  const simIntervalRef = useRef(null);
  const lastSeparationSoundRef = useRef(0);
  const voiceCommanderRef = useRef(null);
  const headsetButtonsRef = useRef(null);

  // Catch PWA Install Prompt for "Add to Home Screen"
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Load cached GPX route if present
  useEffect(() => {
    try {
      const savedRoute = localStorage.getItem('motosquad_saved_route');
      if (savedRoute) {
        setGpxRoute(JSON.parse(savedRoute));
      }
    } catch (e) {}
  }, []);

  // Periodically update battery status
  useEffect(() => {
    const updateBat = async () => {
      const b = await getBatteryStatus();
      setMyBattery(b.level);
    };
    updateBat();
    const interval = setInterval(updateBat, 30000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Helmet Headset & Media Buttons listener
  useEffect(() => {
    headsetButtonsRef.current = new HeadsetButtonManager((action) => {
      if (action === 'NEXT') {
        handleToggleMute();
      } else if (action === 'PREV') {
        soundPlayer.playFuel();
        peerSyncRef.current?.broadcastSignal('FUEL', 'Headset button: Need Fuel');
        cloudSync.sendSignal('FUEL', 'Headset button: Need Fuel', userProfile?.name);
      } else if (action === 'PLAY_PAUSE') {
        soundPlayer.playRegroup();
        peerSyncRef.current?.broadcastSignal('REGROUP', 'Headset button: Regroup');
        cloudSync.sendSignal('REGROUP', 'Headset button: Regroup', userProfile?.name);
      }
    });

    headsetButtonsRef.current.activate();

    return () => {
      headsetButtonsRef.current?.deactivate();
      voiceCommanderRef.current?.stop();
    };
  }, []);

  const queryParams = new URLSearchParams(window.location.search);
  const initialRoomFromUrl = queryParams.get('room') || null;
  const initialRoleFromUrl = queryParams.get('role') || null;

  // Handle joining squad
  const handleJoinSquad = (profile) => {
    soundPlayer.init();
    setUserProfile(profile);

    const syncService = new PeerSyncService();
    peerSyncRef.current = syncService;

    syncService.init(profile.roomCode, profile, {
      onRiderUpdate: (updatedRiders) => {
        setRiders(new Map(updatedRiders));
        checkSeparation(updatedRiders);
      },
      onSignalReceived: (signal) => {
        setActiveSignal(signal);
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
        localStorage.setItem('motosquad_saved_route', JSON.stringify(remoteRoute));
      },
      onStatusChange: (status) => {
        setNetworkStatus(status);
      },
      onVoiceStatusChange: (status) => {
        if (status === 'ACTIVE') setIsVoiceActive(true);
      }
    });

    wakeLockManager.request().then((ok) => setWakeLockActive(ok));

    // Initialize Centralized Cloud Sync
    cloudSync.connectRoom(profile.roomCode, syncService.myPeerId, {
      onRidersUpdate: (cloudRiders) => {
        setRiders((prev) => {
          const next = new Map(prev);
          cloudRiders.forEach((r, id) => {
            if (id !== syncService.myPeerId) {
              next.set(id, { ...r, id, isSelf: false });
              // Auto-connect WebRTC direct mesh for unlimited squad members
              syncService.connectDirect(id);
            }
          });
          return next;
        });
      },
      onSignalUpdate: (sig) => {
        setActiveSignal(sig);
        if (sig.type === 'SOS') soundPlayer.playSOS();
        else if (sig.type === 'FUEL') soundPlayer.playFuel();
        else if (sig.type === 'REGROUP') soundPlayer.playRegroup();
        else if (sig.type === 'BREAK') soundPlayer.playBreak();
      },
      onStatusChange: () => {}
    });

    // Automatically Start Hands-Free Voice Commands on Ride Join (Zero Taps!)
    setTimeout(() => {
      startVoiceCommander(syncService);
    }, 600);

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
          setTripStats(tripLogger.getStats());

          syncService.broadcastLocation({
            lat,
            lng,
            speed,
            heading: pos.coords.heading || 0,
            battery: myBattery
          });

          fetchCurrentWeather(lat, lng).then((w) => setWeather(w));
        },
        (err) => {
          console.warn('Initial GPS fetch error:', err);
          const fallbackLat = 12.9716;
          const fallbackLng = 77.5946;
          setMyLocation({ lat: fallbackLat, lng: fallbackLng });
          syncService.broadcastLocation({ lat: fallbackLat, lng: fallbackLng, speed: 0, heading: 0, battery: myBattery });
          fetchCurrentWeather(fallbackLat, fallbackLng).then((w) => setWeather(w));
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
          tripLogger.recordPosition(lat, lng, speed, pos.coords.altitude);
          setTripStats(tripLogger.getStats());

          syncService.broadcastLocation({
            lat,
            lng,
            speed,
            heading: pos.coords.heading || 0,
            altitude: pos.coords.altitude,
            battery: myBattery
          });

          cloudSync.syncLocation({
            lat,
            lng,
            speed,
            heading: pos.coords.heading || 0,
            altitude: pos.coords.altitude,
            battery: myBattery,
            name: profile.name,
            role: profile.role,
            color: profile.color
          });

          // Check for off-route deviation & update navigation turn steps
          navigationService.updatePosition(lat, lng, speed);
        },
        (err) => console.warn('GPS continuous watch notice:', err),
        { enableHighAccuracy: true, maximumAge: 1500, timeout: 10000 }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  };

  // Start Hands-Free Helmet Voice Commands (Auto-started on join)
  const startVoiceCommander = (syncInstance, announce = true) => {
    const sync = syncInstance || peerSyncRef.current;
    if (!voiceCommanderRef.current) {
      voiceCommanderRef.current = new HelmetVoiceCommander(
        (cmd, phrase) => {
          setVoiceCommandBanner(`🗣️ "${phrase}"`);
          setTimeout(() => setVoiceCommandBanner(null), 3500);

          if (cmd === 'FUEL') {
            soundPlayer.playFuel();
            sync?.broadcastSignal('FUEL', 'Voice: Fuel stop needed');
            cloudSync.sendSignal('FUEL', 'Voice: Fuel stop needed', userProfile?.name);
          } else if (cmd === 'REGROUP') {
            soundPlayer.playRegroup();
            sync?.broadcastSignal('REGROUP', 'Voice: Regroup / Pull over safely');
            cloudSync.sendSignal('REGROUP', 'Voice: Regroup / Pull over safely', userProfile?.name);
          } else if (cmd === 'BREAK') {
            soundPlayer.playBreak();
            sync?.broadcastSignal('BREAK', 'Voice: Chai break requested');
            cloudSync.sendSignal('BREAK', 'Voice: Chai break requested', userProfile?.name);
          } else if (cmd === 'SOS') {
            soundPlayer.playSOS();
            sync?.broadcastSignal('SOS', 'Voice: CRITICAL EMERGENCY SOS!');
            cloudSync.sendSignal('SOS', 'Voice: CRITICAL EMERGENCY SOS!', userProfile?.name);
          } else if (cmd === 'UNMUTE') {
            sync?.voiceIntercom?.setMute(false, true);
            setIsMuted(false);
          } else if (cmd === 'MUTE') {
            sync?.voiceIntercom?.setMute(true, true);
            setIsMuted(true);
          } else if (cmd === 'CENTER_MAP') {
            setFollowMode(true);
          }
        },
        (status) => {
          if (status === 'UNSUPPORTED') {
            console.warn('Speech recognition not available on this device');
          }
        }
      );
    }
    const ok = voiceCommanderRef.current.start(announce);
    setIsVoiceCommandsActive(ok);
  };

  // Toggle Hands-Free Helmet Voice Commands
  const handleToggleVoiceCommands = () => {
    if (isVoiceCommandsActive) {
      voiceCommanderRef.current?.stop();
      setIsVoiceCommandsActive(false);
      setVoiceCommandBanner(null);
    } else {
      startVoiceCommander(peerSyncRef.current, true);
    }
  };

  // Separation Detection
  const checkSeparation = (allRiders) => {
    if (!myLocation?.lat) return;

    let maxDist = 0;
    let separatedRider = null;

    allRiders.forEach((r) => {
      if (!r.isSelf && r.lat && r.lng) {
        const dist = calculateDistanceMeters(myLocation.lat, myLocation.lng, r.lat, r.lng);
        if (dist > maxDist) {
          maxDist = dist;
          separatedRider = { name: r.name, role: r.role, distance: dist };
        }
      }
    });

    if (separatedRider && separatedRider.distance > 1000) {
      setSeparationWarning(separatedRider);
      const now = Date.now();
      if (now - lastSeparationSoundRef.current > 45000) {
        soundPlayer.playSeparation();
        soundPlayer.speak(`Convoy Alert: ${separatedRider.name} is ${formatDistance(separatedRider.distance)} behind the squad.`);
        lastSeparationSoundRef.current = now;
      }
    } else {
      setSeparationWarning(null);
    }
  };

  const handleLoadGPXRoute = (routeData) => {
    setGpxRoute(routeData);
    localStorage.setItem('motosquad_saved_route', JSON.stringify(routeData));
    peerSyncRef.current?.broadcastRoute(routeData);
  };

  const handleExportGPX = () => {
    tripLogger.exportGPX(`Ride_${userProfile?.name || 'MotoSquad'}`);
  };

  const handleResetTrip = () => {
    if (window.confirm('Reset day trip odometer to 0?')) {
      tripLogger.reset();
      setTripStats(tripLogger.getStats());
    }
  };

  // Voice Intercom Controls
  const handleStartIntercom = async () => {
    if (!peerSyncRef.current?.voiceIntercom) return;
    const ok = await peerSyncRef.current.voiceIntercom.startIntercom();
    if (ok) {
      setIsVoiceActive(true);
      setIsMuted(true);
    }
  };

  const handleToggleMute = () => {
    if (!peerSyncRef.current?.voiceIntercom) return;
    const muted = peerSyncRef.current.voiceIntercom.toggleMute();
    setIsMuted(muted);
  };

  const handleTogglePttMode = () => {
    if (!peerSyncRef.current?.voiceIntercom) return;
    const newPttMode = !isPttMode;
    setIsPttMode(newPttMode);
    peerSyncRef.current.voiceIntercom.setIntercomMode(newPttMode);
    setIsMuted(peerSyncRef.current.voiceIntercom.isMuted);
  };

  const handleToggleWakeLock = async () => {
    if (wakeLockActive) {
      await wakeLockManager.release();
      setWakeLockActive(false);
    } else {
      const success = await wakeLockManager.request();
      setWakeLockActive(success);
    }
  };

  const handleToggleSimulation = () => {
    if (isSimulating) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
      setIsSimulating(false);
      setSpeakingRiders(new Map());
      setSeparationWarning(null);
    } else {
      setIsSimulating(true);
      const baseLat = myLocation?.lat || 12.9716;
      const baseLng = myLocation?.lng || 77.5946;
      peerSyncRef.current?.injectSimulatedFriends(baseLat, baseLng);

      let step = 0;
      simIntervalRef.current = setInterval(() => {
        step += 0.0003;
        peerSyncRef.current?.injectSimulatedFriends(baseLat + Math.sin(step) * 0.004, baseLng + Math.cos(step) * 0.003);

        if (Math.random() > 0.6) {
          const simSpeaker = Math.random() > 0.5 ? 'sim-rider-2' : 'sim-rider-3';
          peerSyncRef.current?.voiceIntercom?.setRemoteSpeaking(simSpeaker, true);
          setTimeout(() => {
            peerSyncRef.current?.voiceIntercom?.setRemoteSpeaking(simSpeaker, false);
          }, 2000);
        }
      }, 2500);
    }
  };

  useEffect(() => {
    return () => {
      peerSyncRef.current?.destroy();
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      wakeLockManager.release();
    };
  }, []);

  const handleInstallApp = () => {
    if (installPrompt) {
      installPrompt.prompt();
      setInstallPrompt(null);
    }
  };

  if (!userProfile) {
    return (
      <>
        <JoinModal
          initialRoom={initialRoomFromUrl}
          initialRole={initialRoleFromUrl}
          onJoin={handleJoinSquad}
          onOpenAuth={() => setIsAuthOpen(true)}
        />
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onAuthSuccess={(u) => {
            setCurrentUser(u);
            if (!userProfile) {
              handleJoinSquad({
                name: u.displayName || u.email?.split('@')[0] || 'Rider',
                role: 'Rider',
                color: '#10B981',
                roomCode: initialRoomFromUrl || 'TRIP-77'
              });
            }
          }}
          onOpenCloudConfig={() => setIsCloudOpen(true)}
        />
        <CloudModal
          isOpen={isCloudOpen}
          onClose={() => setIsCloudOpen(false)}
          currentTripStats={tripStats}
          roomCode={initialRoomFromUrl || 'TRIP-77'}
        />
      </>
    );
  }

  return (
    <div className="relative h-screen w-screen flex flex-col bg-[#0B0F19] overflow-hidden">
      {/* Top Telemetry Dashboard */}
      <DashboardBar
        mySpeed={mySpeed}
        roomCode={userProfile.roomCode}
        riderCount={riders.size}
        myBattery={myBattery}
        wakeLockActive={wakeLockActive}
        onToggleWakeLock={handleToggleWakeLock}
        onOpenRoster={() => setIsRosterOpen(true)}
        onOpenIce={() => setIsIceOpen(true)}
        onOpenTripStats={() => {
          setTripStats(tripLogger.getStats());
          setIsTripStatsOpen(true);
        }}
        onOpenCloud={() => setIsCloudOpen(true)}
        user={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        isGloveModeOpen={isGloveModeOpen}
        onToggleGloveMode={() => setIsGloveModeOpen(!isGloveModeOpen)}
        isVoiceCommandsActive={isVoiceCommandsActive}
        onToggleVoiceCommands={handleToggleVoiceCommands}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        onOpenInvite={() => setIsInviteOpen(true)}
        onTestCrash={() => crashDetectorRef.current?.simulateCrash()}
        networkStatus={networkStatus}
      />

      {/* Voice Command Confirmation Banner */}
      {voiceCommandBanner && (
        <div className="bg-[#00E676] text-black px-4 py-2 flex items-center justify-center gap-2 text-xs font-black shadow-xl animate-in slide-in-from-top-2 z-[760]">
          <Mic className="w-4 h-4 animate-bounce" />
          <span>{voiceCommandBanner}</span>
        </div>
      )}

      {/* Separation / Left-Behind Alert Banner */}
      {separationWarning && (
        <div className="bg-red-600 text-white px-4 py-2 flex items-center justify-between text-xs font-black shadow-lg animate-pulse z-[750]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <span>
              SEPARATION ALERT: {separationWarning.name} is {formatDistance(separationWarning.distance)} away!
            </span>
          </div>
          <button
            onClick={() => peerSyncRef.current?.broadcastSignal('REGROUP', 'Squad separated! Pull over / slow down')}
            className="px-2.5 py-1 bg-black text-amber-300 rounded-lg text-[10px] uppercase font-bold"
          >
            Signal Regroup
          </button>
        </div>
      )}

      {/* Weather Rain Warning Banner */}
      {weather?.isRainWarning && (
        <div className="bg-blue-600/90 backdrop-blur-md text-white px-4 py-1.5 flex items-center justify-between text-xs font-bold z-[720]">
          <span>
            🌧️ Rain Warning Ahead: {weather.condition} ({weather.rainChance}% rain chance)
          </span>
          <span className="text-[10px] text-blue-200">Prepare Rain Gear</span>
        </div>
      )}

      {/* Modern Floating PWA Install Banner */}
      {installPrompt && (
        <div className="absolute top-16 left-3 right-3 sm:left-auto sm:right-4 sm:w-80 z-[700] glass-panel border border-white/10 rounded-2xl p-2.5 shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
              <span className="text-base">📲</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tracking-tight leading-tight">Install MotoSquad</p>
              <p className="text-[10px] text-slate-400 truncate">Offline maps & HUD cockpit</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstallApp}
              className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all"
            >
              Install
            </button>
            <button
              onClick={() => setInstallPrompt(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Map Canvas */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Floating Turn-by-Turn Navigation HUD */}
        <NavigationHUD
          activeRoute={navigationRoute}
          currentTurn={currentTurn}
          isRerouting={isRerouting}
          onStopNavigation={handleStopNavigation}
          onOpenGoogleMaps={handleOpenGoogleMaps}
        />

        <MapComponent
          myLocation={myLocation}
          riders={riders}
          speakingRiders={speakingRiders}
          gpxRoute={gpxRoute}
          navigationRoute={navigationRoute}
          destination={destination}
          followMode={followMode}
          setFollowMode={setFollowMode}
          onOpenRoster={() => setIsRosterOpen(true)}
          onOpenDestinationModal={() => setIsDestinationModalOpen(true)}
          onMapClick={(lat, lng) => handleStartNavigation(lat, lng, 'Pinned Location')}
        />
      </div>

      {/* Full-Screen Glove Swipe Overlay (Knuckle Friendly) */}
      <GloveSwipeOverlay
        isOpen={isGloveModeOpen}
        onClose={() => setIsGloveModeOpen(false)}
        onAction={(type, note) => {
          peerSyncRef.current?.broadcastSignal(type, note);
          cloudSync.sendSignal(type, note, userProfile?.name);
        }}
      />

      {/* Group Voice Intercom Bar */}
      <IntercomBar
        voiceService={peerSyncRef.current?.voiceIntercom}
        isVoiceActive={isVoiceActive}
        isMuted={isMuted}
        isPttMode={isPttMode}
        speakingRiders={speakingRiders}
        riders={riders}
        onStartIntercom={handleStartIntercom}
        onToggleMute={handleToggleMute}
        onTogglePttMode={handleTogglePttMode}
      />

      {/* Glove-friendly Giant Bottom Action Dock */}
      <QuickSignals
        activeSignal={activeSignal}
        onDismissSignal={() => setActiveSignal(null)}
        onSendSignal={(type, note) => {
          peerSyncRef.current?.broadcastSignal(type, note);
          cloudSync.sendSignal(type, note, userProfile?.name);
        }}
      />

      {/* Squad Roster Modal */}
      <RosterModal
        isOpen={isRosterOpen}
        onClose={() => setIsRosterOpen(false)}
        riders={riders}
        myLocation={myLocation}
        roomCode={userProfile.roomCode}
        onConnectDirect={(peerId) => peerSyncRef.current?.connectDirect(peerId)}
        onOpenIce={() => {
          setIsRosterOpen(false);
          setIsIceOpen(true);
        }}
      />

      {/* ICE Medical Emergency Modal */}
      <IceModal
        isOpen={isIceOpen}
        onClose={() => setIsIceOpen(false)}
        riders={riders}
        currentUserId={peerSyncRef.current?.myPeerId}
      />

      {/* Trip Stats & GPX Modal */}
      <TripStatsModal
        isOpen={isTripStatsOpen}
        onClose={() => setIsTripStatsOpen(false)}
        stats={tripStats}
        weather={weather}
        onExportGPX={handleExportGPX}
        onLoadGPXRoute={handleLoadGPXRoute}
        onOpenRoutePlanner={() => setIsRoutePlannerOpen(true)}
        onResetStats={handleResetTrip}
        myLocation={myLocation}
      />

      {/* In-App Interactive Route Planner */}
      <RoutePlannerModal
        isOpen={isRoutePlannerOpen}
        onClose={() => setIsRoutePlannerOpen(false)}
        onApplyRoute={handleLoadGPXRoute}
      />

      {/* Centralized Cloud & Multi-Day Trip History Modal */}
      <CloudModal
        isOpen={isCloudOpen}
        onClose={() => setIsCloudOpen(false)}
        currentTripStats={tripStats}
        roomCode={userProfile?.roomCode}
      />

      {/* Rider Cloud Profile & Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(u) => setCurrentUser(u)}
        onOpenCloudConfig={() => setIsCloudOpen(true)}
      />

      {/* Set Destination Modal & Highway Quick Pit-Stops */}
      <DestinationModal
        isOpen={isDestinationModalOpen}
        onClose={() => setIsDestinationModalOpen(false)}
        myLocation={myLocation}
        onStartNavigation={handleStartNavigation}
        onPickOnMap={() => {}}
      />

      {/* Cruizr Clone Feature: Automated Crash Detection Countdown Modal */}
      <CrashModal
        isOpen={isCrashModalOpen}
        crashData={crashData}
        onCancel={handleCancelCrash}
        onBroadcastSOS={handleBroadcastCrashSOS}
      />

      {/* Cruizr Clone Feature: 1-Tap Squad Invite & QR Code Modal */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        roomCode={userProfile?.roomCode}
      />
    </div>
  );
}
