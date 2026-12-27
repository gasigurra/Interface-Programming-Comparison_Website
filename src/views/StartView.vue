<template>

  <h1>{{ uiLabels.welcometothearena }}</h1>
  <h2>{{ uiLabels.fightforyourprogram }}</h2>
    
  <ResponsiveNav v-bind:hideNav="hideNav">
        <div class="top-button">
          <HelpButton v-bind:uiLabels="uiLabels" />
          <button type="button" class="language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
          </button>
        </div>
  </ResponsiveNav>

  <div class=section>
      <button class="create-game btn-primary" @click="createGame">
        {{ uiLabels.createanewgame }}
      </button>
      <form @submit.prevent="joinGame">
        <input 
          class="game-id-input" 
          type="text" 
          v-model="gameId" 
          v-bind:placeholder="uiLabels.placeholderGameID">
      </form>
  </div>

  <p role="alert" class="error-message">{{ errorMessage }}</p>
  <PixelAsh />
  
</template>

<script>
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelFire from '@/components/PixelFire.vue';
import PixelAsh from '@/components/PixelAsh.vue';
import { socket } from '@/socket';
import HelpButton from '@/components/HelpButton.vue';

export default {
  name: 'StartView',
  components: {
    ResponsiveNav,
    PixelFire,
    PixelAsh,
    HelpButton
  },
  data: function () {
    return {
      uiLabels: {},
      gameId: "",
      errorMessage: "",
      lang: localStorage.getItem("lang") || "en",
      hideNav: true
    };
  },
  created: function () {
    this.handleUILabels = (labels) => {
      this.uiLabels = labels;
    };
    this.handleEnterRoom = ({ roomId }) => {
      this.$router.push({ name: 'SelectView', params: { id: roomId } });
    };
    this.handleRoomError = (error) => {
      this.errorMessage = error?.message || "Kunde inte ansluta till rummet.";
    };

    socket.on("uiLabels", this.handleUILabels);
    socket.on("roomCreated", this.handleEnterRoom);
    socket.on("roomJoined", this.handleEnterRoom);
    socket.on("roomError", this.handleRoomError);

    socket.emit("getUILabels", this.lang);
  },
  beforeUnmount: function () {
    socket.off("uiLabels", this.handleUILabels);
    socket.off("roomCreated", this.handleEnterRoom);
    socket.off("roomJoined", this.handleEnterRoom);
    socket.off("roomError", this.handleRoomError);
  },
  methods: {
    createGame: function () {
      this.errorMessage = "";
      socket.emit("createRoom", { lang: this.lang });
    },
    joinGame: function () {
      const roomId = this.gameId.trim().toUpperCase();
      if (!roomId) {
        this.errorMessage = "Ange en rumskod.";
        return;
      }
      this.errorMessage = "";
      socket.emit("joinRoom", roomId);
    },
    switchLanguage: function () {
      if (this.lang === "en") {
        this.lang = "sv";
      } else {
        this.lang = "en";
      }
      localStorage.setItem("lang", this.lang);
      socket.emit("getUILabels", this.lang);
    },
    toggleNav: function () {
      this.hideNav = !this.hideNav;
    }
  }
};
</script>

<style scoped>
.section {
  display: flex;
  justify-content: center;
  gap: 32px;
  flex-wrap: wrap;
}

h1 {
  margin-bottom: 1rem;
}

h2 {
  margin-top: 0;
  margin-bottom: 4rem;
}

.hamburger {
  color: white;
  width: 1em;
  display: flex;
  align-items: center;
  justify-content: left;
  padding: 0.5rem;
  height: 2rem;
  cursor: pointer;
  font-size: 1.5rem;
}

.btn-primary,
.game-id-input {
  box-sizing: border-box;
  width: 260px;
  min-height: 110px;
  padding: 14px 24px;
  font-size: 1.15rem;
  font-weight: bold;
  border-radius: var(--radius-btn);
  font-family: "VT323", monospace;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.2s ease, filter 0.2s ease;
}

.btn-primary {
  cursor: pointer;
  border: none;
  background: #ffddce;
  color: #280000;
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 6px 0 #4a0812;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(2px);
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 8px 0 #4a0812;
}

.game-id-input {
  cursor: text;
  text-transform: uppercase;
  text-align: center;
  color: #280000;
  background: #ffddce;
  border: 1px solid var(--surface-border);
  box-shadow: var(--cta-shadow);
}

.game-id-input::placeholder {
  color: #280000;
}

@media screen and (max-width: 50em) {
  .hamburger::before {
    content: "☰";
  }

  .close::before {
    content: "✕";
  }

  .hide {
    left: -12em;
  }
}
</style>