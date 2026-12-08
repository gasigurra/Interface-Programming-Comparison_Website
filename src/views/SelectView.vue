<template>
  <header>
    <ResponsiveNav v-bind:hideNav="hideNav">
        <button type = "button" class = "language_btn" v-on:click="switchLanguage">
          {{ uiLabels.changeLanguage }}
        </button>
    </ResponsiveNav>
    <div>
      <h1>{{ uiLabels.chooseprogram }}</h1>
      <p>{{ uiLabels.chosenprogram }}: {{ selectedProgram }}</p>
    </div>
  </header>

  <main>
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

    <div class="lobby-actions">
      <button type="button" class="arena_btn" @click="goToArena">
        {{ uiLabels.gotoarena }}
      </button>
    </div>
    <div class="lobby-actions">
      <button type="button" class="start_btn" @click="goToStart">
        {{ uiLabels.gotolobby }}
      </button>
    </div>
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
      programs: ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'X'],
      roomId: this.$route.params.id || 'test',
      takenPrograms: {},
      mySocketId: socket.id || null,
      uiLabels: {},
      lang: localStorage.getItem( "lang") || "en",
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
    };
    this.handleProgramsUpdate = (taken) => {
      this.takenPrograms = taken;
    };
    this.handleStartGame = () => {
      this.$router.push({ name: 'ArenaView', params: { id: this.roomId } });
    };
    this.handleUiLabels = (labels) => {
      this.uiLabels = labels;
    };

    // socket.id is not set until the connection opens
    socket.on('connect', this.handleConnect);
    socket.on('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.on('startGame', this.handleStartGame);
    socket.on('uiLabels', this.handleUiLabels);   

    socket.emit('joinRoom', this.roomId);
    socket.emit('getUILabels', this.lang);
  },

  beforeUnmount() {
    socket.off('connect', this.handleConnect);
    socket.off('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.off('startGame', this.handleStartGame);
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
  width: 75%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;
}

.grid-item {
  display: flex;
}

/* Button styling */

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
   box-shadow:0 8px 16px 0 rgba(0,0,0,0.6);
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

.small_btn.mine.X {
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
.start_btn:hover{
   cursor: pointer;
   box-shadow:0 8px 16px 0 rgba(0,0,0,0.6);
   filter: brightness(1.12);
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
  color: #fff;
}

.small_btn.F:hover:not(:disabled) {
  background-color: #f9b233;
  color: #111;
}

.small_btn.Q:hover:not(:disabled) {
  background-color: #7c468f;
  color: #fff;
}

.small_btn.X:hover:not(:disabled) {
  background-color: #8fcf1d;
  color: #111;
}

</style>