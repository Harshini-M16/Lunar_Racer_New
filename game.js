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

    const trackBounds = {
        left: 24,
        right: LOGICAL_WIDTH - 24,
        top: 72,
        bottom: LOGICAL_HEIGHT - 18
    };

    // Track segments: platforms, ramps, and slopes with intentional gaps between them
    const trackSegments = [
        // Starting platform
        { type: "platform", x1: 24, y1: 430, x2: 200, y2: 430 },
        // Upward launch ramp
        { type: "ramp", x1: 200, y1: 430, x2: 300, y2: 385 },
        // Gap 1: x=300 to x=370
        // Elevated mid platform
        { type: "platform", x1: 370, y1: 385, x2: 520, y2: 385 },
        // Downward slope
        { type: "slope", x1: 520, y1: 385, x2: 640, y2: 440 },
        // Gap 2: x=640 to x=710
        // Landing ramp + finish platform
        { type: "ramp", x1: 710, y1: 440, x2: 790, y2: 410 },
        { type: "platform", x1: 790, y1: 410, x2: 936, y2: 410 }
    ];

    const dustParticles = Array.from({ length: 24 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: LOGICAL_HEIGHT * 0.65 + Math.random() * (LOGICAL_HEIGHT * 0.3),
        radius: Math.random() * 1.8 + 0.6,
        vx: -(Math.random() * 14 + 6),
        alpha: Math.random() * 0.35 + 0.1
    }));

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

    function update(dt, elapsedSeconds) {
        if (dt > 0) {
            fps = Math.round(fps * 0.9 + (1 / dt) * 0.1);
        }
        animate(dt, elapsedSeconds);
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
        ctx.fillRect(36, 398, 4, 32);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(920, 378, 4, 32);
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

    function drawTitleOverlay() {
        ctx.textAlign = "center";

        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 40px system-ui, -apple-system, sans-serif";
        ctx.fillText("LUNAR RACER", LOGICAL_WIDTH / 2, 48);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "15px system-ui, -apple-system, sans-serif";
        ctx.fillText(`Phase 4 • Game Loop Active (${fps} FPS)`, LOGICAL_WIDTH / 2, 68);
    }

    function render() {
        ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        drawSpaceSky();
        drawPlanets();
        drawMountains();
        drawLunarSurface();
        drawDustParticles();
        drawTrackBoundaries();
        drawTrack();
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
