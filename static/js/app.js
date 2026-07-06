/* ==========================================================================
   LAVENDER LO-FI - MAIN APP INTERACTIVES
   Coordinates loaders, weather effects, pomodoros, breathing, pets, and settings.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Loading Screen Fader
    const loader = document.getElementById("loading-screen");
    if (loader) {
        setTimeout(() => {
            loader.style.opacity = "0";
            setTimeout(() => loader.style.display = "none", 1000);
        }, 1200);
    }

    // 2. Custom Glowing Cursor & Sparkle Particles
    initCustomCursor();

    // 3. Page Active Navigation Highlight
    highlightActiveNav();

    // Load initial settings from server, then boot components
    fetch('/api/settings')
        .then(res => res.json())
        .then(settings => {
            applySystemSettings(settings);
            
            // Initialize Sub-Modules
            initWeatherAtmospheres(settings);
            initMusicPlayerControls(settings);
            initPomodoroTimer();
            initBreathingExercise();
            initVirtualCompanion();
            initHydrationReminder();
            initQuotesModule();
            initFocusStats();
            initFocusMode();
            initQuickModes();
        })
        .catch(err => {
            console.error("Error fetching settings, loading default configurations:", err);
            initWeatherAtmospheres();
            initMusicPlayerControls();
            initPomodoroTimer();
            initBreathingExercise();
            initVirtualCompanion();
            initHydrationReminder();
            initQuotesModule();
            initFocusStats();
            initFocusMode();
            initQuickModes();
        });
});

/* --------------------------------------------------------------------------
   Custom Cursor & Sparkles
   -------------------------------------------------------------------------- */
function initCustomCursor() {
    const cursor = document.getElementById("custom-cursor");
    const container = document.getElementById("cursor-sparkles");
    if (!cursor) return;

    document.addEventListener("mousemove", (e) => {
        cursor.style.left = e.clientX + "px";
        cursor.style.top = e.clientY + "px";
        
        // Spawn sparkles occasionally
        if (Math.random() < 0.08) {
            spawnSparkle(e.clientX, e.clientY, container);
        }
    });

    // Make cursor expand when hovering hoverable elements
    const hoverables = "button, a, input, select, textarea, .mood-emoji-btn, .switch-slider, .progress-bar-wrap";
    document.addEventListener("mouseover", (e) => {
        if (e.target.closest(hoverables)) {
            cursor.classList.add("hover");
        }
    });
    document.addEventListener("mouseout", (e) => {
        if (e.target.closest(hoverables)) {
            cursor.classList.remove("hover");
        }
    });
}

function spawnSparkle(x, y, container) {
    if (!container) return;
    const sparkle = document.createElement("div");
    sparkle.classList.add("cursor-sparkle");
    
    // Sparkle position
    sparkle.style.left = x + "px";
    sparkle.style.top = y + "px";
    
    // Random angle vectors
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 20 + 5;
    const mx = Math.cos(angle) * distance;
    const my = Math.sin(angle) * distance;
    
    sparkle.style.setProperty("--mx", mx + "px");
    sparkle.style.setProperty("--my", my + "px");
    
    container.appendChild(sparkle);
    
    // Cleanup
    setTimeout(() => sparkle.remove(), 600);
}

/* --------------------------------------------------------------------------
   Navbar Actions & Active States
   -------------------------------------------------------------------------- */
function highlightActiveNav() {
    const path = window.location.pathname;
    const hash = window.location.hash;
    
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    
    if (path === "/journal") {
        if (hash.includes("mood")) {
            document.getElementById("nav-mood")?.classList.add("active");
        } else {
            document.getElementById("nav-journal")?.classList.add("active");
        }
    } else if (path === "/planner") {
        document.getElementById("nav-planner")?.classList.add("active");
    } else if (path === "/settings") {
        if (hash.includes("about")) {
            document.getElementById("nav-about")?.classList.add("active");
        } else {
            document.getElementById("nav-settings")?.classList.add("active");
        }
    } else {
        if (hash.includes("music")) {
            document.getElementById("nav-music")?.classList.add("active");
        } else if (hash.includes("timer")) {
            document.getElementById("nav-timer")?.classList.add("active");
        } else {
            document.getElementById("nav-home")?.classList.add("active");
        }
    }
}

/* --------------------------------------------------------------------------
   Weather & Atmosphere Overlays
   -------------------------------------------------------------------------- */
function initWeatherAtmospheres(settings) {
    const overlay = document.getElementById("weather-overlay-container");
    if (!overlay) return;

    // Attach click listeners to buttons
    document.querySelectorAll(".weather-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".weather-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            const weather = btn.dataset.weather;
            applyWeatherEffect(weather, settings?.rain_intensity || "medium");
        });
    });

    // Boot default weather (rain)
    applyWeatherEffect("rain", settings?.rain_intensity || "medium");
}

function applyWeatherEffect(weather, intensity) {
    const overlay = document.getElementById("weather-overlay-container");
    if (!overlay) return;
    
    // Clear old overlays
    overlay.innerHTML = "";
    document.body.className = document.body.className.replace(/\bweather-\S+/g, '');
    document.body.classList.add("weather-" + weather);

    // Weather adjustments to cozy SVG illustration window moon/sun/clouds
    const svgMoon = document.getElementById("window-moon");
    if (svgMoon) {
        if (weather === "night" || weather === "stars" || weather === "rain" || weather === "snow") {
            svgMoon.setAttribute("fill", "#FFEBAF");
            svgMoon.style.display = "block";
        } else if (weather === "sunny") {
            svgMoon.setAttribute("fill", "#FFD275"); // golden sun
            svgMoon.style.display = "block";
        } else {
            svgMoon.style.display = "none";
        }
    }

    if (weather === "rain") {
        let count = 40;
        if (intensity === "light") count = 20;
        if (intensity === "heavy") count = 80;
        
        for (let i = 0; i < count; i++) {
            const drop = document.createElement("div");
            drop.classList.add("rain-drop");
            drop.style.left = Math.random() * 100 + "vw";
            drop.style.animationDelay = Math.random() * 2 + "s";
            drop.style.setProperty("--fall-dur", (Math.random() * 0.8 + 0.6) + "s");
            overlay.appendChild(drop);
        }
        // Auto check rain mixer switch on home
        const rainMixer = document.querySelector('.ambient-toggle[data-sound="rain"]');
        if (rainMixer && !rainMixer.checked) {
            rainMixer.checked = true;
            rainMixer.dispatchEvent(new Event('change'));
        }
    } else if (weather === "snow") {
        for (let i = 0; i < 30; i++) {
            const flake = document.createElement("div");
            flake.classList.add("snow-flake");
            flake.style.left = Math.random() * 100 + "vw";
            flake.style.width = flake.style.height = (Math.random() * 5 + 3) + "px";
            flake.style.animationDelay = Math.random() * 4 + "s";
            flake.style.setProperty("--fall-dur", (Math.random() * 3 + 4) + "s");
            flake.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
            overlay.appendChild(flake);
        }
    } else if (weather === "sunny") {
        const sun = document.createElement("div");
        sun.classList.add("sunlight-overlay");
        overlay.appendChild(sun);
    } else if (weather === "sakura") {
        for (let i = 0; i < 20; i++) {
            const petal = document.createElement("div");
            petal.classList.add("sakura-petal");
            petal.style.left = Math.random() * 100 + "vw";
            petal.style.animationDelay = Math.random() * 6 + "s";
            petal.style.setProperty("--fall-dur", (Math.random() * 4 + 5) + "s");
            petal.style.setProperty("--drift", (Math.random() * 120 - 60) + "px");
            overlay.appendChild(petal);
        }
    } else if (weather === "leaves") {
        const leafColors = ["#E07A5F", "#F4A261", "#E9C46A", "#D68C45"];
        for (let i = 0; i < 15; i++) {
            const leaf = document.createElement("div");
            leaf.classList.add("autumn-leaf");
            leaf.style.left = Math.random() * 100 + "vw";
            leaf.style.setProperty("--leaf-color", leafColors[Math.floor(Math.random() * leafColors.length)]);
            leaf.style.animationDelay = Math.random() * 6 + "s";
            leaf.style.setProperty("--fall-dur", (Math.random() * 5 + 4) + "s");
            leaf.style.setProperty("--drift", (Math.random() * 100 - 50) + "px");
            overlay.appendChild(leaf);
        }
    } else if (weather === "ocean") {
        const waves = document.createElement("div");
        waves.classList.add("ocean-overlay");
        overlay.appendChild(waves);
        
        const oceanMixer = document.querySelector('.ambient-toggle[data-sound="ocean"]');
        if (oceanMixer && !oceanMixer.checked) {
            oceanMixer.checked = true;
            oceanMixer.dispatchEvent(new Event('change'));
        }
    } else if (weather === "stars") {
        // Sparkle night sky star clusters
        const clouds = document.createElement("div");
        clouds.classList.add("clouds-bg");
        overlay.appendChild(clouds);
    }
}

/* --------------------------------------------------------------------------
   Lo-Fi Music Player controls binding
   -------------------------------------------------------------------------- */
function initMusicPlayerControls(settings) {
    const playBtn = document.getElementById("btn-play-pause");
    if (!playBtn) return;

    const prevBtn = document.getElementById("btn-prev");
    const nextBtn = document.getElementById("btn-next");
    const shuffleBtn = document.getElementById("btn-shuffle");
    const loopBtn = document.getElementById("btn-loop");
    const muteBtn = document.getElementById("btn-mute");
    const musicVol = document.getElementById("music-vol");
    const progressBar = document.getElementById("progress-bar");
    
    // Play button
    playBtn.addEventListener("click", () => {
        if (lofiAudio.isPlaying) {
            lofiAudio.pauseTrack();
        } else {
            lofiAudio.playTrack(lofiAudio.currentCategory);
        }
    });

    prevBtn.addEventListener("click", () => lofiAudio.prevSong());
    nextBtn.addEventListener("click", () => lofiAudio.nextSong());

    shuffleBtn.addEventListener("click", () => {
        lofiAudio.isShuffle = !lofiAudio.isShuffle;
        shuffleBtn.classList.toggle("active", lofiAudio.isShuffle);
    });

    loopBtn.addEventListener("click", () => {
        lofiAudio.isLoop = !lofiAudio.isLoop;
        loopBtn.classList.toggle("active", lofiAudio.isLoop);
    });

    muteBtn.addEventListener("click", () => {
        const isMute = lofiAudio.toggleMute();
        muteBtn.innerHTML = isMute ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
    });

    musicVol.addEventListener("input", (e) => {
        lofiAudio.setMasterVolume(e.target.value);
    });

    // Seek track timeline on bar click
    if (progressBar) {
        progressBar.addEventListener("click", (e) => {
            const rect = progressBar.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const width = rect.width;
            const percent = clickX / width;
            lofiAudio.songProgress = Math.floor(percent * lofiAudio.songDuration);
            lofiAudio.startProgressTracker();
        });
    }

    // Playlist categories click triggers
    document.querySelectorAll(".playlist-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".playlist-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            lofiAudio.playTrack(btn.dataset.category);
        });
    });

    // Sound Mixer sliders & switches
    document.querySelectorAll(".ambient-toggle").forEach(toggle => {
        toggle.addEventListener("change", (e) => {
            const sound = toggle.dataset.sound;
            lofiAudio.toggleAmbient(sound, e.target.checked);
        });
    });

    document.querySelectorAll(".ambient-slider").forEach(slider => {
        slider.addEventListener("input", (e) => {
            const sound = slider.dataset.sound;
            lofiAudio.setAmbientVolume(sound, e.target.value);
        });
    });

    // Bind document typing trigger to play click sound
    document.addEventListener("keydown", (e) => {
        // Avoid triggering noise while user writes inside textual entries
        const node = e.target.nodeName;
        if (node !== "TEXTAREA" && node !== "INPUT") {
            const activeTyping = document.querySelector('.ambient-toggle[data-sound="typing"]');
            if (activeTyping && activeTyping.checked) {
                lofiAudio.triggerASMRKeyClick();
            }
        }
    });
}

/* --------------------------------------------------------------------------
   Pomodoro Timer System
   -------------------------------------------------------------------------- */
let pomodoroInterval = null;
let timerTimeLeft = 25 * 60; // 25 min default
let timerMaxDuration = 25 * 60;
let currentTimerMode = "study"; // study, short-break, long-break, custom

function initPomodoroTimer() {
    const startBtn = document.getElementById("btn-timer-start");
    if (!startBtn) return;

    const pauseBtn = document.getElementById("btn-timer-pause");
    const resetBtn = document.getElementById("btn-timer-reset");
    const customTimeSettings = document.getElementById("custom-timer-setting");
    const applyCustomTime = document.getElementById("apply-custom-time");
    
    // Modes click bindings
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            const mode = btn.dataset.mode;
            currentTimerMode = mode;
            pauseTimer();
            
            if (mode === "study") {
                timerTimeLeft = timerMaxDuration = 25 * 60;
                customTimeSettings.style.display = "none";
                document.getElementById("timer-status").innerText = "Focus Time";
            } else if (mode === "short-break") {
                timerTimeLeft = timerMaxDuration = 5 * 60;
                customTimeSettings.style.display = "none";
                document.getElementById("timer-status").innerText = "Short Break";
            } else if (mode === "long-break") {
                timerTimeLeft = timerMaxDuration = 15 * 60;
                customTimeSettings.style.display = "none";
                document.getElementById("timer-status").innerText = "Long Break";
            } else if (mode === "custom") {
                customTimeSettings.style.display = "block";
                document.getElementById("timer-status").innerText = "Custom Timer";
            }
            updateTimerDisplay();
        });
    });

    applyCustomTime.addEventListener("click", () => {
        const val = parseInt(document.getElementById("custom-time-input").value) || 25;
        timerTimeLeft = timerMaxDuration = val * 60;
        updateTimerDisplay();
    });

    startBtn.addEventListener("click", startTimer);
    pauseBtn.addEventListener("click", pauseTimer);
    resetBtn.addEventListener("click", resetTimer);

    // Initial update
    updateTimerDisplay();
    refreshFocusStatsPanel();
}

function startTimer() {
    lofiAudio.init(); // ensure Web Audio Context starts
    
    document.getElementById("btn-timer-start").style.display = "none";
    document.getElementById("btn-timer-pause").style.display = "inline-block";
    
    if (pomodoroInterval) clearInterval(pomodoroInterval);
    
    pomodoroInterval = setInterval(() => {
        timerTimeLeft--;
        updateTimerDisplay();
        
        if (timerTimeLeft <= 0) {
            clearInterval(pomodoroInterval);
            timerSessionComplete();
        }
    }, 1000);
}

function pauseTimer() {
    clearInterval(pomodoroInterval);
    document.getElementById("btn-timer-start").style.display = "inline-block";
    document.getElementById("btn-timer-pause").style.display = "none";
}

function resetTimer() {
    pauseTimer();
    if (currentTimerMode === "study") timerTimeLeft = 25 * 60;
    else if (currentTimerMode === "short-break") timerTimeLeft = 5 * 60;
    else if (currentTimerMode === "long-break") timerTimeLeft = 15 * 60;
    else {
        const val = parseInt(document.getElementById("custom-time-input").value) || 25;
        timerTimeLeft = val * 60;
    }
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const minutes = Math.floor(timerTimeLeft / 60);
    const seconds = timerTimeLeft % 60;
    const timeText = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    
    // Display in card and browser tab title
    document.getElementById("timer-time-display").innerText = timeText;
    document.title = `${timeText} - Lavender Lo-Fi`;

    // SVG dashoffset calculation
    const progressCircle = document.getElementById("timer-progress");
    if (progressCircle) {
        const totalLength = 628; // stroke-dasharray
        const percentage = timerTimeLeft / timerMaxDuration;
        const offset = totalLength - (percentage * totalLength);
        progressCircle.style.strokeDashoffset = offset;
    }
}

function timerSessionComplete() {
    // 1. Play clean chime sound via Web Audio API
    if (lofiAudio.ctx) {
        const osc = lofiAudio.ctx.createOscillator();
        const gain = lofiAudio.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, lofiAudio.ctx.currentTime); // high clean note
        gain.gain.setValueAtTime(0, lofiAudio.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.1, lofiAudio.ctx.currentTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, lofiAudio.ctx.currentTime + 1.2);
        osc.connect(gain);
        gain.connect(lofiAudio.ctx.destination);
        osc.start();
        osc.stop(lofiAudio.ctx.currentTime + 1.3);
    }
    
    // 2. Trigger browser native notification
    if ("Notification" in window) {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification("Lavender Lo-Fi Sanctuary", {
                    body: currentTimerMode === "study" ? "Amazing work! Focus session finished. Take a breather." : "Break ended! Let's get back to cozy productivity.",
                    icon: "/static/images/logo.png"
                });
            }
        });
    }

    // 3. Post session statistics to the database backend API
    const isStudy = currentTimerMode === "study" || (currentTimerMode === "custom" && timerMaxDuration >= 20 * 60);
    const durationMin = Math.round(timerMaxDuration / 60);
    
    const payload = isStudy ? { "focus_session": true, "duration": durationMin } : { "break_session": true, "duration": durationMin };
    
    fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        refreshFocusStatsPanel(data);
        
        // Auto-switch between study & break
        if (currentTimerMode === "study") {
            // switch to short break
            document.querySelector('[data-mode="short-break"]').click();
        } else {
            // switch to study
            document.querySelector('[data-mode="study"]').click();
        }
        startTimer(); // auto start break or next focus session
    });
}

function refreshFocusStatsPanel(stats = null) {
    const fetchStats = stats ? Promise.resolve(stats) : fetch('/api/stats').then(res => res.json());
    
    fetchStats.then(data => {
        const completedElem = document.getElementById("stats-focus-completed");
        const totalElem = document.getElementById("stats-total-time");
        const longestElem = document.getElementById("stats-longest-session");
        
        if (completedElem) completedElem.innerText = `${data.focus_sessions_today} Sessions`;
        if (totalElem) totalElem.innerText = `Total Focus Time: ${data.focus_time_today} min`;
        if (longestElem) longestElem.innerText = data.longest_session;
        
        // Update bar chart heights
        const week = data.weekly_sessions || {};
        const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
        const ids = ["bar-mon", "bar-tue", "bar-wed", "bar-thu", "bar-fri", "bar-sat", "bar-sun"];
        
        // Find max value in weekly sessions to normalize height scale (percentage-based)
        let maxVal = 0;
        days.forEach(d => { if ((week[d] || 0) > maxVal) maxVal = week[d]; });
        if (maxVal === 0) maxVal = 60; // default height scaling baseline (60 min)
        
        days.forEach((day, idx) => {
            const pillar = document.getElementById(ids[idx]);
            if (pillar) {
                const heightPercent = ((week[day] || 0) / maxVal) * 100;
                pillar.style.height = Math.max(5, heightPercent) + "%";
                pillar.title = `${week[day] || 0} minutes of focus`;
            }
        });
    });
}

/* --------------------------------------------------------------------------
   Breathing Exercise Guide
   -------------------------------------------------------------------------- */
let breathingInterval = null;
let currentBreatheMode = "box"; // box, calm, equal
let breatheCycleState = 0; // 0: inhale, 1: hold, 2: exhale, 3: hold

function initBreathingExercise() {
    const circle = document.getElementById("breathing-circle");
    if (!circle) return;

    // Mode select
    document.querySelectorAll('[data-bmode]').forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll('[data-bmode]').forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentBreatheMode = btn.dataset.bmode;
            stopBreathingCycle();
        });
    });

    circle.addEventListener("click", () => {
        if (breathingInterval) {
            stopBreathingCycle();
        } else {
            startBreathingCycle();
        }
    });
}

function startBreathingCycle() {
    lofiAudio.init(); // ensure Web Audio Context starts
    breatheCycleState = 0;
    runBreatheStep();
}

function stopBreathingCycle() {
    if (breathingInterval) {
        clearTimeout(breathingInterval);
        breathingInterval = null;
    }
    const circle = document.getElementById("breathing-circle");
    const prompt = document.getElementById("breathing-prompt");
    if (circle) {
        circle.style.transform = "scale(1)";
        circle.className = "breathing-circle-inner";
        circle.innerText = "Start";
    }
    if (prompt) prompt.innerText = "Click circle to start";
}

function runBreatheStep() {
    const circle = document.getElementById("breathing-circle");
    const prompt = document.getElementById("breathing-prompt");
    
    if (!circle || !prompt) return;
    
    let duration = 4000;
    
    if (currentBreatheMode === "box") {
        // Box breathing: 4s inhale, 4s hold, 4s exhale, 4s hold
        duration = 4000;
        
        if (breatheCycleState === 0) {
            circle.style.transform = "scale(2.0)";
            circle.style.transition = "transform 4s linear";
            circle.innerText = "Inhale";
            prompt.innerText = "Breathe in deeply...";
        } else if (breatheCycleState === 1) {
            circle.innerText = "Hold";
            prompt.innerText = "Hold your breath...";
        } else if (breatheCycleState === 2) {
            circle.style.transform = "scale(1.0)";
            circle.style.transition = "transform 4s linear";
            circle.innerText = "Exhale";
            prompt.innerText = "Slowly exhale...";
        } else {
            circle.innerText = "Hold";
            prompt.innerText = "Rest and hold...";
        }
        
        breatheCycleState = (breatheCycleState + 1) % 4;
        
    } else if (currentBreatheMode === "calm") {
        // 4-7-8 breathing: 4s inhale, 7s hold, 8s exhale
        if (breatheCycleState === 0) {
            duration = 4000;
            circle.style.transform = "scale(2.0)";
            circle.style.transition = "transform 4s linear";
            circle.innerText = "Inhale";
            prompt.innerText = "Breathe in through nose...";
            breatheCycleState = 1;
        } else if (breatheCycleState === 1) {
            duration = 7000;
            circle.innerText = "Hold";
            prompt.innerText = "Hold your breath...";
            breatheCycleState = 2;
        } else {
            duration = 8000;
            circle.style.transform = "scale(1.0)";
            circle.style.transition = "transform 8s linear";
            circle.innerText = "Exhale";
            prompt.innerText = "Exhale completely via mouth...";
            breatheCycleState = 0;
        }
    } else if (currentBreatheMode === "equal") {
        // Equal breathing: 4s inhale, 4s exhale
        duration = 4000;
        if (breatheCycleState === 0) {
            circle.style.transform = "scale(2.0)";
            circle.style.transition = "transform 4s linear";
            circle.innerText = "Inhale";
            prompt.innerText = "Inhale...";
            breatheCycleState = 2; // skip holds
        } else {
            circle.style.transform = "scale(1.0)";
            circle.style.transition = "transform 4s linear";
            circle.innerText = "Exhale";
            prompt.innerText = "Exhale...";
            breatheCycleState = 0;
        }
    }
    
    // Play subtle soft ticking/transition chime
    if (lofiAudio.ctx && breatheCycleState === 0) {
        // very soft bell note on new breath cycle
        const osc = lofiAudio.ctx.createOscillator();
        const gain = lofiAudio.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, lofiAudio.ctx.currentTime);
        gain.gain.setValueAtTime(0, lofiAudio.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.015, lofiAudio.ctx.currentTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, lofiAudio.ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(lofiAudio.ctx.destination);
        osc.start();
        osc.stop(lofiAudio.ctx.currentTime + 0.9);
    }
    
    breathingInterval = setTimeout(runBreatheStep, duration);
}

/* --------------------------------------------------------------------------
   Virtual Companion Interactive Logic
   -------------------------------------------------------------------------- */
let companionSpeechTimeout = null;

function initVirtualCompanion() {
    const petContainer = document.getElementById("companion-pet");
    if (!petContainer) return;

    // Initial draw
    drawCompanion("cat");

    document.querySelectorAll('[data-pet]').forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll('[data-pet]').forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            drawCompanion(btn.dataset.pet);
        });
    });

    petContainer.addEventListener("click", () => {
        triggerCompanionInteraction();
    });
}

function drawCompanion(pet) {
    const svg = document.getElementById("pet-svg");
    if (!svg) return;
    
    svg.innerHTML = ""; // clear
    
    if (pet === "cat") {
        svg.innerHTML = `
            <!-- Cat head -->
            <ellipse cx="50" cy="55" rx="25" ry="20" fill="#E69F53" />
            <!-- Inner Ears -->
            <polygon points="30,42 15,15 40,32" fill="#E69F53" />
            <polygon points="30,42 22,25 35,34" fill="#FCA8B9" />
            <polygon points="70,42 85,15 60,32" fill="#E69F53" />
            <polygon points="70,42 78,25 65,34" fill="#FCA8B9" />
            <!-- Eyes -->
            <circle class="pet-eye-blink" cx="40" cy="52" r="3.5" fill="#3A325E" />
            <circle class="pet-eye-blink" cx="60" cy="52" r="3.5" fill="#3A325E" />
            <!-- Nose & Whiskers -->
            <polygon points="50,58 48,55 52,55" fill="#FCA8B9" />
            <line x1="32" y1="58" x2="20" y2="56" stroke="#3A325E" stroke-width="1.5" />
            <line x1="32" y1="62" x2="18" y2="64" stroke="#3A325E" stroke-width="1.5" />
            <line x1="68" y1="58" x2="80" y2="56" stroke="#3A325E" stroke-width="1.5" />
            <line x1="68" y1="62" x2="82" y2="64" stroke="#3A325E" stroke-width="1.5" />
            <!-- Cheeks -->
            <circle cx="36" cy="58" r="3.5" fill="#FCA8B9" opacity="0.4" />
            <circle cx="64" cy="58" r="3.5" fill="#FCA8B9" opacity="0.4" />
        `;
    } else if (pet === "dog") {
        svg.innerHTML = `
            <!-- Dog Head -->
            <ellipse cx="50" cy="55" rx="24" ry="22" fill="#D3C1A5" />
            <!-- Droopy Ears -->
            <ellipse cx="25" cy="50" rx="7" ry="18" fill="#8E7D63" transform="rotate(10 25 50)" />
            <ellipse cx="75" cy="50" rx="7" ry="18" fill="#8E7D63" transform="rotate(-10 75 50)" />
            <!-- Snout -->
            <ellipse cx="50" cy="62" rx="12" ry="9" fill="#FFF" />
            <ellipse cx="50" cy="57" rx="4" ry="2.5" fill="#3D3225" />
            <!-- Eyes -->
            <circle class="pet-eye-blink" cx="41" cy="48" r="3" fill="#3D3225" />
            <circle class="pet-eye-blink" cx="59" cy="48" r="3" fill="#3D3225" />
            <!-- Tongue -->
            <path d="M47,65 Q50,75 53,65" fill="#FCA8B9" />
        `;
    } else if (pet === "bunny") {
        svg.innerHTML = `
            <!-- Bunny Ears -->
            <ellipse cx="40" cy="30" rx="7" ry="22" fill="#ECE9F5" transform="rotate(-8 40 30)" />
            <ellipse cx="40" cy="30" rx="4" ry="17" fill="#FCA8B9" transform="rotate(-8 40 30)" />
            <ellipse cx="60" cy="30" rx="7" ry="22" fill="#ECE9F5" transform="rotate(8 60 30)" />
            <ellipse cx="60" cy="30" rx="4" ry="17" fill="#FCA8B9" transform="rotate(8 60 30)" />
            <!-- Bunny Head -->
            <circle cx="50" cy="60" r="22" fill="#ECE9F5" />
            <!-- Eyes -->
            <circle class="pet-eye-blink" cx="42" cy="58" r="2.5" fill="#CBBCE8" />
            <circle class="pet-eye-blink" cx="58" cy="58" r="2.5" fill="#CBBCE8" />
            <!-- Nose & Mouth -->
            <polygon points="50,65 48,63 52,63" fill="#FCA8B9" />
            <path d="M48,67 Q50,69 52,67" fill="none" stroke="#CBBCE8" stroke-width="1.5" />
            <!-- Cheeks -->
            <circle cx="37" cy="63" r="3" fill="#FCA8B9" opacity="0.5" />
            <circle cx="63" cy="63" r="3" fill="#FCA8B9" opacity="0.5" />
        `;
    }
}

function triggerCompanionInteraction() {
    const bubble = document.getElementById("companion-bubble");
    if (!bubble) return;
    
    // Encouragement Quotes
    const notes = [
        "Take a deep breath.",
        "You've got this.",
        "Make sure to hydrate!",
        "Take a small break if you are tired.",
        "Proud of your hard work!",
        "Relax your shoulders.",
        "Unclench your jaw and rest.",
        "Focus on the present moment.",
        "A peaceful mind is a powerful mind."
    ];
    
    const randomNote = notes[Math.floor(Math.random() * notes.length)];
    bubble.innerText = randomNote;
    bubble.classList.add("visible");
    
    // Wink companion eyes dynamically (Scale eyes down briefly)
    const eyes = document.querySelectorAll(".pet-eye-blink");
    eyes.forEach(eye => {
        eye.style.transform = "scaleY(0.1)";
        setTimeout(() => eye.style.transform = "scaleY(1)", 200);
    });
    
    if (companionSpeechTimeout) clearTimeout(companionSpeechTimeout);
    companionSpeechTimeout = setTimeout(() => {
        bubble.classList.remove("visible");
    }, 3500);
}

/* --------------------------------------------------------------------------
   Hydration Reminder Module
   -------------------------------------------------------------------------- */
let hydrationGlassesCount = 0;
let hydrationGoalGlasses = 8;

function initHydrationReminder() {
    const addBtn = document.getElementById("btn-water-add");
    if (!addBtn) return;

    const minusBtn = document.getElementById("btn-water-minus");
    
    // Fetch initial stats hydration values
    fetch('/api/stats')
        .then(res => res.json())
        .then(data => {
            hydrationGlassesCount = data.hydration_today || 0;
            hydrationGoalGlasses = data.hydration_goal || 8;
            updateHydrationPanel();
        });
        
    addBtn.addEventListener("click", () => updateHydrationCount(1));
    minusBtn.addEventListener("click", () => updateHydrationCount(-1));
}

function updateHydrationCount(change) {
    fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ "hydration": change })
    })
    .then(res => res.json())
    .then(data => {
        hydrationGlassesCount = data.hydration_today;
        hydrationGoalGlasses = data.hydration_goal;
        updateHydrationPanel();
    });
}

function updateHydrationPanel() {
    const glassesLabel = document.getElementById("water-glasses");
    const goalLabel = document.getElementById("water-goal");
    const fillRect = document.getElementById("water-fill-rect");
    
    if (glassesLabel) glassesLabel.innerText = hydrationGlassesCount;
    if (goalLabel) goalLabel.innerText = hydrationGoalGlasses;
    
    if (fillRect) {
        // Total height capacity in SVG is 95px (from y=125 to y=30)
        // y is where it starts drawing, height is drawing down.
        const percentage = Math.min(1.0, hydrationGlassesCount / hydrationGoalGlasses);
        const drawHeight = percentage * 93;
        const startY = 125 - drawHeight;
        
        fillRect.setAttribute("height", drawHeight);
        fillRect.setAttribute("y", startY);
    }
}

/* --------------------------------------------------------------------------
   Quotes Dashboard Module
   -------------------------------------------------------------------------- */
let activeQuoteObj = null;

function initQuotesModule() {
    const nextBtn = document.getElementById("btn-next-quote");
    if (!nextBtn) return;

    const favBtn = document.getElementById("btn-fav-quote");
    const copyBtn = document.getElementById("btn-copy-quote");
    const shareBtn = document.getElementById("btn-share-quote");
    
    nextBtn.addEventListener("click", fetchNewQuote);
    copyBtn.addEventListener("click", copyQuoteText);
    shareBtn.addEventListener("click", shareQuote);
    
    favBtn.addEventListener("click", () => {
        // Toggle heart icon color/active
        favBtn.classList.toggle("active");
        if (favBtn.classList.contains("active")) {
            favBtn.style.color = "var(--accent-pink)";
            alert("Quote added to favorites!");
        } else {
            favBtn.style.color = "";
        }
    });

    // Boot initial quote
    fetchNewQuote();
}

function fetchNewQuote() {
    fetch('/api/quotes')
        .then(res => res.json())
        .then(quote => {
            activeQuoteObj = quote;
            document.getElementById("quote-text").innerText = `"${quote.text}"`;
            document.getElementById("quote-author").innerText = `— ${quote.author || 'Unknown'}`;
            document.getElementById("btn-fav-quote").classList.remove("active");
            document.getElementById("btn-fav-quote").style.color = "";
        });
}

function copyQuoteText() {
    if (!activeQuoteObj) return;
    const fullText = `"${activeQuoteObj.text}" — ${activeQuoteObj.author}`;
    navigator.clipboard.writeText(fullText).then(() => {
        alert("Quote copied to clipboard!");
    });
}

function shareQuote() {
    if (!activeQuoteObj) return;
    const shareData = {
        title: 'Lavender Lo-Fi Calm Quote',
        text: `"${activeQuoteObj.text}" — ${activeQuoteObj.author}`,
        url: window.location.origin
    };
    
    if (navigator.share) {
        navigator.share(shareData);
    } else {
        copyQuoteText();
    }
}

/* --------------------------------------------------------------------------
   Focus Mode Controller
   -------------------------------------------------------------------------- */
function initFocusMode() {
    const focusBtn = document.getElementById("focus-mode-btn");
    const exitBtn = document.getElementById("exit-focus-btn");
    
    if (!focusBtn) return;
    
    const toggleFocusMode = () => {
        document.body.classList.toggle("focus-mode-active");
        const active = document.body.classList.contains("focus-mode-active");
        
        if (active) {
            exitBtn.style.display = "block";
        } else {
            exitBtn.style.display = "none";
        }
    };
    
    focusBtn.addEventListener("click", toggleFocusMode);
    if (exitBtn) exitBtn.addEventListener("click", toggleFocusMode);
}

/* --------------------------------------------------------------------------
   Quick Themes Mode (Sleep & Morning)
   -------------------------------------------------------------------------- */
function initQuickModes() {
    const sleepBtn = document.getElementById("sleep-mode-btn");
    const morningBtn = document.getElementById("morning-mode-btn");
    
    if (!sleepBtn) return;
    
    sleepBtn.addEventListener("click", () => {
        // 1. Switch to Dark Mode
        document.body.classList.add("dark-mode");
        document.body.classList.remove("light-mode");
        
        // 2. Play Sleep / Relax Music Category
        lofiAudio.playTrack("sleep");
        
        // 3. Enable Rain Atmosphere
        const wRain = document.getElementById("w-rain");
        if (wRain) wRain.click();
    });

    morningBtn.addEventListener("click", () => {
        // 1. Switch to Light Mode
        document.body.classList.remove("dark-mode");
        document.body.classList.add("light-mode");
        
        // 2. Play Nature chords
        lofiAudio.playTrack("nature");
        
        // 3. Enable Sunny beams
        const wSunny = document.getElementById("w-sunny");
        if (wSunny) wSunny.click();
        
        // 4. Enable Morning Birds Ambient loops
        const birdsToggle = document.querySelector('.ambient-toggle[data-sound="birds"]');
        if (birdsToggle && !birdsToggle.checked) {
            birdsToggle.checked = true;
            birdsToggle.dispatchEvent(new Event('change'));
        }
    });
}

/* --------------------------------------------------------------------------
   Focus Stats & Charts loading
   -------------------------------------------------------------------------- */
function initFocusStats() {
    // Initial stats column height drawing
    refreshFocusStatsPanel();
}

/* --------------------------------------------------------------------------
   System Customization & Settings Binding
   -------------------------------------------------------------------------- */
function applySystemSettings(settings) {
    if (!settings) return;
    
    // Theme scheme
    if (settings.theme === "dark") {
        document.body.classList.add("dark-mode");
        document.body.classList.remove("light-mode");
    } else if (settings.theme === "light") {
        document.body.classList.remove("dark-mode");
        document.body.classList.add("light-mode");
    } else if (settings.theme === "auto") {
        const hour = new Date().getHours();
        if (hour < 6 || hour >= 18) {
            document.body.classList.add("dark-mode");
            document.body.classList.remove("light-mode");
        } else {
            document.body.classList.remove("dark-mode");
            document.body.classList.add("light-mode");
        }
    }
    
    // Highlight Accent Palette
    document.body.className = document.body.className.replace(/\baccent-\S+/g, '');
    document.body.classList.add("accent-" + (settings.accent || "lavender"));
    
    // Anim speeds
    const speed = settings.animation_speed || "normal";
    const speedMapping = { "slow": 1.5, "normal": 1.0, "fast": 0.6, "off": 0 };
    document.documentElement.style.setProperty("--speed-multiplier", speedMapping[speed]);
    
    // Bind Settings page selectors if currently loading settings.html template
    const themeSelects = { "light": "theme-light-btn", "dark": "theme-dark-btn", "auto": "theme-auto-btn" };
    const activeThemeBtn = document.getElementById(themeSelects[settings.theme]);
    if (activeThemeBtn) activeThemeBtn.classList.add("active");
    
    const activeAccentBtn = document.getElementById(`accent-${settings.accent}-btn`);
    if (activeAccentBtn) activeAccentBtn.classList.add("active");
    
    const rainSelect = document.getElementById("setting-rain-intensity");
    if (rainSelect) rainSelect.value = settings.rain_intensity;
    
    const animSelect = document.getElementById("setting-anim-speed");
    if (animSelect) animSelect.value = settings.animation_speed;
    
    // Save Settings listener
    const saveBtn = document.getElementById("btn-save-settings");
    if (saveBtn) {
        saveBtn.addEventListener("click", () => {
            const activeTheme = document.querySelector('[data-theme].active')?.dataset.theme || "light";
            const activeAccent = document.querySelector('[data-accent].active')?.dataset.accent || "lavender";
            const intensity = document.getElementById("setting-rain-intensity").value;
            const speedVal = document.getElementById("setting-anim-speed").value;
            
            const payload = {
                theme: activeTheme,
                accent: activeAccent,
                rain_intensity: intensity,
                animation_speed: speedVal
            };
            
            fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(res => res.json())
            .then(data => {
                applySystemSettings(data);
                alert("Preferences updated!");
            });
        });
        
        // Settings themes toggler
        document.querySelectorAll('[data-theme]').forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll('[data-theme]').forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });
        
        document.querySelectorAll('[data-accent]').forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll('[data-accent]').forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
            });
        });
    }
}
