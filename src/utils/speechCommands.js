// Helmet Hands-Free Voice Commands Engine with Audio Feedback & Auto-Restart
export class HelmetVoiceCommander {
  constructor(onCommandRecognized, onStatusChange) {
    this.onCommand = onCommandRecognized; // (commandType, phrase) => void
    this.onStatusChange = onStatusChange; // (status, lastHeard) => void
    this.recognition = null;
    this.isListening = false;
    this.shouldRestart = false;
    this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  }

  speakFeedback(text) {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.1; // crisp and quick for riding
        u.pitch = 1.0;
        u.volume = 1.0;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
  }

  start(announce = true) {
    if (!this.isSupported) {
      this.onStatusChange?.('UNSUPPORTED', '');
      return false;
    }

    if (this.isListening) return true;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRec();
    this.recognition.continuous = true;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isListening = true;
      this.onStatusChange?.('LISTENING', '');
      if (announce) {
        this.speakFeedback('Voice commands active. You can speak anytime.');
      }
    };

    this.recognition.onresult = (event) => {
      const results = event.results;
      const lastResult = results[results.length - 1];
      if (lastResult.isFinal) {
        const transcript = lastResult[0].transcript.trim().toLowerCase();
        this.parseCommand(transcript);
      }
    };

    this.recognition.onerror = (err) => {
      if (err.error !== 'no-speech' && err.error !== 'aborted') {
        console.warn('Voice command notice:', err.error);
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      // Auto-restart continuous listening in background
      if (this.shouldRestart) {
        setTimeout(() => {
          if (this.shouldRestart) {
            try {
              this.recognition?.start();
            } catch (e) {}
          }
        }, 300);
      } else {
        this.onStatusChange?.('STOPPED', '');
      }
    };

    this.shouldRestart = true;
    try {
      this.recognition.start();
      return true;
    } catch (e) {
      console.warn('Speech start error:', e);
      return false;
    }
  }

  parseCommand(phrase) {
    this.onStatusChange?.('HEARD', phrase);

    if (navigator.vibrate) {
      navigator.vibrate([80, 40, 80]);
    }

    if (phrase.includes('fuel') || phrase.includes('petrol') || phrase.includes('gas')) {
      this.speakFeedback('Fuel alert sent');
      this.onCommand?.('FUEL', phrase);
    } else if (phrase.includes('regroup') || phrase.includes('pull over') || phrase.includes('stop')) {
      this.speakFeedback('Regroup signal sent');
      this.onCommand?.('REGROUP', phrase);
    } else if (phrase.includes('break') || phrase.includes('chai') || phrase.includes('tea') || phrase.includes('coffee')) {
      this.speakFeedback('Chai break requested');
      this.onCommand?.('BREAK', phrase);
    } else if (phrase.includes('sos') || phrase.includes('emergency') || phrase.includes('help')) {
      this.speakFeedback('Emergency SOS broadcasted');
      this.onCommand?.('SOS', phrase);
    } else if (phrase.includes('unmute') || phrase.includes('mic on')) {
      this.speakFeedback('Microphone live');
      this.onCommand?.('UNMUTE', phrase);
    } else if (phrase.includes('mute') || phrase.includes('mic off')) {
      this.speakFeedback('Microphone muted');
      this.onCommand?.('MUTE', phrase);
    } else if (phrase.includes('center') || phrase.includes('recenter') || phrase.includes('my bike')) {
      this.speakFeedback('Map centered');
      this.onCommand?.('CENTER_MAP', phrase);
    }
  }

  stop() {
    this.shouldRestart = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.recognition = null;
    }
    this.isListening = false;
    this.onStatusChange?.('STOPPED', '');
  }
}
