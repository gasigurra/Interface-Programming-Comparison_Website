<template>
  <Teleport to="body">
    <div class="pixel-fire-backdrop" aria-hidden="true">
      <canvas ref="ashCanvas" class="pixel-ash"></canvas>
      <canvas ref="fireCanvas" class="pixel-fire"></canvas>
    </div>
  </Teleport>
</template>

<script>
const PIXEL_SIZE = 8;
const ASH_PIXEL_SIZE = 4;
const FIRE_FRAME_INTERVAL_MS = 1000 / 18;
const ASH_FRAME_INTERVAL_MS = 1000 / 18;

const ASH_COLORS = [
  'rgba(38, 18, 18, 0.72)',
  'rgba(64, 38, 36, 0.65)',
  'rgba(110, 82, 78, 0.58)',
  'rgba(168, 140, 134, 0.52)',
  'rgba(210, 188, 180, 0.45)'
];

const EMBER_PALETTE = [
  { core: [255, 92, 20], glow: [255, 70, 10] },
  { core: [255, 145, 28], glow: [255, 110, 18] },
  { core: [255, 198, 58], glow: [255, 140, 24] },
  { core: [255, 232, 130], glow: [255, 175, 40] }
];

const PALETTE = [
  [0, 0, 0, 0],
  [58, 4, 12, 36],
  [88, 6, 16, 85],
  [118, 8, 20, 140],
  [143, 9, 24, 190],
  [164, 12, 34, 225],
  [177, 15, 46, 245],
  [196, 24, 30, 255],
  [214, 40, 0, 255],
  [224, 58, 0, 255],
  [235, 86, 0, 255],
  [244, 104, 0, 255],
  [255, 123, 0, 255],
  [255, 142, 0, 255],
  [255, 162, 0, 255],
  [255, 180, 18, 255],
  [255, 200, 46, 255],
  [255, 214, 74, 255],
  [255, 228, 107, 255],
  [255, 234, 130, 255],
  [255, 239, 150, 255],
  [255, 242, 168, 255],
  [255, 244, 179, 255],
  [255, 246, 189, 255]
];

export default {
  name: 'PixelFire',
  mounted() {
    const canvas = this.$refs.fireCanvas;
    if (!canvas) {
      return;
    }

    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      return;
    }

    this.cols = 0;
    this.rows = 0;
    this.heat = null;
    this.colProfiles = null;
    this.imageData = null;
    this.rafId = null;
    this.lastFireFrameTime = 0;
    this.lastAshFrameTime = 0;
    this.tick = 0;

    const ashCanvas = this.$refs.ashCanvas;
    this.ashCtx = ashCanvas ? ashCanvas.getContext('2d') : null;
    this.ashCols = 0;
    this.ashRows = 0;
    this.ashParticles = [];

    this.motionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    this.reducedMotion = Boolean(this.motionQuery?.matches);

    this.handleResize = () => {
      this.initGrid();
      this.initAsh();
    };

    this.handleVisibilityChange = () => {
      if (document.hidden) {
        this.stopLoop();
      } else if (!this.reducedMotion) {
        this.startLoop();
      }
    };

    this.handleMotionChange = (event) => {
      this.reducedMotion = event.matches;
      if (this.reducedMotion) {
        this.stopLoop();
      } else if (!document.hidden) {
        this.startLoop();
      }
    };

    this.initGrid();
    this.initAsh();

    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.motionQuery?.addEventListener) {
      this.motionQuery.addEventListener('change', this.handleMotionChange);
    }

    if (!this.reducedMotion && !document.hidden) {
      this.startLoop();
    }
  },
  beforeUnmount() {
    this.stopLoop();
    if (this.handleResize) {
      window.removeEventListener('resize', this.handleResize);
    }
    if (this.handleVisibilityChange) {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (this.motionQuery?.removeEventListener && this.handleMotionChange) {
      this.motionQuery.removeEventListener('change', this.handleMotionChange);
    }
  },
  methods: {
    initGrid() {
      const canvas = this.$refs.fireCanvas;
      if (!canvas || !this.ctx) {
        return;
      }

      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || Math.round(window.innerHeight * 0.25);

      this.cols = Math.max(40, Math.ceil(width / PIXEL_SIZE));
      this.rows = Math.max(16, Math.ceil(height / PIXEL_SIZE));

      canvas.width = this.cols;
      canvas.height = this.rows;

      this.heat = new Float32Array(this.cols * this.rows);
      this.colProfiles = new Float32Array(this.cols);
      this.imageData = this.ctx.createImageData(this.cols, this.rows);

      const preWarmSteps = this.rows * 2;
      for (let i = 0; i < preWarmSteps; i++) {
        this.stepFire();
      }
      this.drawFire();
    },
    stepFire() {
      const { cols, rows, heat, colProfiles } = this;
      if (!heat || !colProfiles || cols === 0 || rows === 0) {
        return;
      }

      this.tick += 1;
      const maxHeat = PALETTE.length - 1;
      const bottomOffset = (rows - 1) * cols;

      // Seed bottom row with lively multi-wave height profiles for varied, dancing flame tongues
      for (let x = 0; x < cols; x++) {
        const rawProfile =
          0.5 +
          0.24 * Math.sin(x * 0.075 + this.tick * 0.12) +
          0.16 * Math.sin(x * 0.17 - this.tick * 0.17) +
          0.1 * Math.sin(x * 0.31 + this.tick * 0.23);
        const profile = Math.max(0, Math.min(1, rawProfile));
        colProfiles[x] = profile;

        const seed = maxHeat * (0.56 + 0.32 * profile + 0.18 * Math.random());
        heat[bottomOffset + x] = Math.min(maxHeat, seed);
      }

      const baseDecayScale = maxHeat / (rows * 0.8);
      const taperLimit = rows * 0.18;

      for (let y = 0; y < rows - 1; y++) {
        const dstRow = y * cols;
        const srcRow = (y + 1) * cols;
        const topTaper = y < taperLimit ? (1 - y / taperLimit) * (maxHeat * 0.12) : 0;

        for (let x = 0; x < cols; x++) {
          const wind = Math.floor(Math.random() * 3) - 1;
          const srcX = (x + wind + cols) % cols;
          const colDecayScale = baseDecayScale * (1.52 - 0.85 * colProfiles[x]);
          const decay = (Math.random() * 1.9 + 0.15) * colDecayScale + topTaper;
          const propagated = heat[srcRow + srcX] - decay;
          heat[dstRow + x] = propagated > 0 ? propagated : 0;
        }
      }
    },
    drawFire() {
      const { cols, rows, heat, imageData, ctx } = this;
      if (!heat || !imageData || !ctx) {
        return;
      }

      const maxHeat = PALETTE.length - 1;
      const data = imageData.data;
      const total = cols * rows;

      for (let i = 0; i < total; i++) {
        const idx = Math.max(0, Math.min(maxHeat, Math.round(heat[i])));
        const color = PALETTE[idx];
        const px = i * 4;
        data[px] = color[0];
        data[px + 1] = color[1];
        data[px + 2] = color[2];
        data[px + 3] = color[3];
      }

      ctx.putImageData(imageData, 0, 0);
    },
    createAshParticle(spawnAtTop = false) {
      const isEmber = Math.random() < 0.42;
      const base = {
        isEmber,
        x: Math.random() * this.ashCols,
        y: spawnAtTop ? -(Math.random() * 4 + 1) : Math.random() * this.ashRows,
        vx: (Math.random() - 0.45) * 0.16,
        swaySpeed: 0.04 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2
      };

      if (isEmber) {
        const size = Math.random() < 0.3 ? 2 : 1;
        return {
          ...base,
          vy: 0.26 + Math.random() * 0.46,
          swayAmp: 0.18 + Math.random() * 0.27,
          w: size,
          h: size,
          ember: EMBER_PALETTE[Math.floor(Math.random() * EMBER_PALETTE.length)],
          flickerPhase: Math.random() * Math.PI * 2,
          flickerSpeed: 0.14 + Math.random() * 0.18,
          baseAlpha: 0.75 + Math.random() * 0.25
        };
      }

      return {
        ...base,
        vy: 0.22 + Math.random() * 0.43,
        swayAmp: 0.12 + Math.random() * 0.35,
        w: Math.random() < 0.35 ? 2 : 1,
        h: Math.random() < 0.25 ? 2 : 1,
        color: ASH_COLORS[Math.floor(Math.random() * ASH_COLORS.length)]
      };
    },
    initAsh() {
      const ashCanvas = this.$refs.ashCanvas;
      if (!ashCanvas || !this.ashCtx) {
        return;
      }

      const width = ashCanvas.clientWidth || window.innerWidth;
      const height = ashCanvas.clientHeight || window.innerHeight;

      this.ashCols = Math.max(80, Math.ceil(width / ASH_PIXEL_SIZE));
      this.ashRows = Math.max(60, Math.ceil(height / ASH_PIXEL_SIZE));

      ashCanvas.width = this.ashCols;
      ashCanvas.height = this.ashRows;

      const count = Math.max(50, Math.min(140, Math.round((width * height) / 14000)));
      this.ashParticles = [];
      for (let i = 0; i < count; i++) {
        this.ashParticles.push(this.createAshParticle(false));
      }
      this.drawAsh();
    },
    stepAsh() {
      if (!this.ashCtx || this.ashCols === 0 || this.ashRows === 0) {
        return;
      }

      for (let i = 0; i < this.ashParticles.length; i++) {
        const p = this.ashParticles[i];
        p.phase += p.swaySpeed;
        if (p.isEmber) {
          p.flickerPhase += p.flickerSpeed;
        }
        p.x += p.vx + Math.sin(p.phase) * p.swayAmp;
        p.y += p.vy;

        if (p.x < -2) {
          p.x = this.ashCols + 1;
        } else if (p.x > this.ashCols + 2) {
          p.x = -1;
        }

        if (p.y > this.ashRows + 2) {
          this.ashParticles[i] = this.createAshParticle(true);
        }
      }
    },
    drawAsh() {
      const { ashCtx, ashCols, ashRows, ashParticles } = this;
      if (!ashCtx || ashCols === 0 || ashRows === 0) {
        return;
      }

      ashCtx.clearRect(0, 0, ashCols, ashRows);
      for (let i = 0; i < ashParticles.length; i++) {
        const p = ashParticles[i];
        const rx = Math.round(p.x);
        const ry = Math.round(p.y);

        if (p.isEmber) {
          const flicker = 0.72 + 0.28 * Math.sin(p.flickerPhase);
          const { core, glow } = p.ember;
          const haloAlpha = (0.24 * flicker).toFixed(3);
          const coreAlpha = (p.baseAlpha * flicker).toFixed(3);

          ashCtx.fillStyle = `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, ${haloAlpha})`;
          ashCtx.fillRect(rx - 1, ry - 1, p.w + 2, p.h + 2);

          ashCtx.fillStyle = `rgba(${core[0]}, ${core[1]}, ${core[2]}, ${coreAlpha})`;
          ashCtx.fillRect(rx, ry, p.w, p.h);
        } else {
          ashCtx.fillStyle = p.color;
          ashCtx.fillRect(rx, ry, p.w, p.h);
        }
      }
    },
    startLoop() {
      if (this.rafId !== null) {
        return;
      }

      const nowInit = performance.now();
      this.lastFireFrameTime = nowInit;
      this.lastAshFrameTime = nowInit;
      const loop = (now) => {
        if (this.reducedMotion || document.hidden) {
          this.rafId = null;
          return;
        }

        if (now - this.lastFireFrameTime >= FIRE_FRAME_INTERVAL_MS) {
          this.lastFireFrameTime = now - ((now - this.lastFireFrameTime) % FIRE_FRAME_INTERVAL_MS);
          this.stepFire();
          this.drawFire();
        }

        if (now - this.lastAshFrameTime >= ASH_FRAME_INTERVAL_MS) {
          this.lastAshFrameTime = now - ((now - this.lastAshFrameTime) % ASH_FRAME_INTERVAL_MS);
          this.stepAsh();
          this.drawAsh();
        }

        this.rafId = requestAnimationFrame(loop);
      };

      this.rafId = requestAnimationFrame(loop);
    },
    stopLoop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }
};
</script>

<style scoped>
.pixel-fire-backdrop {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  pointer-events: none;
  z-index: -1;
  overflow: hidden;
}

.pixel-ash {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  display: block;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.pixel-fire {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 25vh;
  height: 25dvh;
  pointer-events: none;
  display: block;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
</style>

<style>
@supports selector(:has(*)) {
  body:has(.pixel-fire-backdrop) #app {
    position: relative;
    z-index: 1;
  }

  body:has(.pixel-fire-backdrop) .pixel-fire-backdrop {
    z-index: 0;
  }
}
</style>
