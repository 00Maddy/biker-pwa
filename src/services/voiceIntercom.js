import { soundPlayer } from '../utils/audioAlert';

// Manages WebRTC 3-Way Voice Mesh and Hands-Free Helmet Intercom
export class VoiceIntercomService {
  constructor(peerInstance, onSpeakingChange, onIntercomStatusChange) {
    this.peer = peerInstance; // PeerJS instance
    this.onSpeakingChange = onSpeakingChange; // (speakingMap) => void
    this.onIntercomStatusChange = onIntercomStatusChange; // (status) => void

    this.localStream = null;
    this.audioCalls = new Map(); // peerId -> MediaConnection
    this.audioElements = new Map(); // peerId -> HTMLAudioElement
    this.isMuted = true;
    this.isPttMode = false; // false = Open Mic Hands-Free, true = Push-To-Talk
    this.audioContext = null;
    this.analyser = null;
    this.vadInterval = null;
    this.isSpeaking = false;
    this.speakingRiders = new Map(); // peerId -> boolean
    this.isActive = false;
  }

  // Initialize microphone and voice processing
  async startIntercom() {
    try {
      this.onIntercomStatusChange?.('REQUESTING_MIC');

      // Request low-latency audio stream optimized for helmet noise & wind
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000
        },
        video: false
      });

      this.localStream = stream;
      // Default to muted until user clicks unmute or speaks in PTT
      this.setMute(true, false);

      // Setup VAD (Voice Activity Detection) analyser
      this.setupVAD(stream);

      // Listen for incoming voice calls from other riders
      this.setupIncomingCallHandler();

      this.isActive = true;
      this.onIntercomStatusChange?.('ACTIVE');
      return true;
    } catch (err) {
      console.warn('Microphone access denied or error:', err);
      this.onIntercomStatusChange?.('MIC_ERROR');
      return false;
    }
  }

  // Set up incoming voice call listener
  setupIncomingCallHandler() {
    if (!this.peer) return;

    this.peer.on('call', (incomingCall) => {
      // Answer with our local stream (even if muted)
      incomingCall.answer(this.localStream);

      this.handleCallStream(incomingCall);
    });
  }

  // Call a joined squad member
  callRider(remotePeerId) {
    if (!this.peer || !this.localStream || this.audioCalls.has(remotePeerId)) return;

    try {
      const call = this.peer.call(remotePeerId, this.localStream);
      this.audioCalls.set(remotePeerId, call);
      this.handleCallStream(call);
    } catch (err) {
      console.warn('Voice call initiation error:', err);
    }
  }

  handleCallStream(call) {
    const remotePeerId = call.peer;
    this.audioCalls.set(remotePeerId, call);

    call.on('stream', (remoteStream) => {
      // Create or update dedicated audio element for this rider
      let audio = this.audioElements.get(remotePeerId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audio.playsInline = true;
        this.audioElements.set(remotePeerId, audio);
      }
      audio.srcObject = remoteStream;
      audio.play().catch((e) => console.log('Audio autoplay resume note:', e));
    });

    call.on('close', () => {
      this.cleanupRider(remotePeerId);
    });

    call.on('error', (err) => {
      console.warn('Voice call error with peer:', remotePeerId, err);
      this.cleanupRider(remotePeerId);
    });
  }

  // Setup Voice Activity Detection to highlight when speaking
  setupVAD(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      this.vadInterval = setInterval(() => {
        if (!this.localStream || this.isMuted) {
          if (this.isSpeaking) {
            this.isSpeaking = false;
            this.notifySpeaking(this.peer?.id, false);
          }
          return;
        }

        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;

        // Threshold for human speech vs quiet helmet wind
        const speakingNow = avg > 28;
        if (speakingNow !== this.isSpeaking) {
          this.isSpeaking = speakingNow;
          this.notifySpeaking(this.peer?.id, speakingNow);
        }
      }, 150);
    } catch (e) {
      console.warn('VAD setup note:', e);
    }
  }

  // Set Mute state
  setMute(muted, playChirp = true) {
    this.isMuted = muted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }

    if (playChirp) {
      if (muted) {
        soundPlayer.playMicOff();
      } else {
        soundPlayer.playMicOn();
      }
    }

    if (muted && this.isSpeaking) {
      this.isSpeaking = false;
      this.notifySpeaking(this.peer?.id, false);
    }
  }

  toggleMute() {
    this.setMute(!this.isMuted, true);
    return this.isMuted;
  }

  // Push to talk handlers
  startPTT() {
    if (this.isPttMode) {
      this.setMute(false, true);
    }
  }

  stopPTT() {
    if (this.isPttMode) {
      this.setMute(true, true);
    }
  }

  setIntercomMode(isPtt) {
    this.isPttMode = isPtt;
    // If switching to PTT, mute by default
    if (isPtt) {
      this.setMute(true, false);
    }
  }

  // Mark remote rider as speaking
  setRemoteSpeaking(peerId, speaking) {
    this.speakingRiders.set(peerId, speaking);
    this.onSpeakingChange?.(new Map(this.speakingRiders));
  }

  notifySpeaking(peerId, speaking) {
    if (!peerId) return;
    this.speakingRiders.set(peerId, speaking);
    this.onSpeakingChange?.(new Map(this.speakingRiders));
  }

  cleanupRider(peerId) {
    const audio = this.audioElements.get(peerId);
    if (audio) {
      audio.srcObject = null;
      audio.remove();
      this.audioElements.delete(peerId);
    }
    const call = this.audioCalls.get(peerId);
    if (call) {
      call.close();
      this.audioCalls.delete(peerId);
    }
    this.speakingRiders.delete(peerId);
    this.onSpeakingChange?.(new Map(this.speakingRiders));
  }

  destroy() {
    if (this.vadInterval) clearInterval(this.vadInterval);
    if (this.audioContext) this.audioContext.close().catch(() => {});

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }

    this.audioCalls.forEach((call) => call.close());
    this.audioCalls.clear();

    this.audioElements.forEach((audio) => {
      audio.srcObject = null;
      audio.remove();
    });
    this.audioElements.clear();
  }
}
