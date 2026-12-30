<template>
  <main class="dev-page">
    <template v-if="!authenticated">
      <h1>Dev / Dispatcher</h1>
      <form class="auth-form" @submit.prevent="submitCode">
        <input
          v-model="codeInput"
          type="password"
          placeholder="Ange dev-kod"
          autocomplete="off"
        />
        <button type="submit">Logga in</button>
      </form>
      <p v-if="authError" class="error">{{ authError }}</p>
    </template>

    <template v-else>
      <div class="dev-header">
        <h1>Dev / Dispatcher</h1>
        <div class="dev-actions">
          <button type="button" @click="requestState">Uppdatera</button>
          <button type="button" @click="logout">Logga ut</button>
        </div>
      </div>

      <p v-if="actionMessage" class="status-message">{{ actionMessage }}</p>

      <section class="dev-section">
        <h2>Serverstatus</h2>
        <div v-if="server" class="stats-grid">
          <p>Anslutna spelare: <strong>{{ server.playerSockets }}</strong></p>
          <p>Anslutna devs: <strong>{{ server.devSockets }}</strong></p>
          <p>
            Rum: <strong>{{ server.totalRooms }}</strong>
            (select: {{ server.roomsByStatus.select }},
            playing: {{ server.roomsByStatus.playing }},
            finished: {{ server.roomsByStatus.finished }})
          </p>
          <p>Uptime: <strong>{{ formattedUptime }}</strong></p>
        </div>
        <p v-else>Väntar på serverdata...</p>
      </section>

      <section class="dev-section">
        <h2>Rum</h2>
        <table v-if="rooms.length > 0" class="rooms-table">
          <thead>
            <tr>
              <th>Rumskod</th>
              <th>Status</th>
              <th>Valda program / anslutna</th>
              <th>Spelade drag</th>
              <th>Åtgärd</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="room in rooms" :key="room.roomId">
              <td>{{ room.roomId }}</td>
              <td>{{ room.status }}</td>
              <td>{{ formatPrograms(room) }}</td>
              <td>{{ formatMoves(room) }}</td>
              <td>
                <button type="button" @click="deleteOrResetRoom(room.roomId)">
                  {{ room.isTestRoom ? 'Återställ' : 'Radera' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else>Inga aktiva rum.</p>
      </section>
    </template>
  </main>
</template>

<script>
import { socket } from '@/socket';

const DEV_AUTH_STORAGE_KEY = 'dev_auth_code';

export default {
  name: 'DevView',
  data() {
    return {
      authenticated: false,
      codeInput: '',
      pendingCode: '',
      authError: '',
      actionMessage: '',
      server: null,
      rooms: [],
      nowMs: Date.now(),
      uptimeTimerId: null
    };
  },
  computed: {
    formattedUptime() {
      if (!this.server || !this.server.startedAt) {
        return '00:00:00';
      }
      const totalSeconds = Math.max(0, Math.floor((this.nowMs - this.server.startedAt) / 1000));
      const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
      const seconds = String(totalSeconds % 60).padStart(2, '0');
      return `${hours}:${minutes}:${seconds}`;
    }
  },
  created() {
    this.handleConnect = () => {
      const savedCode = sessionStorage.getItem(DEV_AUTH_STORAGE_KEY);
      if (savedCode) {
        this.pendingCode = savedCode;
        socket.emit('devAuth', { code: savedCode });
      }
    };

    this.handleAuthResult = (result) => {
      if (result?.ok) {
        this.authenticated = true;
        this.authError = '';
        if (this.pendingCode) {
          sessionStorage.setItem(DEV_AUTH_STORAGE_KEY, this.pendingCode);
        }
        this.codeInput = '';
      } else {
        this.authenticated = false;
        this.server = null;
        this.rooms = [];
        this.pendingCode = '';
        sessionStorage.removeItem(DEV_AUTH_STORAGE_KEY);
        this.authError = result?.message || 'Åtkomst nekad.';
      }
    };

    this.handleDevState = (state) => {
      if (!state) {
        return;
      }
      this.server = state.server || null;
      this.rooms = Array.isArray(state.rooms) ? state.rooms : [];
      this.nowMs = Date.now();
    };

    this.handleActionResult = (result) => {
      if (!result) {
        return;
      }
      if (!result.ok) {
        this.actionMessage = result.message || 'Åtgärden misslyckades.';
        return;
      }
      if (result.action === 'reset') {
        this.actionMessage = `Rum ${result.roomId} återställdes.`;
      } else if (result.action === 'deleted') {
        this.actionMessage = `Rum ${result.roomId} raderades.`;
      }
    };

    socket.on('connect', this.handleConnect);
    socket.on('devAuthResult', this.handleAuthResult);
    socket.on('devState', this.handleDevState);
    socket.on('devActionResult', this.handleActionResult);

    if (socket.connected) {
      this.handleConnect();
    }

    this.uptimeTimerId = setInterval(() => {
      this.nowMs = Date.now();
    }, 1000);
  },
  beforeUnmount() {
    if (this.uptimeTimerId) {
      clearInterval(this.uptimeTimerId);
      this.uptimeTimerId = null;
    }
    socket.off('connect', this.handleConnect);
    socket.off('devAuthResult', this.handleAuthResult);
    socket.off('devState', this.handleDevState);
    socket.off('devActionResult', this.handleActionResult);
    if (this.authenticated) {
      socket.emit('devLogout');
    }
  },
  methods: {
    submitCode() {
      const code = this.codeInput.trim();
      if (!code) {
        this.authError = 'Ange en kod.';
        return;
      }
      this.authError = '';
      this.pendingCode = code;
      socket.emit('devAuth', { code });
    },
    requestState() {
      this.actionMessage = '';
      socket.emit('devRequestState');
    },
    deleteOrResetRoom(roomId) {
      this.actionMessage = '';
      socket.emit('devDeleteRoom', { roomId });
    },
    logout() {
      sessionStorage.removeItem(DEV_AUTH_STORAGE_KEY);
      this.authenticated = false;
      this.pendingCode = '';
      this.codeInput = '';
      this.authError = '';
      this.actionMessage = '';
      this.server = null;
      this.rooms = [];
      socket.emit('devLogout');
    },
    formatPrograms(room) {
      const list = Array.isArray(room.selectedPrograms) && room.selectedPrograms.length > 0
        ? room.selectedPrograms.join(', ')
        : '–';
      return `${list} (${room.selectedCount} / ${room.connectedPlayers})`;
    },
    formatMoves(room) {
      const base = `${room.movesPlayed} / ${room.totalSubjects}`;
      if (room.status === 'playing' && room.currentTurnProgram) {
        return `${base} (tur: ${room.currentTurnProgram})`;
      }
      return base;
    }
  }
};
</script>

<style scoped>
.dev-page {
  min-height: 100vh;
  background: #ffffff;
  color: #111111;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 14px;
  line-height: 1.4;
  text-align: left;
  padding: 20px;
  box-sizing: border-box;
}

.dev-page h1,
.dev-page h2,
.dev-page p {
  font-family: inherit;
  color: #111111;
  text-transform: none;
  text-shadow: none;
  letter-spacing: normal;
  margin: 0 0 10px 0;
}

.dev-page h1 {
  font-size: 20px;
  font-weight: 700;
}

.dev-page h2 {
  font-size: 15px;
  font-weight: 700;
  border-bottom: 1px solid #cccccc;
  padding-bottom: 4px;
  margin-bottom: 10px;
}

.dev-page p {
  font-size: 14px;
  font-weight: 400;
}

.dev-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.dev-header h1 {
  margin: 0;
}

.dev-actions {
  display: flex;
  gap: 8px;
}

.auth-form {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
}

.dev-page input,
.dev-page button {
  font-family: inherit;
  font-size: 13px;
  color: #111111;
  background: #f5f5f5;
  border: 1px solid #999999;
  padding: 4px 10px;
}

.dev-page input {
  background: #ffffff;
}

.dev-page button {
  cursor: pointer;
}

.dev-page button:hover {
  background: #e5e5e5;
}

.dev-section {
  margin-bottom: 20px;
}

.stats-grid p {
  margin-bottom: 4px;
}

.rooms-table {
  width: 100%;
  border-collapse: collapse;
}

.rooms-table th,
.rooms-table td {
  border: 1px solid #cccccc;
  padding: 6px 8px;
  text-align: left;
}

.rooms-table th {
  background: #f2f2f2;
  font-weight: 700;
}

.dev-page .error {
  color: #b00020;
}

.dev-page .status-message {
  color: #333333;
  margin-bottom: 12px;
}
</style>
