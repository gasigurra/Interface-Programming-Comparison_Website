<template>
  
    <ResponsiveNav v-bind:hideNav="hideNav">
        <button type = "button" class = "language_btn" v-on:click="switchLanguage">
          {{ uiLabels.changeLanguage }}
        </button>
    </ResponsiveNav>
    <div>
      <p>Rumskod: {{ roomId }}</p>
      <h1>{{ uiLabels.chooseprogram }}</h1>
      
    </div>
  

  <main>
    <p v-if="errorMessage" role="alert" class="error-message">
      {{ errorMessage }}
    </p>

    <template v-else>
      <section class="panel grid-box">
        <div class="grid-container">
          <div class="grid-item" v-for="program in programs" :key="program">
            <button
              type="button"
              class="small_btn"
              :class="[program, { taken: isTakenByOther(program), mine: isMine(program) }]"
              :disabled="isTakenByOther(program)"
              @click="chooseProgram(program)"
            >
              {{ program }}
            </button>
          </div>
        </div>
      </section>
    </template>

    <section class="panel actions-box">
      <div class="lobby-actions">
        <button v-if="!errorMessage" type="button" class="arena_btn btn-primary" :disabled="!selectedProgram" @click="goToArena">
          {{ uiLabels.gotoarena }}
        </button>
        <button type="button" class="start_btn" @click="goToStart">
          {{ uiLabels.gotolobby }}
        </button>
      </div>
    </section>
    
  </main>
  <PixelAsh />
</template>


<script>
import { socket } from '@/socket';
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelAsh from '../components/PixelAsh.vue';

export default {
  name: 'SelectView',
  components: {
    ResponsiveNav,
    PixelAsh
  },
  data() {
    return {
      programs: ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'X'],
      roomId: String(this.$route.params.id || 'TEST').trim().toUpperCase(),
      takenPrograms: {},
      mySocketId: socket.id || null,
      errorMessage: '',
      goingToArena: false,
      uiLabels: {},
      lang: localStorage.getItem('lang') || 'en',
      hideNav: true
    };
  },

  computed: {
    selectedProgram() {
      for (const program in this.takenPrograms) {
        if (this.takenPrograms[program] === this.mySocketId) {
          return program;
        }
      }
      return null;
    }
  },

  created() {
    this.handleConnect = () => {
      this.mySocketId = socket.id;
      socket.emit('joinRoom', this.roomId);
    };
    this.handleRoomJoined = ({ roomId }) => {
      this.roomId = roomId;
      this.errorMessage = '';
    };
    this.handleProgramsUpdate = (taken) => {
      this.takenPrograms = taken;
    };
    this.handleStartGame = () => {
      this.goingToArena = true;
      this.$router.push({
        name: 'ArenaView',
        params: { id: this.roomId },
        query: this.selectedProgram ? { program: this.selectedProgram } : {}
      });
    };
    this.handleRoomError = (error) => {
      this.errorMessage = error?.message || 'Kunde inte ansluta till rummet.';
    };
    this.handleUiLabels = (labels) => {
      this.uiLabels = labels;
    };

    socket.on('connect', this.handleConnect);
    socket.on('roomJoined', this.handleRoomJoined);
    socket.on('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.on('startGame', this.handleStartGame);
    socket.on('roomError', this.handleRoomError);
    socket.on('uiLabels', this.handleUiLabels);

    if (socket.connected) {
      this.mySocketId = socket.id;
      socket.emit('joinRoom', this.roomId);
    }

    socket.emit('getUILabels', this.lang);
  },

  beforeUnmount() {
    if (!this.goingToArena && !this.errorMessage) {
      socket.emit('leaveRoom', this.roomId);
    }
    socket.off('connect', this.handleConnect);
    socket.off('roomJoined', this.handleRoomJoined);
    socket.off('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.off('startGame', this.handleStartGame);
    socket.off('roomError', this.handleRoomError);
    socket.off('uiLabels', this.handleUiLabels);
  },

  methods: {
    chooseProgram(program) {
      socket.emit('selectProgram', { roomId: this.roomId, program });
    },
    isTakenByOther(program) {
      const owner = this.takenPrograms[program];
      return Boolean(owner && owner !== this.mySocketId);
    },
    isMine(program) {
      return this.takenPrograms[program] === this.mySocketId;
    },
    goToStart() {
      this.$router.push({ name: 'Start' });
    },
    goToArena() {
      if (!this.selectedProgram) return;
      socket.emit('startGame', this.roomId);
    },
    switchLanguage() {
      this.lang = this.lang === 'en' ? 'sv' : 'en';
      localStorage.setItem('lang', this.lang);
      socket.emit('getUILabels', this.lang);
    }
  }
};
</script>


<style scoped>
.grid-container {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;
}

.grid-item {
  display: flex;
  
}

.actions-box {
  display: flex;
  justify-content: center;
  align-items: center;
}

.lobby-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.small_btn {
  width: 100%;
  min-height: 110px;
  font-size: 1.5rem;
  font-weight: bold;
  cursor: pointer;
  border: none;
  border-radius: var(--radius-btn);
  font-family: "VT323", monospace;
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease, background-color 0.2s ease;
  background: #ffddce;
  color: #280000;
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),   /* bottom inner lip */
    0 6px 0 #4a0812;                          /* hard 3D drop edge */
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.2s ease;
}

.small_btn:hover:not(:disabled) {
  transform: translateY(+2px);
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 8px 0 #4a0812;
}

.start_btn {
  text-transform: uppercase;
  background-color: #ffddce;
  box-sizing: border-box;
  cursor: pointer;
  padding: 14px 32px;
  font-size: 1.15rem;
  font-weight: bold;
  border: none;
  border-radius: var(--radius-btn);
  font-family: "VT323", monospace;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.2s ease, filter 0.2s ease;
}

.start_btn:hover:not(:disabled) {
  transform: translateY(+2px);
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 8px 0 #4a0812;
}

.small_btn.taken {
  background-color: #d3d3d3;
  color: #777;
  opacity: 0.55;
  cursor: not-allowed;
}

.small_btn.mine {
  border: 3px solid #fff6cc;
  box-shadow:
    0 0 12px rgba(255, 223, 100, 0.9),
    0 0 24px rgba(255, 195, 50, 0.55),
    inset 0 0 8px rgba(255, 255, 255, 0.35);
}

.small_btn.mine.E,
.small_btn.E:hover:not(:disabled) {
  background: var(--prog-E);
  color: #111;
}

.small_btn.mine.ES,
.small_btn.ES:hover:not(:disabled) {
  background: var(--prog-ES);
  color: #111;
}

.small_btn.mine.I,
.small_btn.I:hover:not(:disabled) {
  background: var(--prog-I);
  color: #111;
}

.small_btn.mine.IT,
.small_btn.IT:hover:not(:disabled) {
  background: var(--prog-IT);
  color: #fff;
}

.small_btn.mine.K,
.small_btn.K:hover:not(:disabled) {
  background: var(--prog-K);
  color: #fff;
}

.small_btn.mine.W,
.small_btn.W:hover:not(:disabled) {
  background: var(--prog-W);
  color: #111;
}

.small_btn.mine.STS {
  background: var(--prog-STS);
  color: #8a52f8;
}

.small_btn.STS:hover:not(:disabled) {
  background: var(--prog-STS);
  color: #8a52f8;
}

.small_btn.mine.F,
.small_btn.F:hover:not(:disabled) {
  background: var(--prog-F);
  color: #111;
}

.small_btn.mine.Q,
.small_btn.Q:hover:not(:disabled) {
  background: var(--prog-Q);
  color: #fff;
}

.small_btn.mine.X,
.small_btn.X:hover:not(:disabled) {
  background: var(--prog-X);
  color: #111;
}
</style>