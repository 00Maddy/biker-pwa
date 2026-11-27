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
import { PeerSyncService } from './services/peerSync';
import { soundPlayer } from './utils/audioAlert';
import { wakeLockManager } from './utils/wakeLock';
import { speedMpsToKmh, calculateDistanceMeters, formatDistance } from './utils/geo';
import { tripLogger } from './utils/tripLogger';
import { getBatteryStatus } from './utils/battery';
import { fetchCurrentWeather } from './utils/weather';
import { HelmetVoiceCommander } from './utils/speechCommands';
import { HeadsetButtonManager } from './utils/mediaButtons';
import { AlertCircle, Mic } from 'lucide-react';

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
  const [tripStats, setTripStats] = useState(tripLogger.getStats());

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
      } else if (action === 'PLAY_PAUSE') {
        soundPlayer.playRegroup();
        peerSyncRef.current?.broadcastSignal('REGROUP', 'Headset button: Regroup');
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
          } else if (cmd === 'REGROUP') {
            soundPlayer.playRegroup();
            sync?.broadcastSignal('REGROUP', 'Voice: Regroup / Pull over safely');
          } else if (cmd === 'BREAK') {
            soundPlayer.playBreak();
            sync?.broadcastSignal('BREAK', 'Voice: Chai break requested');
          } else if (cmd === 'SOS') {
            soundPlayer.playSOS();
            sync?.broadcastSignal('SOS', 'Voice: CRITICAL EMERGENCY SOS!');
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
      <JoinModal
        initialRoom={initialRoomFromUrl}
        initialRole={initialRoleFromUrl}
        onJoin={handleJoinSquad}
      />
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
        isGloveModeOpen={isGloveModeOpen}
        onToggleGloveMode={() => setIsGloveModeOpen(!isGloveModeOpen)}
        isVoiceCommandsActive={isVoiceCommandsActive}
        onToggleVoiceCommands={handleToggleVoiceCommands}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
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

      {/* PWA Install Banner */}
      {installPrompt && (
        <div className="bg-tactical text-black text-xs font-bold px-4 py-1.5 flex items-center justify-between z-[700]">
          <span>📲 Install MotoSquad to your home screen</span>
          <button
            onClick={handleInstallApp}
            className="px-2.5 py-1 bg-black text-white rounded-lg text-[10px] uppercase font-black"
          >
            Install
          </button>
        </div>
      )}

      {/* Main Map Canvas */}
      <MapComponent
        myLocation={myLocation}
        riders={riders}
        speakingRiders={speakingRiders}
        gpxRoute={gpxRoute}
        followMode={followMode}
        setFollowMode={setFollowMode}
        onOpenRoster={() => setIsRosterOpen(true)}
      />

      {/* Full-Screen Glove Swipe Overlay (Knuckle Friendly) */}
      <GloveSwipeOverlay
        isOpen={isGloveModeOpen}
        onClose={() => setIsGloveModeOpen(false)}
        onAction={(type, note) => {
          peerSyncRef.current?.broadcastSignal(type, note);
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
    </div>
  );
}
