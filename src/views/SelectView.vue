<template>
  <header>
    <div>
      <h1>Välj ditt program</h1>
      <p>Valt program: {{ selectedProgram }}</p>
    </div>
  </header>

  <main>
    <div class="grid-container">
      <div class="grid-item" v-for="program in programs" :key="program">
        <button
          type="button"
          class="small_btn"
          :class="{ taken: isTakenByOther(program), mine: isMine(program) }"
          :disabled="isTakenByOther(program)"
          @click="chooseProgram(program)"
        >
          {{ program }}
        </button>
      </div>
    </div>

    <div class="lobby-actions">
      <button type="button" class="arena_btn" @click="goToArena">
        Gå till arena
      </button>
    </div>
    <div class="lobby-actions">
      <button type="button" class="start_btn" @click="goToStart">
        Lobby
      </button>
    </div>
  </main>
</template>


<script scoped>
import { socket } from '@/socket';

export default {
  name: 'SelectView',

  data() {
    return {
      programs: ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'TM'],
      roomId: this.$route.params.id || 'test',
      takenPrograms: {},
      mySocketId: socket.id || null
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

    // socket.id is not set until the connection opens
    socket.on('connect', this.handleConnect);
    socket.on('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.on('startGame', this.handleStartGame);
    socket.emit('joinRoom', this.roomId);
  },

  beforeUnmount() {
    socket.off('connect', this.handleConnect);
    socket.off('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.off('startGame', this.handleStartGame);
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

.small_btn {
  width: 100%;
  min-height: 110px;
  font-size: 1.5rem;
  font-weight: bold;
  cursor: pointer;
}

.small_btn:hover:not(:disabled) {
   background-color: lightskyblue;
   cursor: pointer;
}

.small_btn.taken {
  background-color: #d3d3d3;
  color: #777;
  opacity: 0.55;
  cursor: not-allowed;
}

.small_btn.mine {
  background-color: lightskyblue;
  border: 3px solid #0055aa;
}

.lobby-actions {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}

.arena_btn,
.start_btn,
.lobby_btn {
  padding: 14px 32px;
  font-size: 1.15rem;
  font-weight: bold;
  cursor: pointer;
}

.arena_btn:hover,
.start_btn:hover,
.lobby_btn:hover {
   background-color: lightskyblue;
   cursor: pointer;
}
</style>