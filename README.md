# 🏍️ MotoSquad - Private Biker Companion PWA

A lightweight, high-contrast, handlebar-friendly Progressive Web App designed specifically for motorcycle group tours and riding clubs. Built for squads of any size (unlimited riders) to stay connected with real-time GPS tracking, relative distance indicators, glove-friendly emergency signals, live WebRTC group voice intercom, Google Maps/Satellite layers, live traffic flow, and **hands-free glove solutions**.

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

- **🚦 Real-Time Traffic Layer (Google Traffic)**: Live red/orange/green road congestion overlay toggleable with one tap.
- **🔄 In-App Turn-by-Turn Navigation with Auto Re-Routing**: Real-time road routing, maneuver arrows (↱, ↰, 🔄), distance countdowns, audio voice prompts, and automatic off-route detection (>75m deviation triggers instant recalculation).
- **📲 1-Tap Google Maps Handoff**: Deep-link button to launch native Google Maps turn-by-turn navigation for the squad's destination while keeping MotoSquad running in the background.
- **Google 1-Tap & Firebase Authentication**: 1-Tap Google login or email/password with cloud profile sync, verified badges, and motorcycle specs. Includes a safety **Guest / Offline Mode** bypass for zero-reception takeoff.
- **High-Definition Google Maps & Satellite**: Google Roads, Google Satellite Hybrid, Google Terrain, and Tactical Dark modes.
- **WebRTC Voice Intercom**: Hands-Free Open Mic and PTT modes with wind suppression and speaking indicators.
- **In-App Route Planner (Iframe)**: Interactive BRouter / GPX.studio planner embedded directly inside the app.
- **Separation Alert ("Left Behind" Warning)**: Audio chimes when any rider is >1 km away.
- **Squad Battery & ICE Card**: Live battery % and offline medical/bike registration card with 1-tap call button.
- **Day Trip Logger**: Odometer, moving time, and 1-tap GPX export.

---

## 🚦 Live Traffic & Auto Re-Routing (Google Maps-Grade Navigation)

MotoSquad now provides full turn-by-turn navigation with real-time traffic analysis:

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

MotoSquad includes a complete authentication and cloud user profile system:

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

MotoSquad implements a **Dual-Layer Hybrid Architecture** combining low-latency P2P mesh with centralized cloud sync:

```
┌─────────────────────────────────────────────────────────────┐
│                    MOTOSQUAD CLIENT (PWA)                  │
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
MotoSquad works out-of-the-box in local offline-first mode. To activate global centralized cloud syncing:
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (100% free Spark tier).
2. Create a **Firestore Database** in test mode.
3. Click **Add App** $\rightarrow$ **Web (</>)** and copy your `apiKey`, `projectId`, and `appId`.
4. In MotoSquad, tap the **☁️ Cloud** button in the dashboard $\rightarrow$ open **Cloud Settings** tab $\rightarrow$ paste the keys $\rightarrow$ tap **Save Firebase Configuration**.
5. All 3 bikes in the room will now automatically sync to the same cloud room!

---

## 🚀 How to Run Locally

```bash
cd biker-pwa
npm run dev -- --host
```
Open the network URL shown in your terminal (e.g. `http://192.168.1.X:3000`) on your phone.
