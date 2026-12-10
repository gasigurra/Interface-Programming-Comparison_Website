<template>
  <header>
    <ResponsiveNav v-bind:hideNav="hideNav">
        <button type = "button" class = "language_btn" v-on:click="switchLanguage">
          {{ uiLabels.changeLanguage }}
        </button>
    </ResponsiveNav>
    <div>
      <p>Rumskod: {{ roomId }}</p>
      <h1>{{ uiLabels.chooseprogram }}</h1>
      <p v-if="!errorMessage">{{ uiLabels.chosenprogram }}: {{ selectedProgram || uiLabels.notchosen }}</p>
    </div>
  </header>

  <main>
    <p v-if="errorMessage" role="alert" class="error-message">
      {{ errorMessage }}
    </p>

    <template v-else>
      <section class="section-box grid-box">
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

    <section class="section-box actions-box">
      <div class="lobby-actions">
        <button v-if="!errorMessage" type="button" class="arena_btn" :disabled="!selectedProgram" @click="goToArena">
          {{ uiLabels.gotoarena }}
        </button>
        <button type="button" class="start_btn" @click="goToStart">
          {{ uiLabels.gotolobby }}
        </button>
      </div>
    </section>
    
  </main>
</template>


<script>
import { socket } from '@/socket';
import ResponsiveNav from '@/components/ResponsiveNav.vue';

export default {
  name: 'SelectView',
  components: {
    ResponsiveNav
  },
  data() {
    return {
      programs: ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'TM'],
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
.error-message {
  margin-top: 24px;
  text-align: center;
  color: #b00020;
  font-size: 1.2rem;
  font-weight: bold;
}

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
  margin-top: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.actions-box .lobby-actions {
  margin-top: 0;
}

h1 {
  font-size: 4rem;
  font-weight: bold;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #eb9191;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  margin: 0.5rem 0 0.25rem;
}

p {
  font-size: 1.5rem;
  font-weight: bold;
  color: #eb9191;
  margin: 0.25rem 0 1rem;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  margin-bottom: 1rem;
}

.section-box {
  width: 80%;
  max-width: 960px;
  margin: 24px auto;
  padding: 24px;
  background-color: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  box-sizing: border-box;
}



/* Button styling */

.arena_btn{
  text-transform: uppercase;
  color: #fff6d6;
  background: linear-gradient(180deg, #e2b857 0%, #7d092d 100%);
  border: 2px solid #7d092d;
  border-radius: 10px;
  box-shadow:
    0 5px 0 #470318,
    0 8px 18px rgba(0, 0, 0, 0.45);
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.18s ease, filter 0.18s ease;
}

.start_btn{
  text-transform: uppercase;
  color: #e8d8d8;
  background-color: rgba(255, 255, 255, 0.06);
  border: 2px solid rgba(235, 145, 145, 0.45);
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.14s ease, background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.small_btn {
  width: 100%;
  min-height: 110px;
  font-size: 1.5rem;
  font-weight: bold;
  cursor: pointer;
  border-radius: 10px;
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease, background-color 0.2s ease;
}

.small_btn:hover:not(:disabled) {
  cursor: pointer;
  filter: brightness(1.12);
  box-shadow: 0 8px 16px 0 rgba(0, 0, 0, 0.6);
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

.small_btn.mine.E {
  background-color: #e21c79;
  color: #111;
}

.small_btn.mine.ES {
  background-color: #1c9e9c;
  color: #111;
}

.small_btn.mine.I {
  background-color: #f98001;
  color: #111;
}

.small_btn.mine.IT {
  background-color: #71002e;
  color: #fff;
}

.small_btn.mine.K {
  background-color: #004204;
  color: #fff;
}

.small_btn.mine.W {
  background-color: #4986bb;
  color: #111;
}

.small_btn.mine.STS {
  background-color: #000000;
  color: #fff;
}

.small_btn.mine.F {
  background-color: #f9b233;
  color: #111;
}

.small_btn.mine.Q {
  background-color: #7c468f;
  color: #fff;
}

.small_btn.mine.TM {
  background-color: #8fcf1d;
  color: #111;
}

.lobby-actions {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}

.arena_btn,
.start_btn{
  padding: 14px 32px;
  font-size: 1.15rem;
  font-weight: bold;
  cursor: pointer;
  border-radius: 10px;
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease, background-color 0.2s ease;
}

.arena_btn:hover,
.start_btn:hover {
  cursor: pointer;
  box-shadow: 0 8px 16px 0 rgba(0, 0, 0, 0.6);
  filter: brightness(1.12);
}

.arena_btn:disabled {
  background: #555;
  color: #aaa;
  border-color: #777;
  box-shadow: none;
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* Language button styling */

.language_btn {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 8px 16px;
  font-size: 1rem;
  cursor: pointer;
  font-weight: bold;
  border-radius: 10px;
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease, background-color 0.2s ease;
}

.language_btn:hover {
   cursor: pointer;
   box-shadow:0 8px 16px 0 rgba(0,0,0,0.6);
   filter: brightness(1.12);
}

/* Specific hover colors for each program button */

.small_btn.E:hover:not(:disabled) {
  background-color: #e21c79;
  color: #111;
}

.small_btn.ES:hover:not(:disabled) {
  background-color: #1c9e9c;
  color: #111;
}

.small_btn.I:hover:not(:disabled) {
  background-color: #f98001;
  color: #111;
}

.small_btn.IT:hover:not(:disabled) {
  background-color: #71002e;
  color: #fff;
}

.small_btn.K:hover:not(:disabled) {
  background-color: #004204;
  color: #fff;
}

.small_btn.W:hover:not(:disabled) {
  background-color: #4986bb;
  color: #111;
}

.small_btn.STS:hover:not(:disabled) {
  background-color: #000000;
  color: #8a52f8;
}

.small_btn.F:hover:not(:disabled) {
  background-color: #f9b233;
  color: #111;
}

.small_btn.Q:hover:not(:disabled) {
  background-color: #7c468f;
  color: #fff;
}

.small_btn.TM:hover:not(:disabled) {
  background-color: #8fcf1d;
  color: #111;
}

</style>