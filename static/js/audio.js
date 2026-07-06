/* ==========================================================================
   LAVENDER LO-FI - PROCEDURAL AUDIO SYNTHESIZER
   Using Web Audio API to generate lo-fi beats, warm chords, and ambient mixes.
   ========================================================================== */

class LoFiAudioEngine {
    constructor() {
        this.ctx = null;
        this.isPlaying = false;
        this.masterVolume = 0.5;
        
        // Track list definitions (Procedural chord structures, BPMs, and instruments)
        this.playlist = {
            "study": { title: "Late Night Focus", artist: "Lavender Synth", bpm: 72, scale: ["C3", "E3", "G3", "B3", "D4"], chords: [["C3", "E3", "G3", "B3"], ["A2", "C3", "E3", "G3"], ["D3", "F3", "A3", "C4"], ["G2", "B2", "D3", "F3"]] },
            "rainy-night": { title: "Mist in the Window", artist: "Mellow Rhodes", bpm: 68, scale: ["F3", "Ab3", "C4", "Eb4"], chords: [["F3", "Ab3", "C4", "Eb4"], ["Db3", "F3", "Ab3", "C4"], ["Bb2", "Db3", "F3", "Ab3"], ["C3", "E3", "G3", "Bb3"]] },
            "chill-beats": { title: "Subway Dreaming", artist: "Lo-Fi Collective", bpm: 80, scale: ["G3", "B3", "D4", "F#4"], chords: [["G3", "B3", "D4", "F#4"], ["E3", "G3", "B3", "D4"], ["C3", "E3", "G3", "B3"], ["D3", "F#3", "A3", "C4"]] },
            "piano": { title: "Melancholy Keynotes", artist: "Ambient Ivory", bpm: 64, scale: ["A2", "C3", "E3", "G3"], chords: [["A2", "C3", "E3", "G3"], ["F2", "A2", "C3", "E3"], ["C3", "E3", "G3", "B3"], ["G2", "B2", "D3", "F3"]] },
            "jazz": { title: "Coffee House Cafe", artist: "Satin Chords", bpm: 75, scale: ["D3", "F3", "A3", "C4", "E4"], chords: [["D3", "F3", "A3", "C4"], ["G2", "B2", "D3", "F3"], ["C3", "E3", "G3", "B3"], ["A2", "C#3", "E3", "G3"]] },
            "coffeeshop": { title: "Espresso & Raindrops", artist: "Steam Mug", bpm: 70, scale: ["Bb2", "D3", "F3", "A3"], chords: [["Bb2", "D3", "F3", "A3"], ["Gm2", "Bb2", "D3", "F3"], ["Cm3", "Eb3", "G3", "Bb3"], ["F2", "A2", "D3", "Eb3"]] },
            "sleep": { title: "Slumber Skies", artist: "Dream Weaver", bpm: 60, scale: ["C3", "Eb3", "G3", "Bb3"], chords: [["C3", "Eb3", "G3", "Bb3"], ["Ab2", "C3", "Eb3", "G3"], ["Fm2", "Ab2", "C3", "Eb3"], ["G2", "B2", "D3", "F3"]] },
            "nature": { title: "Forest Sunbeams", artist: "Sage Echoes", bpm: 66, scale: ["E3", "G#3", "B3", "D#4"], chords: [["E3", "G#3", "B3", "D#4"], ["C#3", "E3", "G#3", "B3"], ["A2", "C#3", "E3", "G#3"], ["B2", "D#3", "F#3", "A3"]] },
            "calm-guitar": { title: "Nostalgic Strings", artist: "Dusty Pick", bpm: 74, scale: ["G2", "C3", "E3", "G3"], chords: [["C3", "E3", "G3", "C4"], ["G2", "B2", "D3", "G3"], ["A2", "C3", "E3", "A3"], ["F2", "A2", "C3", "F3"]] },
            "ambient": { title: "Cosmic Lavender", artist: "Aether Waves", bpm: 55, scale: ["D3", "A3", "C4", "E4"], chords: [["D3", "F3", "A3", "C4"], ["Am2", "C3", "E3", "A3"], ["G2", "B2", "D3", "G3"], ["C3", "E3", "G3", "C4"]] }
        };
        
        this.currentCategory = "study";
        this.shuffledKeys = Object.keys(this.playlist);
        this.playlistIndex = 0;
        this.isShuffle = false;
        this.isLoop = false;
        this.isMute = false;
        
        // Timer schedulers
        this.schedulerIntervalId = null;
        this.visualizerIntervalId = null;
        
        // Web Audio Nodes
        this.masterGain = null;
        this.playerGain = null;
        this.vinylGain = null;
        this.analyser = null;
        
        // Track stats
        this.songProgress = 0;
        this.songDuration = 150; // default 2.5 min
        
        // Audio buffers/noise sources for ambient sounds
        this.ambientNodes = {};
        this.ambientVolumes = {};
        
        // Initialize default volumes
        Object.keys(this.playlist).forEach(key => {
            this.ambientVolumes[key] = 0.0; // default muted
        });
        
        // Midi Frequencies map
        this.noteFreqs = {
            "A2": 110.00, "Bb2": 116.54, "B2": 123.47, "C3": 130.81, "C#3": 138.59, "D3": 146.83, "Eb3": 155.56, "E3": 164.81, "F3": 174.61, "F#3": 185.00, "G2": 98.00, "G3": 196.00, "G#3": 207.65, "Ab2": 103.83, "Ab3": 207.65, "A3": 220.00, "Bb3": 233.08, "B3": 246.94, "C4": 261.63, "C#4": 277.18, "D4": 293.66, "Eb4": 311.13, "E4": 329.63, "F4": 349.23, "F#4": 369.99, "G4": 392.00, "G#4": 415.30, "A4": 440.00
        };

        // Keyboard typing queue
        this.activeKeys = 0;
    }

    init() {
        if (this.ctx) return;
        
        // Initialize AudioContext
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
        
        // Master analyser for equalizer visualization
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 32;
        
        // Master Gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
        
        // Music Player Gain Node
        this.playerGain = this.ctx.createGain();
        this.playerGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
        
        // Routing
        this.playerGain.connect(this.analyser);
        this.analyser.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        
        // Start procedural vinyl crackle as base lo-fi texture
        this.setupVinylCrackle();
        
        // Setup Ambient Loops generators
        this.setupAmbientGenerators();
    }

    setupVinylCrackle() {
        // Procedural vinyl noise using Pink Noise + Clicks
        const bufferSize = 2 * this.ctx.sampleRate;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        
        // Generate Pink Noise approximation
        let b0, b1, b2, b3, b4, b5, b6;
        b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            output[i] *= 0.11; // normalise
            b6 = white * 0.115926;
        }
        
        this.vinylSource = this.ctx.createBufferSource();
        this.vinylSource.buffer = noiseBuffer;
        this.vinylSource.loop = true;
        
        // Filter to make vinyl warm (lowpass at 400Hz)
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(400, this.ctx.currentTime);
        
        this.vinylGain = this.ctx.createGain();
        this.vinylGain.gain.setValueAtTime(0.04, this.ctx.currentTime); // low ambient volume
        
        this.vinylSource.connect(filter);
        filter.connect(this.vinylGain);
        this.vinylGain.connect(this.analyser);
        
        this.vinylSource.start(0);
        
        // Schedule random pops/cracks
        this.scheduleVinylPops();
    }

    scheduleVinylPops() {
        if (!this.isPlaying) return;
        
        const delay = Math.random() * 4000 + 1000; // random clicks every 1-5 seconds
        setTimeout(() => {
            if (this.isPlaying) {
                this.triggerVinylPop();
                this.scheduleVinylPops();
            }
        }, delay);
    }

    triggerVinylPop() {
        if (!this.ctx) return;
        // Trigger a tiny click noise
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(100 + Math.random() * 800, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.02, this.ctx.currentTime + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.03);
        
        osc.connect(gain);
        gain.connect(this.analyser);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    }

    /* --------------------------------------------------------------------------
       Ambient Sound Synthesizers (Procedural generators using noise & LFOs)
       -------------------------------------------------------------------------- */
    setupAmbientGenerators() {
        // Rain Synth (Lowpass Pink Noise with slight gain wave modulation)
        this.setupPinkNoiseSource("rain", 800, 0.2);
        // Wind Synth (Bandpass White Noise with cutoff sweep)
        this.setupWindSynth();
        // Ocean Synth (Pink Noise with deep 6-sec swell gain envelope)
        this.setupOceanSynth();
        // Fireplace (Low rumble + random snapping clicks)
        this.setupFireplaceSynth();
        // Coffee Shop Hum (Low overlapping frequencies)
        this.setupCoffeeShopSynth();
        // Fan Hum (Steady low detuned oscillators)
        this.setupFanSynth();
    }

    setupPinkNoiseSource(name, lpFreq, defaultGain) {
        const bufferSize = 4 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(lpFreq, this.ctx.currentTime);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0, this.ctx.currentTime); // start silent
        
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        
        source.start(0);
        
        this.ambientNodes[name] = { source, filter, gain, defaultGain };
    }

    setupWindSynth() {
        // Wind uses white noise with a moving bandpass filter
        const bufferSize = 4 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.setValueAtTime(2.0, this.ctx.currentTime);
        filter.frequency.setValueAtTime(300, this.ctx.currentTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0, this.ctx.currentTime);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(0);

        // Wind gusting LFO
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(0.08, this.ctx.currentTime); // very slow swell
        
        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(150, this.ctx.currentTime); // modulate frequency by +/- 150Hz
        
        osc.connect(oscGain);
        oscGain.connect(filter.frequency);
        osc.start();

        this.ambientNodes["wind"] = { source, filter, gain, defaultGain: 0.15, lfo: osc };
    }

    setupOceanSynth() {
        // Ocean swell is generated similarly to rain but with a slow gain cycle LFO
        const bufferSize = 4 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(250, this.ctx.currentTime);

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.0, this.ctx.currentTime);

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);

        // Modulate gain for 6-sec waves swell
        const lfo = this.ctx.createOscillator();
        lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // 8 second cycle
        
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        
        lfo.connect(lfoGain);
        // Connect to filter frequency for swell brightness modulation
        lfoGain.connect(filter.frequency);
        lfo.start();

        this.ambientNodes["ocean"] = { source, filter, gain: gainNode, defaultGain: 0.25, lfo };
    }

    setupFireplaceSynth() {
        // Fireplace is low rumbling pink noise + random pop clicks
        const bufferSize = 2 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(80, this.ctx.currentTime); // low rumble

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.0, this.ctx.currentTime);

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);

        this.ambientNodes["fireplace"] = { source, filter, gain: gainNode, defaultGain: 0.3 };
        
        // Loop for fireplace crackling
        this.scheduleFireplaceCrackles();
    }

    scheduleFireplaceCrackles() {
        if (!this.ctx) return;
        const delay = Math.random() * 600 + 50; // rapid pops
        setTimeout(() => {
            const fireVolume = this.ambientVolumes["fireplace"] || 0;
            if (this.isPlaying && fireVolume > 0) {
                this.triggerFireCrackle(fireVolume);
            }
            this.scheduleFireplaceCrackles();
        }, delay);
    }

    triggerFireCrackle(vol) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(1200 + Math.random() * 2000, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.015 * vol, this.ctx.currentTime + 0.001);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.015);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.02);
    }

    setupCoffeeShopSynth() {
        // Coffee shop utilizes a low detuned hum
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc1.frequency.setValueAtTime(90, this.ctx.currentTime);
        osc2.frequency.setValueAtTime(93, this.ctx.currentTime);
        
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(200, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.0, this.ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start();
        osc2.start();

        this.ambientNodes["coffeeshop"] = { source: [osc1, osc2], filter, gain, defaultGain: 0.15 };
    }

    setupFanSynth() {
        // Fan is simple overlapping low oscillators
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc1.frequency.setValueAtTime(60, this.ctx.currentTime);
        osc2.frequency.setValueAtTime(60.5, this.ctx.currentTime); // detune
        
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(100, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.0, this.ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc1.start();
        osc2.start();

        this.ambientNodes["fan"] = { source: [osc1, osc2], filter, gain, defaultGain: 0.2 };
    }

    // Dynamic procedural triggers
    triggerThunder() {
        if (!this.ctx || !this.isPlaying) return;
        
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        
        // Lowpass white noise rumble
        const bufferSize = 3 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
        
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(70, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 2.5);
        
        const vol = this.ambientVolumes["thunder"] || 0;
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.3 * vol, this.ctx.currentTime + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 3.0);
        
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        
        source.start();
        source.stop(this.ctx.currentTime + 3.2);
    }

    triggerBirdChirp() {
        if (!this.ctx || !this.isPlaying) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = "sine";
        const startFreq = 1800 + Math.random() * 500;
        osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(startFreq + 300, this.ctx.currentTime + 0.15);
        
        const vol = this.ambientVolumes["birds"] || 0;
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.04 * vol, this.ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.18);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    }

    triggerASMRKeyClick() {
        if (!this.ctx || !this.isPlaying) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        // A click sounds like a high bandpassed pulse
        osc.type = "triangle";
        osc.frequency.setValueAtTime(600 + Math.random() * 300, this.ctx.currentTime);
        
        const vol = this.ambientVolumes["typing"] || 0;
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.05 * vol, this.ctx.currentTime + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.04);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    }

    // Start background trigger loops
    startTriggerLoops() {
        // Birds loop (random chirping in forest/birds mode)
        const checkBirds = () => {
            const birdVolume = this.ambientVolumes["birds"] || 0;
            if (this.isPlaying && birdVolume > 0 && Math.random() > 0.4) {
                this.triggerBirdChirp();
                if (Math.random() > 0.6) setTimeout(() => this.triggerBirdChirp(), 150);
            }
            setTimeout(checkBirds, Math.random() * 6000 + 2000);
        };
        checkBirds();

        // Thunder loop
        const checkThunder = () => {
            const thunderVolume = this.ambientVolumes["thunder"] || 0;
            if (this.isPlaying && thunderVolume > 0 && Math.random() > 0.5) {
                this.triggerThunder();
            }
            setTimeout(checkThunder, Math.random() * 15000 + 8000);
        };
        checkThunder();
    }

    /* --------------------------------------------------------------------------
       Procedural Track Rhythm & Chords Scheduler (The core Lo-Fi Synth Engine)
       -------------------------------------------------------------------------- */
    playTrack(category) {
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        
        this.currentCategory = category;
        const track = this.playlist[category];
        
        // Setup visual elements
        document.getElementById("player-title").innerText = track.title;
        document.getElementById("player-artist").innerText = track.artist;
        
        this.isPlaying = true;
        
        // Clear old loops if running
        this.stopScheduler();
        
        // Start scheduler loop
        this.bpm = track.bpm;
        this.beatDuration = 60 / this.bpm;
        this.currentBeat = 0;
        this.chordIndex = 0;
        
        this.startScheduler();
        this.startProgressTracker();
        this.startTriggerLoops();
        
        // Visualizer bar animation
        document.getElementById("album-art").classList.add("playing");
        document.getElementById("equalizer").classList.add("playing");
        document.getElementById("btn-play-pause").innerHTML = '<i class="fa-solid fa-pause"></i>';
    }

    pauseTrack() {
        this.isPlaying = false;
        this.stopScheduler();
        if (this.visualizerIntervalId) clearInterval(this.visualizerIntervalId);
        
        document.getElementById("album-art").classList.remove("playing");
        document.getElementById("equalizer").classList.remove("playing");
        document.getElementById("btn-play-pause").innerHTML = '<i class="fa-solid fa-play"></i>';
    }

    stopScheduler() {
        if (this.schedulerIntervalId) {
            clearInterval(this.schedulerIntervalId);
            this.schedulerIntervalId = null;
        }
    }

    startScheduler() {
        // Schedule beats ahead of time
        const scheduleAheadTime = 0.1;
        let nextNoteTime = this.ctx.currentTime;
        
        const scheduleNextNote = () => {
            while (nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
                this.scheduleBeat(this.currentBeat, nextNoteTime);
                nextNoteTime += this.beatDuration / 2; // eighth notes
                this.currentBeat = (this.currentBeat + 1) % 16;
            }
        };
        
        this.schedulerIntervalId = setInterval(scheduleNextNote, 25);
    }

    scheduleBeat(beat, time) {
        const track = this.playlist[this.currentCategory];
        
        // 1. Play Rhodes chord progression on Beat 0 and Beat 8 (every 4 quarter beats)
        if (beat === 0) {
            const chords = track.chords;
            this.chordIndex = (this.chordIndex + 1) % chords.length;
            this.playChord(chords[this.chordIndex], time, this.beatDuration * 4);
        }
        
        // 2. Play Lo-Fi Drum beats pattern
        // Beat indices (0 to 15 representing 8th notes)
        // 0: Kick, 4: Snare, 8: Kick, 12: Snare
        if (this.currentCategory !== "sleep" && this.currentCategory !== "ambient" && this.currentCategory !== "piano") {
            // Kick Drum schedule
            if (beat === 0 || beat === 6 || beat === 8 || beat === 14) {
                this.triggerKick(time);
            }
            // Snare Drum schedule (muffled, soft)
            if (beat === 4 || beat === 12) {
                this.triggerSnare(time);
            }
            // Hi-Hat schedule (soft click, randomized accenting)
            if (beat % 2 === 0) {
                const accent = (beat % 4 === 0) ? 0.015 : 0.008;
                this.triggerHihat(time, accent);
            }
        }
    }

    playChord(notes, time, duration) {
        // Synthesizes a warm E-Piano Rhodes sound
        notes.forEach(noteName => {
            const freq = this.noteFreqs[noteName];
            if (!freq) return;
            
            // Core warm sound: Sine + Triangle filtered
            const oscSine = this.ctx.createOscillator();
            const oscTri = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const noteGain = this.ctx.createGain();
            
            oscSine.type = "sine";
            oscSine.frequency.setValueAtTime(freq, time);
            
            oscTri.type = "triangle";
            oscTri.frequency.setValueAtTime(freq, time);
            
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(700, time); // warm low-pass filter
            
            noteGain.gain.setValueAtTime(0, time);
            noteGain.gain.linearRampToValueAtTime(0.08, time + 0.1);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, time + duration - 0.1);
            
            // Add Tremolo Modulation (LFO)
            const tremolo = this.ctx.createOscillator();
            tremolo.frequency.setValueAtTime(3 + Math.random() * 2, time); // 3-5Hz tremolo
            const tremoloGain = this.ctx.createGain();
            tremoloGain.gain.setValueAtTime(0.02, time);
            
            tremolo.connect(tremoloGain);
            tremoloGain.connect(noteGain.gain);
            
            oscSine.connect(filter);
            oscTri.connect(filter);
            filter.connect(noteGain);
            noteGain.connect(this.playerGain);
            
            oscSine.start(time);
            oscTri.start(time);
            tremolo.start(time);
            
            oscSine.stop(time + duration);
            oscTri.stop(time + duration);
            tremolo.stop(time + duration);
        });
    }

    triggerKick(time) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.frequency.setValueAtTime(120, time);
        osc.frequency.exponentialRampToValueAtTime(45, time + 0.1);
        
        gain.gain.setValueAtTime(0.25, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);
        
        osc.connect(gain);
        gain.connect(this.playerGain);
        osc.start(time);
        osc.stop(time + 0.2);
    }

    triggerSnare(time) {
        // Muffled, soft lo-fi snare using pink-filtered noise burst
        const bufferSize = 0.25 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1000, time);
        filter.Q.setValueAtTime(1.5, time);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.06, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
        
        noiseNode.connect(filter);
        filter.connect(gain);
        gain.connect(this.playerGain);
        
        noiseNode.start(time);
        noiseNode.stop(time + 0.25);
    }

    triggerHihat(time, vol) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(8000 + Math.random() * 2000, time);
        
        filter.type = "highpass";
        filter.frequency.setValueAtTime(7000, time);
        
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.playerGain);
        
        osc.start(time);
        osc.stop(time + 0.05);
    }

    /* --------------------------------------------------------------------------
       Player Controls API
       -------------------------------------------------------------------------- */
    setMasterVolume(vol) {
        this.masterVolume = vol / 100;
        if (this.masterGain) {
            this.masterGain.gain.setValueAtTime(this.isMute ? 0.0 : this.masterVolume, this.ctx.currentTime);
        }
    }

    toggleMute() {
        this.isMute = !this.isMute;
        if (this.masterGain) {
            this.masterGain.gain.setValueAtTime(this.isMute ? 0.0 : this.masterVolume, this.ctx.currentTime);
        }
        return this.isMute;
    }

    setAmbientVolume(sound, val) {
        this.init();
        const node = this.ambientNodes[sound];
        if (node) {
            const vol = val / 100;
            this.ambientVolumes[sound] = vol;
            
            // Check if toggle switch is active
            const checked = this.getAmbientToggleState(sound);
            if (checked) {
                node.gain.gain.linearRampToValueAtTime(vol * node.defaultGain, this.ctx.currentTime + 0.1);
            }
        }
    }

    toggleAmbient(sound, active) {
        this.init();
        const node = this.ambientNodes[sound];
        if (node) {
            const vol = active ? (this.ambientVolumes[sound] || 0.3) : 0.0;
            node.gain.gain.linearRampToValueAtTime(vol * node.defaultGain, this.ctx.currentTime + 0.2);
        }
    }

    getAmbientToggleState(sound) {
        // Return toggle checked state from mixer checkboxes
        const checkbox = document.querySelector(`.ambient-toggle[data-sound="${sound}"]`);
        return checkbox ? checkbox.checked : false;
    }

    // Playlist Schedulers
    nextSong() {
        const keys = Object.keys(this.playlist);
        let idx = keys.indexOf(this.currentCategory);
        idx = (idx + 1) % keys.length;
        this.playTrack(keys[idx]);
    }

    prevSong() {
        const keys = Object.keys(this.playlist);
        let idx = keys.indexOf(this.currentCategory);
        idx = (idx - 1 + keys.length) % keys.length;
        this.playTrack(keys[idx]);
    }

    startProgressTracker() {
        // Simple progress bar simulator running inside client side
        this.songProgress = 0;
        if (this.progressInterval) clearInterval(this.progressInterval);
        
        this.progressInterval = setInterval(() => {
            if (this.isPlaying) {
                this.songProgress++;
                const percent = (this.songProgress / this.songDuration) * 100;
                
                // Update elements
                const progressFill = document.getElementById("progress-fill");
                const currentTime = document.getElementById("current-time");
                
                if (progressFill) progressFill.style.width = percent + "%";
                if (currentTime) {
                    const min = Math.floor(this.songProgress / 60);
                    const sec = this.songProgress % 60;
                    currentTime.innerText = `${min}:${sec < 10 ? '0' : ''}${sec}`;
                }
                
                if (this.songProgress >= this.songDuration) {
                    if (this.isLoop) {
                        this.playTrack(this.currentCategory); // replay
                    } else {
                        this.nextSong(); // auto next
                    }
                }
            }
        }, 1000);
    }
}

// Instantiate Global Audio Engine
const lofiAudio = new LoFiAudioEngine();
