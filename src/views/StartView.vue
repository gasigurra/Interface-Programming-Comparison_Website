<template>

    <ResponsiveNav v-bind:hideNav="hideNav">
        <div class="top-button">
          <HelpButton v-bind:uiLabels="uiLabels" />
          <button type="button" class="language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
          </button>
        </div>
  </ResponsiveNav>

  <h1>{{ uiLabels.welcometothearena }}</h1>
  <h2>{{ uiLabels.fightforyourprogram }}</h2>
    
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

  <section class = "panel playing_info">
    <div class = "info_text">
      <h3>
        {{ uiLabels.howtoplay }} 
      </h3>
      <ol class="howto-list">
        <li>{{ uiLabels.playpointone }}</li>
        <li>{{ uiLabels.playpointtwo }}</li>
        <li>{{ uiLabels.playpointthree }}</li>
      </ol>
    </div>
  </section>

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
  margin-bottom: 6rem;
}

h1 {
  margin-bottom: 1rem;
}

h2 {
  margin-top: 0;
  margin-bottom: 2rem;
}

.playing_info {
  max-width: 760px;
  margin-top: 2rem;
  padding: 1.5rem 2rem;
  text-align: center;
}

.info_text h3 {
  margin: 0 0 0.9rem;
  padding-bottom: 0.45rem;
  color: #ffddce;
  border-bottom: 1px solid var(--surface-border);
  letter-spacing: 0.08em;
}

.howto-list {
  list-style: none;
  counter-reset: step;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.howto-list li {
  counter-increment: step;
  text-align: left;
  position: relative;
  padding-left: 2.6rem;
  font-size: 1.25rem;
  line-height: 1.4;
  color: var(--text-muted-light);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
}

.howto-list li::before {
  content: counter(step);
  position: absolute;
  left: 0;
  top: 0.05rem;
  width: 1.75rem;
  height: 1.75rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius-btn);
  background: var(--cta-gradient);
  border: 1px solid #ffddce;
  color: var(--text-light);
  font-weight: bold;
  font-size: 1.1rem;
  box-shadow: 0 3px 0 #4a0812;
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

</style>