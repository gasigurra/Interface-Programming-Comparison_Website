<template>
  <Teleport to="body">
    <div class="pixel-ash-backdrop" aria-hidden="true">
      <canvas ref="ashCanvas" class="pixel-ash"></canvas>
    </div>
  </Teleport>
</template>

<script>
const ASH_PIXEL_SIZE = 4;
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

export default {
  name: 'PixelAsh',
  mounted() {
    const ashCanvas = this.$refs.ashCanvas;
    this.ashCtx = ashCanvas ? ashCanvas.getContext('2d') : null;
    if (!this.ashCtx) {
      return;
    }

    this.ashCols = 0;
    this.ashRows = 0;
    this.ashParticles = [];
    this.rafId = null;
    this.lastFrameTime = 0;

    this.motionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    this.reducedMotion = Boolean(this.motionQuery?.matches);

    this.handleResize = () => {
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

      this.lastFrameTime = performance.now();
      const loop = (now) => {
        if (this.reducedMotion || document.hidden) {
          this.rafId = null;
          return;
        }

        if (now - this.lastFrameTime >= ASH_FRAME_INTERVAL_MS) {
          this.lastFrameTime = now - ((now - this.lastFrameTime) % ASH_FRAME_INTERVAL_MS);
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
.pixel-ash-backdrop {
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
</style>

<style>
@supports selector(:has(*)) {
  body:has(.pixel-ash-backdrop) #app {
    position: relative;
    z-index: 1;
  }

  body:has(.pixel-ash-backdrop) .pixel-ash-backdrop {
    z-index: 0;
  }
}
</style>