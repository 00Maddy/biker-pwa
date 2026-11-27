# 🏍️ MotoSquad - Private Biker Companion PWA

A lightweight, high-contrast, handlebar-friendly Progressive Web App designed specifically for group bike trips. Built for 3 friends to stay connected with real-time GPS tracking, relative distance indicators, glove-friendly emergency signals, live WebRTC group voice intercom, Google Maps/Satellite layers, and **hands-free glove solutions**.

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

- **High-Definition Google Maps & Satellite**: Google Roads, Google Satellite Hybrid, Google Terrain, and Tactical Dark modes.
- **WebRTC Voice Intercom**: Hands-Free Open Mic and PTT modes with wind suppression and speaking indicators.
- **In-App Route Planner (Iframe)**: Interactive BRouter / GPX.studio planner embedded directly inside the app.
- **Separation Alert ("Left Behind" Warning)**: Audio chimes when any rider is >1 km away.
- **Squad Battery & ICE Card**: Live battery % and offline medical/bike registration card with 1-tap call button.
- **Day Trip Logger**: Odometer, moving time, and 1-tap GPX export.

---

## 🚀 How to Run Locally

```bash
cd biker-pwa
npm run dev -- --host
```
Open the network URL shown in your terminal (e.g. `http://192.168.1.X:3000`) on your phone.
