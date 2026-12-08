<template>
  <header>
    <div>
      <h1>Välj ditt program</h1>
      <p>Rumskod: {{ roomId }}</p>
      <p v-if="!errorMessage">Valt program: {{ selectedProgram || 'Inget valt' }}</p>
    </div>
  </header>

  <main>
    <p v-if="errorMessage" role="alert" class="error-message">
      {{ errorMessage }}
    </p>

    <template v-else>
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
    </template>

    <div class="lobby-actions">
      <button type="button" class="start_btn" @click="goToStart">
        Lobby
      </button>
    </div>
  </main>
</template>


<script>
import { socket } from '@/socket';

export default {
  name: 'SelectView',

  data() {
    return {
      programs: ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'TM'],
      roomId: String(this.$route.params.id || 'TEST').trim().toUpperCase(),
      takenPrograms: {},
      mySocketId: socket.id || null,
      errorMessage: '',
      goingToArena: false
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
      this.$router.push({ name: 'ArenaView', params: { id: this.roomId } });
    };
    this.handleRoomError = (error) => {
      this.errorMessage = error?.message || 'Kunde inte ansluta till rummet.';
    };

    socket.on('connect', this.handleConnect);
    socket.on('roomJoined', this.handleRoomJoined);
    socket.on('selectedProgramsUpdate', this.handleProgramsUpdate);
    socket.on('startGame', this.handleStartGame);
    socket.on('roomError', this.handleRoomError);

    if (socket.connected) {
      this.mySocketId = socket.id;
      socket.emit('joinRoom', this.roomId);
    }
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
.error-message {
  margin-top: 24px;
  text-align: center;
  color: #b00020;
  font-size: 1.2rem;
  font-weight: bold;
}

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