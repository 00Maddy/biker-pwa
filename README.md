# 🏍️ Bikerwala - Private Biker Companion PWA

A lightweight, high-contrast, handlebar-friendly Progressive Web App designed specifically for motorcycle group tours and riding clubs. Built for squads of any size (unlimited riders) to stay connected with real-time GPS tracking, relative distance indicators, glove-friendly emergency signals, live WebRTC group voice intercom, Google Maps/Satellite layers, live traffic flow, and **hands-free glove solutions**.

> **Current limitations:** Public ride and club discovery, notifications, referrals, achievements and offline map downloads are not connected. Map search covers scheduled convoy rides with coordinates, not arbitrary places. Completed-ride statistics are stored on this device. The feature descriptions below include older functionality that has not been comprehensively verified. SOS alerts may not be delivered and do not contact emergency services; do not rely on the app for emergencies.

New users can complete or skip rider setup after signing in. Returning sessions bypass setup. Profile statistics use locally recorded completed rides and show unavailable values when the necessary data is missing.

Profile privacy choices are not enforced, and push and email notification settings are unavailable. The crash-alert test is a simulation: it sends no convoy alert and makes no phone call.

Garage motorcycles are saved on this device. Brand, model and a four-digit year are required; garage and profile photos must be JPEG, PNG or WebP and no larger than 300 KB. Profile changes report a device-storage error instead of closing the form if they cannot be saved.

The map has a default 2D view and an optional 3D terrain view. 3D requires WebGL and a network connection; it loads OpenStreetMap map tiles and Mapterhorn elevation tiles, so those providers receive the approximate area being viewed. Traffic and 3D buildings are not available in 3D. If 3D cannot start, the app returns to 2D.

The trip planner starts empty. Enter destination and stop coordinates yourself; navigation starts from the current GPS position using the routing provider's standard driving profile. Imported GPX tracks can be saved, exported and shown on the map, but turn-by-turn navigation along them is not supported. Track coordinates, segments, elevation and timestamps, and waypoint names, descriptions and types are retained; other GPX metadata and extensions are not. Fuel calculations use only rider-entered values and are estimates, not safety guarantees. Route weather and elevation profiles are unavailable. Checklist items are initially unchecked. Older saved plans may contain unverified locations and cannot start navigation; recreate them or import a GPX track.

---

## 🧤 Glove-Friendly In-App Solutions (Zero-Touch & Knuckle Swipes)

1. **🗣️ Helmet Voice Commands (100% Hands-Free)**:
   - Speak directly into your helmet Bluetooth mic:
     - *"Fuel"* or *"Need Petrol"* $\rightarrow$ Broadcasts Fuel Stop signal to everyone.
     - *"Regroup"* or *"Pull Over"* $\rightarrow$ Sounds the Regroup Horn on all phones.
     - *"Break"* or *"Chai"* $\rightarrow$ Triggers Chai / Coffee break chime.
     - *"SOS"* or *"Emergency"* $\rightarrow$ Sounds the piercing emergency siren.
     - *"Mute"* or *"Unmute"* $\rightarrow$ Toggles your voice intercom microphone.
     - *"Center"* $\rightarrow$ Recenters map on your bike.
   - Confirmation banner and haptic vibration confirm when your voice command is registered.

2. **🔘 Bluetooth Helmet Headset & Handlebar Button Shortcuts**:
   - Uses `navigator.mediaSession` to intercept physical button clicks from your helmet intercom (Cardo, Sena, generic headset) or handlebar Bluetooth remote:
     - **Next Track Button:** Toggles your microphone (Mute / Unmute).
     - **Previous Track Button:** Sends quick Fuel Stop alert.
     - **Play/Pause Button:** Sounds the Regroup alert.

3. **🧤 Glove Mode Knuckle-Swipe Layer**:
   - Tap the **`🧤`** button on the top dashboard to activate.
   - Replaces tiny buttons with broad, full-screen swipes operable with thick leather gloves or knuckles:
     - **Swipe Right 👉**: ⛽ Need Fuel
     - **Swipe Left 👈**: 🛑 Regroup
     - **Swipe Up 👆**: ☕ Chai / Break
     - **Hold 2 sec anywhere**: 🚨 Emergency SOS with visual progress ring.
   - Triggers physical haptic vibration pulses (`navigator.vibrate`) felt through your handlebar mount.

---

## ⚡ Additional Road Trip Features

- **Home and Map**: The Home sheet shows scheduled rides and shortcuts to plan or join a ride. Map displays and searches scheduled convoy rides with destination coordinates; club discovery and heatmaps are unavailable.
- **🚦 Real-Time Traffic Layer (Google Traffic)**: Live red/orange/green road congestion overlay toggleable with one tap.
- **🔄 In-App Turn-by-Turn Navigation with Auto Re-Routing**: Real-time road routing, maneuver arrows (↱, ↰, 🔄), distance countdowns, audio voice prompts, and automatic off-route detection (>75m deviation triggers instant recalculation).
- **📲 1-Tap Google Maps Handoff**: Deep-link button to launch native Google Maps turn-by-turn navigation for the squad's destination while keeping Bikerwala running in the background.
- **Google 1-Tap & Firebase Authentication**: 1-Tap Google login or email/password with cloud profile sync, verified badges, and motorcycle specs. Includes a safety **Guest / Offline Mode** bypass for zero-reception takeoff.
- **High-Definition Google Maps & Satellite**: Google Roads, Google Satellite Hybrid, Google Terrain, and Tactical Dark modes.
- **WebRTC Voice Intercom**: Hands-Free Open Mic and PTT modes with wind suppression and speaking indicators.
- **In-App Route Planner (Iframe)**: Interactive BRouter / GPX.studio planner embedded directly inside the app.
- **Separation Alert ("Left Behind" Warning)**: Audio chimes when any rider is >1 km away.
- **Squad Battery & ICE Card**: Live battery % and offline medical/bike registration card with 1-tap call button.
- **Day Trip Logger**: Odometer, moving time, and 1-tap GPX export.

---

## 🚦 Live Traffic & Auto Re-Routing (Google Maps-Grade Navigation)

Bikerwala now provides full turn-by-turn navigation with real-time traffic analysis:

1. **🚦 Real-Time Traffic Flow Heatmap**:
   - Tap the **`🚦` (Traffic)** button in the right map dock.
   - Overlays live traffic conditions (**Green** for clear, **Orange** for moderate, **Red** for heavy congestion) on your cockpit map.
2. **🔄 In-App Auto Re-Routing (Off-Route Recalculation)**:
   - When navigation is active, the app monitors your bike's GPS position against the planned road polyline.
   - If you take a wrong turn or deviate **>75 meters** from the planned road, the app automatically announces:
     > *"Off route detected. Recalculating route..."*
   - Fetches a brand-new route from your current GPS position to the destination and updates the cyan path immediately.
3. **Turn-by-Turn Audio & Visual HUD**:
   - Giant high-contrast maneuver arrows (↱ Turn Right, ↰ Turn Left, 🔄 Roundabout, ⬆ Straight).
   - Distance countdown to next turn (e.g. `180 m`) and street name.
   - Helmet voice chime when approaching within 150m of a turn.
4. **🏁 Highway Pit-Stop Presets**:
   - Quick one-tap destination presets: *Nearest Fuel Bunk (~5km)*, *Chai Dhaba (~3km)*, *Scenic Viewpoint (~12km)*, or *Tap Anywhere on Map*.
5. **📲 1-Tap Native Google Maps Handoff**:
   - Tap the **"Maps"** button on the top HUD to launch the native Google Maps app with driving navigation for the active squad destination.

---

## 🔐 Google 1-Tap & Firebase User Management

Bikerwala includes a complete authentication and cloud user profile system:

1. **Google 1-Tap Sign-In**:
   - Quick sign-in with your Google account.
   - Automatically synchronizes your rider name, Google profile picture avatar, and verified badge.
2. **Email & Password Support**:
   - Alternative registration and login tabs for riders without Google accounts.
3. **Rider Motorcycle Profile**:
   - Store bike model (e.g. *Royal Enfield Himalayan 450*, *KTM 390 Adventure*) and emergency contacts synced to Firestore `/users/{uid}`.
4. **Offline & Zero-Reception Safety Bypass**:
   - In case riders are gearing up in remote mountain areas without internet reception, the **"Continue in Guest / Offline Mode"** button ensures riders are **never locked out** of their cockpit or speedometer.

---

## ☁️ Centralized Cloud Data Management (Hybrid Architecture)

Bikerwala implements a **Dual-Layer Hybrid Architecture** combining low-latency P2P mesh with centralized cloud sync:

```
┌─────────────────────────────────────────────────────────────┐
│                    BIKERWALA CLIENT (PWA)                  │
└──────────────┬──────────────────────────────┬───────────────┘
               │ (Sub-second Audio & Radar)   │ (Persistent Telemetry & State)
               ▼                              ▼
     ┌──────────────────┐           ┌──────────────────┐
     │  WebRTC PeerJS   │           │ Central Cloud    │
     │  P2P Mesh Intercom│           │ (Firebase Store) │
     └──────────────────┘           └─────────┬────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
         ┌───────────────────────────┐                 ┌───────────────────────────┐
         │ Realtime Squad Telemetry  │                 │ Multi-Day Trip Archives   │
         │ - Live GPS coordinates    │                 │ - Day 1, 2, 3 ride logs   │
         │ - Fuel/Chai/SOS alerts    │                 │ - Distance, max/avg speed │
         │ - Offline Queue Sync      │                 │ - Full GPX track download │
         └───────────────────────────┘                 └───────────────────────────┘
```

### Why Centralized Cloud?
1. **100% Cellular NAT Traversal**: Strict 4G/5G carrier symmetric NATs can sometimes delay peer-to-peer handshakes. The centralized cloud ensures GPS positions and emergency alerts always sync instantly across all devices.
2. **Offline Mountain Sync (Store & Forward)**: When riding through remote valleys or zero-reception mountain passes, location breadcrumbs and alerts are queued locally. The moment cellular signal resumes, all queued points are flushed to the cloud.
3. **Multi-Day Trip Archives**: Keeps a permanent historical record of every riding day (total km, top speed, moving duration, GPX track download) accessible anytime from the **☁️ Cloud** icon on the top HUD.
4. **Family Live-Tracking**: Squad telemetry in the cloud enables family members or non-riding friends to check squad whereabouts in real-time.

### ⚙️ Connecting Your Free Firebase Cloud (1-Minute Setup)
Bikerwala works out-of-the-box in local offline-first mode. To activate global centralized cloud syncing:
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (100% free Spark tier).
2. Create a **Firestore Database** in test mode.
3. Click **Add App** $\rightarrow$ **Web (</>)** and copy your `apiKey`, `projectId`, and `appId`.
4. In Bikerwala, tap the **☁️ Cloud** button in the dashboard $\rightarrow$ open **Cloud Settings** tab $\rightarrow$ paste the keys $\rightarrow$ tap **Save Firebase Configuration**.
5. All 3 bikes in the room will now automatically sync to the same cloud room!

---

## 🚀 How to Run Locally

```bash
npm run dev -- --host
```
Open the network URL shown in your terminal (e.g. `http://192.168.1.X:3000`) on your phone.
