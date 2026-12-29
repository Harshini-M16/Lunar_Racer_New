(() => {
    "use strict";

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        console.error("2D canvas context is not supported in this browser.");
        return;
    }

    const LOGICAL_WIDTH = canvas.width;
    const LOGICAL_HEIGHT = canvas.height;

    const stars = Array.from({ length: 120 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * (LOGICAL_HEIGHT * 0.72),
        radius: Math.random() * 1.7 + 0.4,
        alpha: Math.random() * 0.6 + 0.3,
        twinkleSpeed: Math.random() * 1.8 + 0.4,
        color: Math.random() > 0.85 ? "#bae6fd" : Math.random() > 0.9 ? "#fde68a" : "#e2e8f0"
    }));

    const craters = [
        { x: 130, y: 465, rx: 38, ry: 11 },
        { x: 290, y: 495, rx: 24, ry: 7 },
        { x: 470, y: 455, rx: 52, ry: 14 },
        { x: 675, y: 488, rx: 32, ry: 9 },
        { x: 845, y: 462, rx: 44, ry: 12 }
    ];

    let COURSE_LENGTH = 3600;
    const START_X = 70;
    let FINISH_X = 3500;
    let levelName = "LEVEL 1: LUNAR TRAINING CIRCUIT";

    const trackBounds = {
        left: 24,
        right: COURSE_LENGTH - 24,
        top: 72,
        bottom: LOGICAL_HEIGHT - 18
    };

    // Multi-screen lunar racing course: platforms, ramps, slopes, and gaps
    const trackSegments = [
        { type: "platform", x1: 24, y1: 430, x2: 240, y2: 430 },
        { type: "ramp", x1: 240, y1: 430, x2: 350, y2: 380 },
        // Gap 1: 350 -> 430
        { type: "platform", x1: 430, y1: 380, x2: 620, y2: 380 },
        { type: "slope", x1: 620, y1: 380, x2: 760, y2: 445 },
        // Gap 2: 760 -> 845
        { type: "ramp", x1: 845, y1: 445, x2: 960, y2: 395 },
        { type: "platform", x1: 960, y1: 395, x2: 1180, y2: 395 },
        { type: "ramp", x1: 1180, y1: 395, x2: 1300, y2: 335 },
        // Gap 3: 1300 -> 1415 (larger canyon jump)
        { type: "platform", x1: 1415, y1: 320, x2: 1620, y2: 320 },
        { type: "slope", x1: 1620, y1: 320, x2: 1820, y2: 435 },
        { type: "platform", x1: 1820, y1: 435, x2: 2020, y2: 435 },
        // Gap 4: 2020 -> 2135 (high-speed ramp-to-platform)
        { type: "ramp", x1: 2135, y1: 435, x2: 2255, y2: 365 },
        { type: "platform", x1: 2255, y1: 365, x2: 2440, y2: 365 },
        // Gap 5: 2440 -> 2575 (wide elevated gap)
        { type: "ramp", x1: 2575, y1: 380, x2: 2675, y2: 330 },
        { type: "slope", x1: 2675, y1: 330, x2: 2770, y2: 450 },
        { type: "ramp", x1: 2770, y1: 450, x2: 2890, y2: 380 },
        // Gap 6: 2890 -> 3010 (final big jump)
        { type: "platform", x1: 3010, y1: 380, x2: 3200, y2: 380 },
        { type: "slope", x1: 3200, y1: 385, x2: 3320, y2: 420 },
        { type: "platform", x1: 3320, y1: 420, x2: 3576, y2: 420 }
    ];

    // Static obstacles placed on platforms: lunar rocks, track craters, and stationary barriers
    const obstacles = [
        { type: "rock", x: 170, y: 430, width: 26, height: 20 },
        { type: "crater", x: 520, y: 380, width: 44, height: 8 },
        { type: "barrier", x: 1060, y: 395, width: 18, height: 32 },
        { type: "rock", x: 1510, y: 335, width: 30, height: 22 },
        { type: "crater", x: 1910, y: 435, width: 48, height: 8 },
        { type: "barrier", x: 2340, y: 375, width: 18, height: 32 },
        { type: "rock", x: 3080, y: 385, width: 28, height: 22 },
        { type: "barrier", x: 3400, y: 420, width: 18, height: 32 }
    ];

    // Moving obstacles and dynamic hazards
    const movingHazards = [
        { type: "drone", baseX: 700, baseY: 340, x: 700, y: 340, width: 32, height: 18, rangeX: 70, rangeY: 22, speed: 2.2, phase: 0 },
        { type: "rollingBoulder", minX: 1430, maxX: 1590, x: 1430, y: 335, radius: 13, vx: 75, angle: 0 },
        { type: "drone", baseX: 2070, baseY: 350, x: 2070, y: 350, width: 32, height: 18, rangeX: 55, rangeY: 28, speed: 2.6, phase: 1.4 },
        { type: "laserGate", x: 2650, y: 420, width: 12, height: 68, cycleTime: 2.6, activeRatio: 0.55, isActive: true },
        { type: "rollingBoulder", minX: 3010, maxX: 3175, x: 3175, y: 385, radius: 14, vx: -85, angle: 0 }
    ];

    const dustParticles = Array.from({ length: 24 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: LOGICAL_HEIGHT * 0.65 + Math.random() * (LOGICAL_HEIGHT * 0.3),
        radius: Math.random() * 1.8 + 0.6,
        vx: -(Math.random() * 14 + 6),
        alpha: Math.random() * 0.35 + 0.1
    }));

    // Web Audio API synthesized sound & music engine
    const audio = (() => {
        let ctxAudio = null;
        let isMuted = false;
        let engineOsc = null;
        let engineGain = null;
        let musicTimer = null;
        const musicNotes = [130.81, 164.81, 196.0, 246.94, 196.0, 164.81];
        let noteIdx = 0;

        function init() {
            if (ctxAudio) {
                if (ctxAudio.state === "suspended") ctxAudio.resume();
                return;
            }
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            ctxAudio = new AudioCtx();

            // Continuous engine hum
            engineOsc = ctxAudio.createOscillator();
            engineGain = ctxAudio.createGain();
            engineOsc.type = "triangle";
            engineOsc.frequency.value = 55;
            engineGain.gain.value = 0;
            engineOsc.connect(engineGain);
            engineGain.connect(ctxAudio.destination);
            engineOsc.start();

            // Ambient space music arpeggio
            musicTimer = setInterval(() => {
                if (!ctxAudio || isMuted || gameState !== "playing") return;
                const osc = ctxAudio.createOscillator();
                const gain = ctxAudio.createGain();
                osc.type = "sine";
                osc.frequency.value = musicNotes[noteIdx % musicNotes.length];
                noteIdx++;
                const now = ctxAudio.currentTime;
                gain.gain.setValueAtTime(0.001, now);
                gain.gain.exponentialRampToValueAtTime(0.035, now + 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                osc.connect(gain);
                gain.connect(ctxAudio.destination);
                osc.start(now);
                osc.stop(now + 0.6);
            }, 480);
        }

        function updateEngine(speedRatio, active) {
            if (!ctxAudio || !engineOsc || !engineGain) return;
            const now = ctxAudio.currentTime;
            if (isMuted || !active) {
                engineGain.gain.setTargetAtTime(0, now, 0.05);
            } else {
                engineOsc.frequency.setTargetAtTime(52 + speedRatio * 78, now, 0.05);
                engineGain.gain.setTargetAtTime(0.02 + speedRatio * 0.04, now, 0.05);
            }
        }

        function playJump() {
            if (!ctxAudio || isMuted) return;
            const osc = ctxAudio.createOscillator();
            const gain = ctxAudio.createGain();
            const now = ctxAudio.currentTime;
            osc.type = "sine";
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(480, now + 0.16);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(now);
            osc.stop(now + 0.2);
        }

        function playCollision() {
            if (!ctxAudio || isMuted) return;
            const osc = ctxAudio.createOscillator();
            const gain = ctxAudio.createGain();
            const now = ctxAudio.currentTime;
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(130, now);
            osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(now);
            osc.stop(now + 0.25);
        }

        function playVictory() {
            if (!ctxAudio || isMuted) return;
            const notes = [261.63, 329.63, 392.0, 523.25];
            notes.forEach((freq, i) => {
                const osc = ctxAudio.createOscillator();
                const gain = ctxAudio.createGain();
                const start = ctxAudio.currentTime + i * 0.1;
                osc.type = "triangle";
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.08, start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
                osc.connect(gain);
                gain.connect(ctxAudio.destination);
                osc.start(start);
                osc.stop(start + 0.26);
            });
        }

        function toggleMute() {
            isMuted = !isMuted;
            return isMuted;
        }

        return { init, updateEngine, playJump, playCollision, playVictory, toggleMute };
    })();

    const keys = {
        right: false,
        left: false,
        jump: false
    };

    window.addEventListener("keydown", (e) => {
        audio.init();
        if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", " "].includes(e.key)) {
            e.preventDefault();
        }
        if (e.key === "m" || e.key === "M") {
            audio.toggleMute();
        }
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            keys.right = true;
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            keys.left = true;
        }
        if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
            if (gameState === "start") {
                gameState = "playing";
            } else if (gameState === "failure") {
                resetRace();
            } else {
                keys.jump = true;
            }
        }
        if (e.key === "Enter" && gameState === "start") {
            gameState = "playing";
        }
        if (e.key === "r" || e.key === "R") {
            resetRace();
        }
        if (e.key === "p" || e.key === "P" || e.key === "Escape") {
            if (gameState === "playing") {
                gameState = "paused";
                isPaused = true;
            } else if (gameState === "paused") {
                gameState = "playing";
                isPaused = false;
            }
        }
        if ((e.key === "n" || e.key === "N") && gameState === "victory" && currentLevel < 5) {
            loadLevel(currentLevel + 1);
        }
        if (["1", "2", "3", "4", "5"].includes(e.key)) {
            const lvl = Number(e.key);
            if (lvl <= unlockedLevel) {
                loadLevel(lvl);
            }
        }
    });

    window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            keys.right = false;
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            keys.left = false;
        }
        if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
            keys.jump = false;
        }
    });

    const player = {
        x: 70,
        y: 430,
        vx: 0,
        vy: 0,
        width: 54,
        height: 22,
        wheelRadius: 8,
        wheelAngle: 0,
        tilt: 0,
        angularVel: 0,
        accel: 340,
        brakeDecel: 480,
        friction: 140,
        maxSpeed: 280,
        maxReverse: -110,
        gravity: 340,
        jumpForce: -245,
        airControl: 0.35,
        landingOffset: 0,
        landingVel: 0,
        hitCooldown: 0,
        isGrounded: true,
        isAccelerating: false,
        isBraking: false
    };

    const landingDust = [];

    let currentLevel = 1;

    const LEVEL_2_DATA = {
        name: "LEVEL 2: GRAVITY CHALLENGE ZONE",
        courseLength: 3900,
        finishX: 3800,
        segments: [
            { type: "platform", x1: 24, y1: 430, x2: 200, y2: 430 },
            { type: "ramp", x1: 200, y1: 430, x2: 310, y2: 365 },
            // Gap 1 (wide): 310 -> 435
            { type: "platform", x1: 435, y1: 365, x2: 600, y2: 365 },
            { type: "ramp", x1: 600, y1: 365, x2: 710, y2: 300 },
            // Gap 2 (high elevation): 710 -> 840
            { type: "platform", x1: 840, y1: 300, x2: 1050, y2: 300 },
            { type: "slope", x1: 1050, y1: 300, x2: 1260, y2: 440 },
            // Gap 3: 1260 -> 1390
            { type: "ramp", x1: 1390, y1: 440, x2: 1520, y2: 375 },
            { type: "platform", x1: 1520, y1: 375, x2: 1750, y2: 375 },
            // Gap 4 (huge canyon): 1750 -> 1900
            { type: "platform", x1: 1900, y1: 390, x2: 2140, y2: 390 },
            { type: "ramp", x1: 2140, y1: 390, x2: 2270, y2: 320 },
            // Gap 5: 2270 -> 2410
            { type: "platform", x1: 2410, y1: 320, x2: 2630, y2: 320 },
            { type: "slope", x1: 2630, y1: 320, x2: 2840, y2: 445 },
            // Gap 6: 2840 -> 2975
            { type: "ramp", x1: 2975, y1: 445, x2: 3110, y2: 370 },
            { type: "platform", x1: 3110, y1: 370, x2: 3360, y2: 370 },
            // Gap 7: 3360 -> 3490
            { type: "platform", x1: 3490, y1: 385, x2: 3876, y2: 385 }
        ],
        obstacles: [
            { type: "barrier", x: 515, y: 365, width: 18, height: 32 },
            { type: "rock", x: 940, y: 300, width: 30, height: 24 },
            { type: "crater", x: 1620, y: 375, width: 52, height: 8 },
            { type: "barrier", x: 2020, y: 390, width: 18, height: 34 },
            { type: "rock", x: 2510, y: 320, width: 32, height: 24 },
            { type: "barrier", x: 3230, y: 370, width: 18, height: 34 },
            { type: "rock", x: 3620, y: 385, width: 30, height: 22 }
        ],
        hazards: [
            { type: "drone", baseX: 775, baseY: 260, x: 775, y: 260, width: 32, height: 18, rangeX: 50, rangeY: 24, speed: 2.6, phase: 0 },
            { type: "rollingBoulder", minX: 1550, maxX: 1720, x: 1550, y: 375, radius: 14, vx: 90, angle: 0 },
            { type: "laserGate", x: 2080, y: 390, width: 12, height: 68, cycleTime: 2.2, activeRatio: 0.55, isActive: true },
            { type: "drone", baseX: 2340, baseY: 280, x: 2340, y: 280, width: 32, height: 18, rangeX: 60, rangeY: 26, speed: 2.8, phase: 1.1 },
            { type: "rollingBoulder", minX: 3140, maxX: 3330, x: 3330, y: 370, radius: 14, vx: -95, angle: 0 },
            { type: "laserGate", x: 3560, y: 385, width: 12, height: 68, cycleTime: 2.0, activeRatio: 0.55, isActive: true }
        ]
    };

    const LEVEL_3_DATA = {
        name: "LEVEL 3: CRATER RUSH",
        courseLength: 4200,
        finishX: 4100,
        segments: [
            { type: "platform", x1: 24, y1: 430, x2: 180, y2: 430 },
            { type: "slope", x1: 180, y1: 430, x2: 320, y2: 465 },
            { type: "ramp", x1: 320, y1: 465, x2: 430, y2: 390 },
            // Gap 1: 430 -> 560
            { type: "platform", x1: 560, y1: 390, x2: 760, y2: 390 },
            { type: "slope", x1: 760, y1: 390, x2: 910, y2: 455 },
            { type: "ramp", x1: 910, y1: 455, x2: 1020, y2: 380 },
            // Gap 2: 1020 -> 1160
            { type: "platform", x1: 1160, y1: 380, x2: 1360, y2: 380 },
            { type: "ramp", x1: 1360, y1: 380, x2: 1480, y2: 310 },
            // Gap 3 (high canyon): 1480 -> 1630
            { type: "platform", x1: 1630, y1: 310, x2: 1840, y2: 310 },
            { type: "slope", x1: 1840, y1: 310, x2: 2050, y2: 450 },
            { type: "platform", x1: 2050, y1: 450, x2: 2260, y2: 450 },
            // Gap 4: 2260 -> 2400
            { type: "ramp", x1: 2400, y1: 430, x2: 2530, y2: 355 },
            { type: "platform", x1: 2530, y1: 355, x2: 2770, y2: 355 },
            // Gap 5: 2770 -> 2915
            { type: "slope", x1: 2915, y1: 355, x2: 3100, y2: 440 },
            { type: "ramp", x1: 3100, y1: 440, x2: 3230, y2: 365 },
            // Gap 6 (final sprint): 3230 -> 3380
            { type: "platform", x1: 3380, y1: 365, x2: 3660, y2: 365 },
            { type: "slope", x1: 3660, y1: 365, x2: 3820, y2: 410 },
            { type: "platform", x1: 3820, y1: 410, x2: 4176, y2: 410 }
        ],
        obstacles: [
            { type: "crater", x: 640, y: 390, width: 52, height: 8 },
            { type: "crater", x: 1250, y: 380, width: 50, height: 8 },
            { type: "barrier", x: 1730, y: 310, width: 18, height: 34 },
            { type: "crater", x: 2150, y: 450, width: 54, height: 8 },
            { type: "rock", x: 2650, y: 355, width: 32, height: 24 },
            { type: "crater", x: 3490, y: 365, width: 52, height: 8 },
            { type: "barrier", x: 3930, y: 410, width: 18, height: 34 }
        ],
        hazards: [
            { type: "drone", baseX: 495, baseY: 330, x: 495, y: 330, width: 32, height: 18, rangeX: 45, rangeY: 25, speed: 2.8, phase: 0 },
            { type: "rollingBoulder", minX: 1180, maxX: 1340, x: 1340, y: 380, radius: 14, vx: -100, angle: 0 },
            { type: "laserGate", x: 1790, y: 310, width: 12, height: 68, cycleTime: 2.0, activeRatio: 0.55, isActive: true },
            { type: "drone", baseX: 2330, baseY: 360, x: 2330, y: 360, width: 32, height: 18, rangeX: 55, rangeY: 28, speed: 3.0, phase: 1.2 },
            { type: "rollingBoulder", minX: 2550, maxX: 2740, x: 2550, y: 355, radius: 14, vx: 105, angle: 0 },
            { type: "laserGate", x: 3580, y: 365, width: 12, height: 68, cycleTime: 1.9, activeRatio: 0.55, isActive: true },
            { type: "rollingBoulder", minX: 3850, maxX: 4030, x: 4030, y: 410, radius: 14, vx: -105, angle: 0 }
        ]
    };

    const LEVEL_4_DATA = {
        name: "LEVEL 4: COSMIC JUMP TRACK",
        courseLength: 4500,
        finishX: 4400,
        segments: [
            { type: "platform", x1: 24, y1: 430, x2: 190, y2: 430 },
            { type: "ramp", x1: 190, y1: 430, x2: 310, y2: 355 },
            // Gap 1 (long cosmic jump): 310 -> 465
            { type: "platform", x1: 465, y1: 355, x2: 650, y2: 355 },
            { type: "ramp", x1: 650, y1: 355, x2: 770, y2: 280 },
            // Gap 2 (high-altitude): 770 -> 930
            { type: "platform", x1: 930, y1: 280, x2: 1140, y2: 280 },
            // Gap 3 (sloped landing): 1140 -> 1300
            { type: "slope", x1: 1300, y1: 300, x2: 1520, y2: 420 },
            { type: "ramp", x1: 1520, y1: 420, x2: 1650, y2: 345 },
            // Gap 4 (long): 1650 -> 1820
            { type: "platform", x1: 1820, y1: 345, x2: 2040, y2: 345 },
            { type: "ramp", x1: 2040, y1: 345, x2: 2165, y2: 265 },
            // Gap 5 (skyline): 2165 -> 2330
            { type: "platform", x1: 2330, y1: 265, x2: 2560, y2: 265 },
            { type: "slope", x1: 2560, y1: 265, x2: 2790, y2: 410 },
            // Gap 6: 2790 -> 2950
            { type: "ramp", x1: 2950, y1: 410, x2: 3085, y2: 330 },
            { type: "platform", x1: 3085, y1: 330, x2: 3330, y2: 330 },
            // Gap 7 (final cosmic leap): 3330 -> 3500
            { type: "slope", x1: 3500, y1: 340, x2: 3720, y2: 400 },
            { type: "platform", x1: 3720, y1: 400, x2: 4476, y2: 400 }
        ],
        obstacles: [
            { type: "barrier", x: 560, y: 355, width: 18, height: 34 },
            { type: "rock", x: 1030, y: 280, width: 32, height: 24 },
            { type: "crater", x: 1930, y: 345, width: 54, height: 8 },
            { type: "barrier", x: 2440, y: 265, width: 18, height: 34 },
            { type: "rock", x: 3200, y: 330, width: 32, height: 24 },
            { type: "barrier", x: 3920, y: 400, width: 18, height: 34 }
        ],
        hazards: [
            { type: "drone", baseX: 850, baseY: 235, x: 850, y: 235, width: 32, height: 18, rangeX: 55, rangeY: 25, speed: 3.0, phase: 0 },
            { type: "laserGate", x: 1990, y: 345, width: 12, height: 68, cycleTime: 1.9, activeRatio: 0.55, isActive: true },
            { type: "drone", baseX: 2245, baseY: 220, x: 2245, y: 220, width: 32, height: 18, rangeX: 50, rangeY: 28, speed: 3.2, phase: 1.0 },
            { type: "rollingBoulder", minX: 3110, maxX: 3300, x: 3300, y: 330, radius: 14, vx: -110, angle: 0 },
            { type: "laserGate", x: 4080, y: 400, width: 12, height: 68, cycleTime: 1.8, activeRatio: 0.55, isActive: true },
            { type: "rollingBoulder", minX: 4140, maxX: 4320, x: 4140, y: 400, radius: 14, vx: 115, angle: 0 }
        ]
    };

    const LEVEL_5_DATA = {
        name: "LEVEL 5: LUNAR EXTREME RACE",
        courseLength: 4800,
        finishX: 4700,
        segments: [
            { type: "platform", x1: 24, y1: 430, x2: 180, y2: 430 },
            { type: "ramp", x1: 180, y1: 430, x2: 300, y2: 350 },
            // Gap 1 (large): 300 -> 465
            { type: "platform", x1: 465, y1: 350, x2: 660, y2: 350 },
            { type: "ramp", x1: 660, y1: 350, x2: 785, y2: 265 },
            // Gap 2 (extreme high): 785 -> 960
            { type: "platform", x1: 960, y1: 265, x2: 1170, y2: 265 },
            { type: "slope", x1: 1170, y1: 265, x2: 1380, y2: 430 },
            { type: "ramp", x1: 1380, y1: 430, x2: 1500, y2: 360 },
            // Gap 3: 1500 -> 1675
            { type: "platform", x1: 1675, y1: 360, x2: 1900, y2: 360 },
            { type: "slope", x1: 1900, y1: 360, x2: 2080, y2: 445 },
            // Gap 4 (challenging): 2080 -> 2245
            { type: "ramp", x1: 2245, y1: 425, x2: 2380, y2: 335 },
            { type: "platform", x1: 2380, y1: 335, x2: 2620, y2: 335 },
            { type: "ramp", x1: 2620, y1: 335, x2: 2745, y2: 255 },
            // Gap 5 (skyline leap): 2745 -> 2930
            { type: "platform", x1: 2930, y1: 255, x2: 3160, y2: 255 },
            { type: "slope", x1: 3160, y1: 255, x2: 3400, y2: 425 },
            // Gap 6: 3400 -> 3570
            { type: "ramp", x1: 3570, y1: 425, x2: 3710, y2: 345 },
            { type: "platform", x1: 3710, y1: 345, x2: 3980, y2: 345 },
            // Gap 7 (final extreme jump): 3980 -> 4160
            { type: "slope", x1: 4160, y1: 355, x2: 4360, y2: 410 },
            { type: "platform", x1: 4360, y1: 410, x2: 4776, y2: 410 }
        ],
        obstacles: [
            { type: "barrier", x: 560, y: 350, width: 18, height: 34 },
            { type: "crater", x: 1060, y: 265, width: 54, height: 8 },
            { type: "rock", x: 1780, y: 360, width: 32, height: 24 },
            { type: "barrier", x: 2490, y: 335, width: 18, height: 34 },
            { type: "crater", x: 3040, y: 255, width: 54, height: 8 },
            { type: "barrier", x: 3830, y: 345, width: 18, height: 34 },
            { type: "rock", x: 4480, y: 410, width: 32, height: 24 }
        ],
        hazards: [
            { type: "drone", baseX: 385, baseY: 300, x: 385, y: 300, width: 32, height: 18, rangeX: 50, rangeY: 26, speed: 3.2, phase: 0 },
            { type: "drone", baseX: 870, baseY: 215, x: 870, y: 215, width: 32, height: 18, rangeX: 55, rangeY: 28, speed: 3.4, phase: 1.3 },
            { type: "rollingBoulder", minX: 1700, maxX: 1880, x: 1880, y: 360, radius: 14, vx: -115, angle: 0 },
            { type: "laserGate", x: 2550, y: 335, width: 12, height: 68, cycleTime: 1.75, activeRatio: 0.55, isActive: true },
            { type: "drone", baseX: 2835, baseY: 210, x: 2835, y: 210, width: 32, height: 18, rangeX: 55, rangeY: 26, speed: 3.5, phase: 0.7 },
            { type: "rollingBoulder", minX: 3730, maxX: 3950, x: 3730, y: 345, radius: 14, vx: 120, angle: 0 },
            { type: "laserGate", x: 3900, y: 345, width: 12, height: 68, cycleTime: 1.7, activeRatio: 0.55, isActive: true },
            { type: "rollingBoulder", minX: 4400, maxX: 4620, x: 4620, y: 410, radius: 14, vx: -125, angle: 0 }
        ]
    };

    const LEVEL_1_DATA = {
        name: "LEVEL 1: LUNAR TRAINING CIRCUIT",
        courseLength: 3600,
        finishX: 3500,
        segments: trackSegments.map((s) => ({ ...s })),
        obstacles: obstacles.map((o) => ({ ...o })),
        hazards: movingHazards.map((h) => ({ ...h }))
    };

    function loadLevel(num) {
        currentLevel = num;
        const data = num === 5 ? LEVEL_5_DATA : num === 4 ? LEVEL_4_DATA : num === 3 ? LEVEL_3_DATA : num === 2 ? LEVEL_2_DATA : LEVEL_1_DATA;
        levelName = data.name;
        COURSE_LENGTH = data.courseLength;
        FINISH_X = data.finishX;
        trackBounds.right = COURSE_LENGTH - 24;

        trackSegments.length = 0;
        for (const s of data.segments) trackSegments.push({ ...s });

        obstacles.length = 0;
        for (const o of data.obstacles) obstacles.push({ ...o, scored: false });

        movingHazards.length = 0;
        for (const h of data.hazards) movingHazards.push({ ...h, scored: false });

        resetRace();
    }
    const trainingHints = [
        { x: 110, y: 365, text: "Hold → or D to Accelerate" },
        { x: 310, y: 330, text: "Press SPACE / W / ↑ to Jump" },
        { x: 680, y: 325, text: "Use ← / → in mid-air to Balance" },
        { x: 1050, y: 335, text: "Jump over Barriers & Rocks!" }
    ];

    let cameraX = 0;
    let gameState = "start"; // "start" | "playing" | "paused" | "victory" | "failure"
    let unlockedLevel = 1;
    let raceFinished = false;
    let isPaused = false;
    let raceTime = 0;
    let score = 0;
    let maxDistanceM = 0;
    let jumpStreak = 0;
    let airTime = 0;
    let landingMessage = "";
    let landingMessageColor = "#22c55e";
    let landingMessageTimer = 0;

    function resetRace() {
        player.x = START_X;
        player.y = 430;
        player.vx = 0;
        player.vy = 0;
        player.tilt = 0;
        player.angularVel = 0;
        player.landingOffset = 0;
        player.landingVel = 0;
        player.hitCooldown = 0;
        player.isGrounded = true;
        cameraX = 0;
        gameState = "playing";
        raceFinished = false;
        isPaused = false;
        raceTime = 0;
        score = 0;
        maxDistanceM = 0;
        jumpStreak = 0;
        airTime = 0;
        landingMessage = "";
        landingMessageTimer = 0;
        for (const obs of obstacles) obs.scored = false;
        for (const h of movingHazards) h.scored = false;
    }

    let lastTime = 0;
    let fps = 60;
    let pulsePhase = 0;

    function animate(dt, elapsedSeconds) {
        pulsePhase = 0.5 + 0.5 * Math.sin(elapsedSeconds * 3);

        for (const star of stars) {
            star.alpha = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(elapsedSeconds * star.twinkleSpeed + star.x));
        }

        for (const p of dustParticles) {
            p.x += p.vx * dt;
            if (p.x < -5) {
                p.x = LOGICAL_WIDTH + 5;
                p.y = LOGICAL_HEIGHT * 0.65 + Math.random() * (LOGICAL_HEIGHT * 0.3);
            }
        }
    }

    function getTrackSurfaceAt(x) {
        for (const seg of trackSegments) {
            if (x >= seg.x1 && x <= seg.x2) {
                const t = (x - seg.x1) / (seg.x2 - seg.x1);
                const y = seg.y1 + t * (seg.y2 - seg.y1);
                const angle = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1);
                return { y, angle };
            }
        }
        return null;
    }

    function spawnLandingDust(x, y, count) {
        for (let i = 0; i < count; i++) {
            landingDust.push({
                x: x + (Math.random() - 0.5) * 28,
                y: y - 2,
                vx: (Math.random() - 0.5) * 70,
                vy: -(Math.random() * 45 + 15),
                radius: Math.random() * 2.5 + 1.2,
                life: 0.45 + Math.random() * 0.25,
                maxLife: 0.7
            });
        }
    }

    function checkObstacleCollisions(dt) {
        if (player.hitCooldown > 0) {
            player.hitCooldown = Math.max(0, player.hitCooldown - dt);
        }

        const pLeft = player.x - player.width * 0.42;
        const pRight = player.x + player.width * 0.42;
        const pBottom = player.y;
        const pTop = player.y - player.height - player.wheelRadius;

        for (const obs of obstacles) {
            const oLeft = obs.x - obs.width / 2;
            const oRight = obs.x + obs.width / 2;
            const oBottom = obs.y;
            const oTop = obs.y - obs.height;

            const overlapping = pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom;
            if (!overlapping) continue;

            if (obs.type === "crater") {
                // Craters apply continuous rolling drag while driving through
                player.vx *= Math.pow(0.25, dt);
            } else if (player.hitCooldown <= 0) {
                // Rocks and barriers apply an immediate speed penalty and small bounce
                player.vx *= 0.35;
                player.vy = -110;
                player.isGrounded = false;
                player.hitCooldown = 0.5;
                spawnLandingDust(obs.x, obs.y, 10);
                audio.playCollision();
            }
        }

        // Check moving hazards
        for (const h of movingHazards) {
            if (h.type === "laserGate" && !h.isActive) continue;

            const hw = h.type === "rollingBoulder" ? h.radius : h.width / 2;
            const hh = h.type === "rollingBoulder" ? h.radius * 2 : h.height;
            const hLeft = h.x - hw;
            const hRight = h.x + hw;
            const hBottom = h.y;
            const hTop = h.y - hh;

            const overlapping = pRight > hLeft && pLeft < hRight && pBottom > hTop && pTop < hBottom;
            if (overlapping && player.hitCooldown <= 0) {
                player.vx *= 0.25;
                player.vy = -135;
                player.isGrounded = false;
                player.hitCooldown = 0.6;
                spawnLandingDust(h.x, h.y, 12);
            }
        }
    }

    function updatePlayer(dt) {
        if (!raceFinished) {
            raceTime += dt;
        }
        player.isAccelerating = !raceFinished && keys.right;
        player.isBraking = !raceFinished && keys.left;

        const controlFactor = player.isGrounded ? 1 : player.airControl;

        if (player.isAccelerating) {
            player.vx += player.accel * controlFactor * dt;
        } else if (player.isBraking) {
            if (player.vx > 0) {
                player.vx -= player.brakeDecel * controlFactor * dt;
                if (player.vx < 0) player.vx = 0;
            } else {
                player.vx -= player.accel * 0.6 * controlFactor * dt;
            }
        } else if (player.isGrounded) {
            // Natural rolling friction only when grounded
            if (player.vx > 0) {
                player.vx = Math.max(0, player.vx - player.friction * dt);
            } else if (player.vx < 0) {
                player.vx = Math.min(0, player.vx + player.friction * dt);
            }
        }

        player.vx = Math.max(player.maxReverse, Math.min(player.maxSpeed, player.vx));
        player.x += player.vx * dt;

        // Keep within track boundaries
        const halfW = player.width / 2;
        if (player.x - halfW < trackBounds.left) {
            player.x = trackBounds.left + halfW;
            player.vx = 0;
        } else if (player.x + halfW > trackBounds.right) {
            player.x = trackBounds.right - halfW;
            player.vx = 0;
        }

        // Rotate wheels based on horizontal velocity
        player.wheelAngle += (player.vx * dt) / player.wheelRadius;

        // Jump when grounded
        if (keys.jump && player.isGrounded) {
            player.vy = player.jumpForce;
            player.isGrounded = false;
            spawnLandingDust(player.x, player.y, 6);
            audio.playJump();
        }

        // Variable jump height: release jump early for a shorter hop
        if (!keys.jump && player.vy < -80) {
            player.vy *= Math.pow(0.4, dt * 8);
        }

        // Apply low lunar gravity
        player.vy += player.gravity * dt;
        const prevY = player.y;
        player.y += player.vy * dt;

        // Check track surface collision across wheelbase when falling or grounded
        const centerSurface = getTrackSurfaceAt(player.x);
        const frontSurface = getTrackSurfaceAt(player.x + player.width * 0.28);
        const rearSurface = getTrackSurfaceAt(player.x - player.width * 0.28);
        const surface = centerSurface || frontSurface || rearSurface;

        if (surface && player.vy >= 0 && prevY <= surface.y + 12 && player.y >= surface.y) {
            if (!player.isGrounded && player.vy > 60) {
                const angleDiff = Math.abs(player.tilt - surface.angle);
                if (angleDiff > 0.45) {
                    // Unsafe angled landing: speed penalty + reset streak
                    player.vx *= 0.35;
                    player.landingVel = 26;
                    jumpStreak = 0;
                    spawnLandingDust(player.x, surface.y, 16);
                    landingMessage = "UNSAFE LANDING! -SPEED";
                    landingMessageColor = "#ef4444";
                    landingMessageTimer = 1.2;
                } else {
                    // Safe landing: reward big jumps with score, streak, and speed boost
                    player.landingVel = Math.min(player.vy * 0.12, 20);
                    spawnLandingDust(player.x, surface.y, Math.min(10, Math.floor(player.vy / 25)));
                    if (airTime > 0.35) {
                        jumpStreak += 1;
                        const bonus = 100 * jumpStreak;
                        score += bonus;
                        player.vx = Math.min(player.maxSpeed, player.vx + 35);
                        landingMessage = `GREAT JUMP! +${bonus} (x${jumpStreak})`;
                        landingMessageColor = "#38bdf8";
                        landingMessageTimer = 1.1;
                    } else {
                        landingMessage = "CLEAN LANDING";
                        landingMessageColor = "#22c55e";
                        landingMessageTimer = 0.8;
                    }
                }
            }
            airTime = 0;
            player.y = surface.y;
            player.vy = 0;
            player.angularVel = 0;
            player.isGrounded = true;
            player.tilt += (surface.angle - player.tilt) * Math.min(1, dt * 15);
        } else {
            player.isGrounded = false;
            airTime += dt;
            // Manual airborne rotation & balancing with Left/Right or A/D
            const rotAccel = 4.2;
            if (keys.left) {
                player.angularVel -= rotAccel * dt;
            } else if (keys.right) {
                player.angularVel += rotAccel * dt;
            } else {
                // Gentle damping when no rotation key is held
                player.angularVel *= Math.pow(0.15, dt);
            }
            player.angularVel = Math.max(-2.6, Math.min(2.6, player.angularVel));
            player.tilt = Math.max(-1.1, Math.min(1.1, player.tilt + player.angularVel * dt));
        }

        if (landingMessageTimer > 0) {
            landingMessageTimer = Math.max(0, landingMessageTimer - dt);
        }

        // Spring-damped suspension recovery
        player.landingOffset += player.landingVel * dt * 10;
        player.landingVel += (-player.landingOffset * 18 - player.landingVel * 8) * dt;
        if (Math.abs(player.landingOffset) < 0.05 && Math.abs(player.landingVel) < 0.05) {
            player.landingOffset = 0;
            player.landingVel = 0;
        }

        // Update landing dust particles
        for (let i = landingDust.length - 1; i >= 0; i--) {
            const d = landingDust[i];
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.vy += player.gravity * 0.5 * dt;
            d.life -= dt;
            if (d.life <= 0) {
                landingDust.splice(i, 1);
            }
        }

        // Check obstacle collisions
        checkObstacleCollisions(dt);

        // Score for new forward distance travelled (+1 pt per meter)
        const currentDistM = Math.max(0, Math.floor((player.x - START_X) / 10));
        if (currentDistM > maxDistanceM) {
            score += currentDistM - maxDistanceM;
            maxDistanceM = currentDistM;
        }

        // Score for obstacle avoidance (+50 pts per obstacle cleanly passed)
        for (const obs of obstacles) {
            if (!obs.scored && player.x > obs.x + 28) {
                obs.scored = true;
                score += 50;
            }
        }
        for (const h of movingHazards) {
            if (!h.scored && player.x > h.x + 28) {
                h.scored = true;
                score += 50;
            }
        }

        // Trigger failure state if fallen into a lunar chasm
        if (player.y > LOGICAL_HEIGHT + 60) {
            gameState = "failure";
        }

        // Check finish line -> victory state & unlock next level
        if (!raceFinished && player.x >= FINISH_X) {
            raceFinished = true;
            gameState = "victory";
            audio.playVictory();
            if (currentLevel < 5) {
                unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);
            }
        }

        // Smooth camera follow (keeps player around 30% from left edge)
        const targetCamX = Math.max(0, Math.min(COURSE_LENGTH - LOGICAL_WIDTH, player.x - LOGICAL_WIDTH * 0.3));
        cameraX += (targetCamX - cameraX) * Math.min(1, dt * 8);
    }

    function updateMovingHazards(dt, elapsedSeconds) {
        for (const h of movingHazards) {
            if (h.type === "drone") {
                h.x = h.baseX + Math.sin(elapsedSeconds * h.speed + h.phase) * h.rangeX;
                h.y = h.baseY + Math.cos(elapsedSeconds * h.speed * 1.3 + h.phase) * h.rangeY;
            } else if (h.type === "rollingBoulder") {
                h.x += h.vx * dt;
                h.angle += (h.vx * dt) / h.radius;
                if (h.x <= h.minX) {
                    h.x = h.minX;
                    h.vx = Math.abs(h.vx);
                } else if (h.x >= h.maxX) {
                    h.x = h.maxX;
                    h.vx = -Math.abs(h.vx);
                }
            } else if (h.type === "laserGate") {
                const cyclePos = (elapsedSeconds % h.cycleTime) / h.cycleTime;
                h.isActive = cyclePos < h.activeRatio;
            }
        }
    }

    function update(dt, elapsedSeconds) {
        if (dt > 0) {
            fps = Math.round(fps * 0.9 + (1 / dt) * 0.1);
        }
        if (gameState === "playing") {
            updateMovingHazards(dt, elapsedSeconds);
            updatePlayer(dt);
            animate(dt, elapsedSeconds);
            audio.updateEngine(Math.min(1, Math.abs(player.vx) / player.maxSpeed), true);
        } else {
            audio.updateEngine(0, false);
            if (gameState === "start") {
                animate(dt, elapsedSeconds);
            }
        }
    }

    function drawSpaceSky() {
        const skyGradient = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
        skyGradient.addColorStop(0, "#03050a");
        skyGradient.addColorStop(0.45, "#091020");
        skyGradient.addColorStop(0.75, "#111c33");
        skyGradient.addColorStop(1, "#1a2742");

        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

        // Subtle nebula glow
        const nebula = ctx.createRadialGradient(240, 140, 20, 240, 140, 260);
        nebula.addColorStop(0, "rgba(56, 189, 248, 0.08)");
        nebula.addColorStop(0.5, "rgba(99, 102, 241, 0.04)");
        nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = nebula;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

        for (const star of stars) {
            ctx.save();
            ctx.globalAlpha = star.alpha;
            ctx.fillStyle = star.color;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawPlanets() {
        // Distant ringed planet (top right)
        const px = 760;
        const py = 125;
        const pr = 44;

        // Atmospheric glow
        const glow = ctx.createRadialGradient(px, py, pr * 0.8, px, py, pr * 2.1);
        glow.addColorStop(0, "rgba(56, 189, 248, 0.22)");
        glow.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, pr * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Planet body
        const planetGrad = ctx.createLinearGradient(px - pr, py - pr, px + pr, py + pr);
        planetGrad.addColorStop(0, "#7dd3fc");
        planetGrad.addColorStop(0.55, "#0284c7");
        planetGrad.addColorStop(1, "#0f172a");
        ctx.fillStyle = planetGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();

        // Planet ring
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.28);
        ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, pr * 1.85, pr * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Smaller distant moon (upper left)
        const mx = 175;
        const my = 95;
        const mr = 20;
        const moonGrad = ctx.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
        moonGrad.addColorStop(0, "#fde68a");
        moonGrad.addColorStop(0.6, "#d97706");
        moonGrad.addColorStop(1, "#1e293b");
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawMountains() {
        // Far mountain range
        ctx.fillStyle = "#192338";
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_HEIGHT * 0.78);
        ctx.lineTo(90, 315);
        ctx.lineTo(195, 365);
        ctx.lineTo(310, 285);
        ctx.lineTo(430, 355);
        ctx.lineTo(560, 295);
        ctx.lineTo(680, 360);
        ctx.lineTo(810, 300);
        ctx.lineTo(960, 355);
        ctx.lineTo(960, LOGICAL_HEIGHT);
        ctx.lineTo(0, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fill();

        // Mid-ground mountain range
        ctx.fillStyle = "#222e46";
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_HEIGHT * 0.8);
        ctx.lineTo(65, 365);
        ctx.lineTo(160, 392);
        ctx.lineTo(255, 338);
        ctx.lineTo(370, 395);
        ctx.lineTo(495, 345);
        ctx.lineTo(615, 390);
        ctx.lineTo(745, 342);
        ctx.lineTo(875, 385);
        ctx.lineTo(960, 355);
        ctx.lineTo(960, LOGICAL_HEIGHT);
        ctx.lineTo(0, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fill();
    }

    function drawLunarSurface() {
        const horizonY = LOGICAL_HEIGHT * 0.77;

        const groundGrad = ctx.createLinearGradient(0, horizonY, 0, LOGICAL_HEIGHT);
        groundGrad.addColorStop(0, "#3b475e");
        groundGrad.addColorStop(1, "#1e2636");

        ctx.fillStyle = groundGrad;
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_HEIGHT);
        ctx.lineTo(0, horizonY);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.25, horizonY - 18, LOGICAL_WIDTH * 0.5, horizonY + 8);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.75, horizonY + 28, LOGICAL_WIDTH, horizonY - 8);
        ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fill();

        // Horizon rim highlight
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.25, horizonY - 18, LOGICAL_WIDTH * 0.5, horizonY + 8);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.75, horizonY + 28, LOGICAL_WIDTH, horizonY - 8);
        ctx.stroke();

        // Craters
        for (const crater of craters) {
            // Outer rim
            ctx.fillStyle = "#475569";
            ctx.beginPath();
            ctx.ellipse(crater.x, crater.y, crater.rx, crater.ry, 0, 0, Math.PI * 2);
            ctx.fill();

            // Inner shadow
            ctx.fillStyle = "#1a2232";
            ctx.beginPath();
            ctx.ellipse(crater.x, crater.y + 1.5, crater.rx * 0.84, crater.ry * 0.76, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawTrackBoundaries() {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(
            trackBounds.left,
            trackBounds.top,
            trackBounds.right - trackBounds.left,
            trackBounds.bottom - trackBounds.top
        );
        ctx.restore();
    }

    function drawTrack() {
        for (const seg of trackSegments) {
            const depth = 22;

            // Track body
            const segGrad = ctx.createLinearGradient(0, Math.min(seg.y1, seg.y2), 0, Math.max(seg.y1, seg.y2) + depth);
            segGrad.addColorStop(0, "#475569");
            segGrad.addColorStop(1, "#1e293b");

            ctx.fillStyle = segGrad;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.lineTo(seg.x2, seg.y2 + depth);
            ctx.lineTo(seg.x1, seg.y1 + depth);
            ctx.closePath();
            ctx.fill();

            // Glowing top racing surface
            ctx.strokeStyle = seg.type === "ramp" ? "#f59e0b" : seg.type === "slope" ? "#a78bfa" : "#38bdf8";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
        }

        // Start & Finish markers
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(START_X - 34, 398, 4, 32);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(FINISH_X, 388, 6, 32);
    }

    function drawDustParticles() {
        for (const p of dustParticles) {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawWheel(wx, wy, radius, angle) {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(angle);

        // Tire
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Rim spokes
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.6, 0);
        ctx.lineTo(radius * 0.6, 0);
        ctx.moveTo(0, -radius * 0.6);
        ctx.lineTo(0, radius * 0.6);
        ctx.stroke();

        ctx.restore();
    }

    function drawLandingDust() {
        for (const d of landingDust) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.7;
            ctx.fillStyle = "#cbd5e1";
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawObstacles() {
        for (const obs of obstacles) {
            if (obs.type === "rock") {
                ctx.fillStyle = "#64748b";
                ctx.beginPath();
                ctx.moveTo(obs.x - obs.width / 2, obs.y);
                ctx.lineTo(obs.x - obs.width * 0.35, obs.y - obs.height * 0.75);
                ctx.lineTo(obs.x + obs.width * 0.1, obs.y - obs.height);
                ctx.lineTo(obs.x + obs.width * 0.45, obs.y - obs.height * 0.55);
                ctx.lineTo(obs.x + obs.width / 2, obs.y);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = "#94a3b8";
                ctx.lineWidth = 1.5;
                ctx.stroke();
            } else if (obs.type === "crater") {
                ctx.fillStyle = "#1e293b";
                ctx.beginPath();
                ctx.ellipse(obs.x, obs.y + 1, obs.width / 2, obs.height / 2 + 2, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = "#475569";
                ctx.lineWidth = 1.5;
                ctx.stroke();
            } else if (obs.type === "barrier") {
                const bx = obs.x - obs.width / 2;
                const by = obs.y - obs.height;
                ctx.fillStyle = "#ef4444";
                ctx.fillRect(bx, by, obs.width, obs.height);

                // Hazard stripes
                ctx.fillStyle = "#fbbf24";
                ctx.fillRect(bx, by + 5, obs.width, 5);
                ctx.fillRect(bx, by + 17, obs.width, 5);

                ctx.strokeStyle = "#fecaca";
                ctx.lineWidth = 1;
                ctx.strokeRect(bx, by, obs.width, obs.height);
            }
        }
    }

    function drawMovingHazards() {
        for (const h of movingHazards) {
            if (h.type === "drone") {
                ctx.save();
                ctx.translate(h.x, h.y - h.height / 2);

                // Drone body
                ctx.fillStyle = "#334155";
                ctx.beginPath();
                ctx.ellipse(0, 0, h.width / 2, h.height / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#f87171";
                ctx.lineWidth = 1.5;
                ctx.stroke();

                // Warning core
                ctx.fillStyle = "#ef4444";
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            } else if (h.type === "rollingBoulder") {
                ctx.save();
                ctx.translate(h.x, h.y - h.radius);
                ctx.rotate(h.angle);

                ctx.fillStyle = "#64748b";
                ctx.beginPath();
                ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#94a3b8";
                ctx.lineWidth = 2;
                ctx.stroke();

                // Rotation crack detail
                ctx.strokeStyle = "#334155";
                ctx.beginPath();
                ctx.moveTo(-h.radius * 0.6, -2);
                ctx.lineTo(h.radius * 0.5, 4);
                ctx.stroke();
                ctx.restore();
            } else if (h.type === "laserGate") {
                // Emitter base
                ctx.fillStyle = "#475569";
                ctx.fillRect(h.x - 10, h.y - 6, 20, 6);

                if (h.isActive) {
                    ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
                    ctx.fillRect(h.x - h.width / 2, h.y - h.height, h.width, h.height - 6);
                    ctx.fillStyle = "#f87171";
                    ctx.fillRect(h.x - 2, h.y - h.height, 4, h.height - 6);
                }
            }
        }
    }

    function drawPlayer() {
        ctx.save();
        ctx.translate(player.x, player.y + player.landingOffset);
        ctx.rotate(player.tilt);

        const bodyBottom = -player.wheelRadius;
        const bodyTop = bodyBottom - player.height;

        // Jump-thruster glow underneath when ascending
        if (!player.isGrounded && player.vy < -40) {
            ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
            ctx.beginPath();
            ctx.moveTo(-10, bodyBottom);
            ctx.lineTo(10, bodyBottom);
            ctx.lineTo(0, bodyBottom + 10 + Math.random() * 5);
            ctx.closePath();
            ctx.fill();
        }

        // Thruster flame when accelerating
        if (player.isAccelerating) {
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(-player.width / 2, bodyBottom - 6);
            ctx.lineTo(-player.width / 2 - (10 + Math.random() * 8), bodyBottom - 10);
            ctx.lineTo(-player.width / 2, bodyBottom - 14);
            ctx.closePath();
            ctx.fill();
        }

        // Rover chassis
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.moveTo(-player.width / 2, bodyBottom);
        ctx.lineTo(player.width / 2, bodyBottom);
        ctx.lineTo(player.width / 2 - 6, bodyTop + 8);
        ctx.lineTo(-player.width / 2 + 8, bodyTop + 6);
        ctx.closePath();
        ctx.fill();

        // Accent stripe
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-player.width / 2 + 6, bodyBottom - 7, player.width - 14, 3);

        // Cockpit canopy
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.moveTo(-6, bodyTop + 7);
        ctx.lineTo(14, bodyTop + 7);
        ctx.lineTo(8, bodyTop - 2);
        ctx.lineTo(-2, bodyTop - 2);
        ctx.closePath();
        ctx.fill();

        // Headlight beam
        const beamGrad = ctx.createLinearGradient(player.width / 2, bodyBottom - 10, player.width / 2 + 85, bodyBottom - 10);
        beamGrad.addColorStop(0, "rgba(186, 230, 253, 0.35)");
        beamGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(player.width / 2, bodyBottom - 12);
        ctx.lineTo(player.width / 2 + 85, bodyBottom - 26);
        ctx.lineTo(player.width / 2 + 85, bodyBottom + 2);
        ctx.closePath();
        ctx.fill();

        // Brake tail-light
        ctx.fillStyle = player.isBraking ? "#ef4444" : "#7f1d1d";
        ctx.fillRect(-player.width / 2, bodyBottom - 11, 4, 5);

        // Wheels
        drawWheel(-player.width * 0.3, -player.wheelRadius, player.wheelRadius, player.wheelAngle);
        drawWheel(player.width * 0.3, -player.wheelRadius, player.wheelRadius, player.wheelAngle);

        ctx.restore();
    }

    const hudButtons = {
        pause: { x: 112, y: 18, w: 64, h: 24 },
        restart: { x: 184, y: 18, w: 68, h: 24 }
    };

    canvas.addEventListener("click", (e) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = LOGICAL_WIDTH / rect.width;
        const scaleY = LOGICAL_HEIGHT / rect.height;
        const cx = (e.clientX - rect.left) * scaleX;
        const cy = (e.clientY - rect.top) * scaleY;

        const p = hudButtons.pause;
        if (cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h && !raceFinished) {
            isPaused = !isPaused;
        }
        const r = hudButtons.restart;
        if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) {
            resetRace();
        }
    });

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const tenths = Math.floor((seconds * 10) % 10);
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
    }

    function drawTrainingHints() {
        if (currentLevel !== 1) return;
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
        for (const hint of trainingHints) {
            ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
            const textW = ctx.measureText(hint.text).width + 20;
            ctx.fillRect(hint.x - textW / 2, hint.y - 16, textW, 24);
            ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
            ctx.lineWidth = 1;
            ctx.strokeRect(hint.x - textW / 2, hint.y - 16, textW, 24);

            ctx.fillStyle = "#bae6fd";
            ctx.fillText(hint.text, hint.x, hint.y);
        }
        ctx.restore();
    }

    function drawTitleOverlay() {
        const distanceM = Math.max(0, Math.floor((player.x - START_X) / 10));
        const totalM = Math.floor((FINISH_X - START_X) / 10);
        const progress = Math.max(0, Math.min(1, (player.x - START_X) / (FINISH_X - START_X)));
        const speedKmh = Math.abs(Math.round(player.vx * 0.35));
        const speedRatio = Math.min(1, Math.abs(player.vx) / player.maxSpeed);

        // Top-left: Race Timer
        ctx.textAlign = "left";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px system-ui, -apple-system, sans-serif";
        ctx.fillText("TIME", 32, 28);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
        ctx.fillText(formatTime(raceTime), 32, 50);

        // HUD Pause & Restart buttons
        for (const [key, btn] of Object.entries(hudButtons)) {
            ctx.fillStyle = key === "pause" && isPaused ? "rgba(56, 189, 248, 0.25)" : "rgba(30, 41, 59, 0.85)";
            ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 1;
            ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);

            ctx.textAlign = "center";
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
            const label = key === "pause" ? (isPaused ? "RESUME" : "PAUSE") : "RESTART";
            ctx.fillText(label, btn.x + btn.w / 2, btn.y + 16);
        }

        // Top-right: Speedometer bar
        const spdBarW = 130;
        const spdBarH = 8;
        const spdBarX = LOGICAL_WIDTH - 32 - spdBarW;
        const spdBarY = 38;
        ctx.textAlign = "right";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px system-ui, -apple-system, sans-serif";
        ctx.fillText(`SPEED: ${speedKmh} km/h`, LOGICAL_WIDTH - 32, 28);
        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fillRect(spdBarX, spdBarY, spdBarW, spdBarH);
        ctx.fillStyle = speedRatio > 0.8 ? "#f59e0b" : "#38bdf8";
        ctx.fillRect(spdBarX, spdBarY, spdBarW * speedRatio, spdBarH);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1;
        ctx.strokeRect(spdBarX, spdBarY, spdBarW, spdBarH);

        ctx.textAlign = "center";
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 30px system-ui, -apple-system, sans-serif";
        ctx.fillText("LUNAR RACER", LOGICAL_WIDTH / 2, 32);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
        ctx.fillText(levelName, LOGICAL_WIDTH / 2, 45);

        // Progress bar
        const barW = 280;
        const barH = 8;
        const barX = (LOGICAL_WIDTH - barW) / 2;
        const barY = 48;

        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = raceFinished ? "#22c55e" : "#38bdf8";
        ctx.fillRect(barX, barY, barW * progress, barH);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, barH);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "13px system-ui, -apple-system, sans-serif";
        ctx.fillText(
            `Distance: ${distanceM}m / ${totalM}m (${Math.round(progress * 100)}%)  •  Speed: ${speedKmh} km/h  •  Score: ${score} (x${jumpStreak})`,
            LOGICAL_WIDTH / 2,
            72
        );

        if (landingMessageTimer > 0 && landingMessage) {
            ctx.fillStyle = landingMessageColor;
            ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
            ctx.fillText(landingMessage, LOGICAL_WIDTH / 2, 98);
        }

        if (raceFinished) {
            ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
            ctx.fillRect(LOGICAL_WIDTH / 2 - 190, LOGICAL_HEIGHT / 2 - 55, 380, 100);
            ctx.strokeStyle = "#22c55e";
            ctx.lineWidth = 2;
            ctx.strokeRect(LOGICAL_WIDTH / 2 - 190, LOGICAL_HEIGHT / 2 - 55, 380, 100);

            ctx.fillStyle = "#22c55e";
            ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
            ctx.fillText("COURSE COMPLETE!", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 20);
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 17px system-ui, -apple-system, sans-serif";
            ctx.fillText(`Time: ${formatTime(raceTime)}  •  Final Score: ${score}`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 8);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "14px system-ui, -apple-system, sans-serif";
            ctx.fillText(
                currentLevel < 5 ? `Press N for Level ${currentLevel + 1}  •  R to Replay` : "All 5 Levels Complete! Press R to Replay  •  1-5 to Select",
                LOGICAL_WIDTH / 2,
                LOGICAL_HEIGHT / 2 + 32
            );
        }

        if (gameState === "start") {
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.fillRect(LOGICAL_WIDTH / 2 - 210, LOGICAL_HEIGHT / 2 - 65, 420, 130);
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.strokeRect(LOGICAL_WIDTH / 2 - 210, LOGICAL_HEIGHT / 2 - 65, 420, 130);

            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
            ctx.fillText("READY TO RACE", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 22);
            ctx.fillStyle = "#cbd5e1";
            ctx.font = "14px system-ui, -apple-system, sans-serif";
            ctx.fillText(`${levelName}  •  Unlocked: 1–${unlockedLevel}`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 8);
            ctx.fillStyle = "#22c55e";
            ctx.font = "bold 15px system-ui, -apple-system, sans-serif";
            ctx.fillText("Press SPACE or ENTER to Start", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 38);
        }

        if (gameState === "failure") {
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.fillRect(LOGICAL_WIDTH / 2 - 190, LOGICAL_HEIGHT / 2 - 55, 380, 105);
            ctx.strokeStyle = "#ef4444";
            ctx.lineWidth = 2;
            ctx.strokeRect(LOGICAL_WIDTH / 2 - 190, LOGICAL_HEIGHT / 2 - 55, 380, 105);

            ctx.fillStyle = "#ef4444";
            ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
            ctx.fillText("MISSION FAILED", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 14);
            ctx.fillStyle = "#cbd5e1";
            ctx.font = "14px system-ui, -apple-system, sans-serif";
            ctx.fillText("Fell into a Lunar Chasm!", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 12);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
            ctx.fillText("Press R or SPACE for Instant Restart", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 36);
        }

        if (isPaused && !raceFinished) {
            ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
            ctx.fillRect(LOGICAL_WIDTH / 2 - 170, LOGICAL_HEIGHT / 2 - 48, 340, 92);
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.strokeRect(LOGICAL_WIDTH / 2 - 170, LOGICAL_HEIGHT / 2 - 48, 340, 92);

            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
            ctx.fillText("PAUSED", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 8);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "14px system-ui, -apple-system, sans-serif";
            ctx.fillText("Press P / Esc to Resume  •  R to Restart", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 22);
        }

        // Bottom keyboard instructions bar
        ctx.fillStyle = "rgba(9, 13, 22, 0.78)";
        ctx.fillRect(0, LOGICAL_HEIGHT - 24, LOGICAL_WIDTH, 24);
        ctx.textAlign = "center";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px system-ui, -apple-system, sans-serif";
        ctx.fillText(
            "Move: ←/→ or A/D   •   Jump: Space/W/↑   •   Balance: ←/→ (Air)   •   Pause: P   •   Restart: R   •   Mute: M   •   Levels: 1–5",
            LOGICAL_WIDTH / 2,
            LOGICAL_HEIGHT - 8
        );
    }

    function render() {
        ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        drawSpaceSky();
        drawPlanets();
        drawMountains();
        drawLunarSurface();
        drawDustParticles();

        ctx.save();
        ctx.translate(-cameraX, 0);
        drawTrackBoundaries();
        drawTrack();
        drawTrainingHints();
        drawObstacles();
        drawMovingHazards();
        drawLandingDust();
        drawPlayer();
        ctx.restore();

        drawTitleOverlay();
    }

    function gameLoop(timestamp) {
        if (!lastTime) {
            lastTime = timestamp;
        }
        const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
        lastTime = timestamp;

        update(dt, timestamp / 1000);
        render();

        requestAnimationFrame(gameLoop);
    }

    requestAnimationFrame(gameLoop);
})();
