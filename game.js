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

    const stars = Array.from({ length: 80 }, () => ({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * (LOGICAL_HEIGHT * 0.72),
        radius: Math.random() * 1.6 + 0.5,
        alpha: Math.random() * 0.6 + 0.3,
        twinkleSpeed: Math.random() * 1.5 + 0.5
    }));

    let lastTime = 0;

    function update(dt, elapsedSeconds) {
        for (const star of stars) {
            star.alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSeconds * star.twinkleSpeed + star.x));
        }
    }

    function drawBackground() {
        const skyGradient = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
        skyGradient.addColorStop(0, "#05070d");
        skyGradient.addColorStop(0.7, "#0d1526");
        skyGradient.addColorStop(1, "#182238");

        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

        for (const star of stars) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha.toFixed(2)})`;
            ctx.fill();
        }
    }

    function drawLunarSurface() {
        const horizonY = LOGICAL_HEIGHT * 0.76;

        ctx.fillStyle = "#2b3547";
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_HEIGHT);
        ctx.lineTo(0, horizonY);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.25, horizonY - 22, LOGICAL_WIDTH * 0.5, horizonY + 8);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.75, horizonY + 34, LOGICAL_WIDTH, horizonY - 10);
        ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.25, horizonY - 22, LOGICAL_WIDTH * 0.5, horizonY + 8);
        ctx.quadraticCurveTo(LOGICAL_WIDTH * 0.75, horizonY + 34, LOGICAL_WIDTH, horizonY - 10);
        ctx.stroke();
    }

    function drawTitleOverlay() {
        ctx.textAlign = "center";

        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 52px system-ui, -apple-system, sans-serif";
        ctx.fillText("LUNAR RACER", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.38);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = "18px system-ui, -apple-system, sans-serif";
        ctx.fillText("Canvas Initialized • Phase 1 Ready", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.48);
    }

    function render() {
        ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        drawBackground();
        drawLunarSurface();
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
