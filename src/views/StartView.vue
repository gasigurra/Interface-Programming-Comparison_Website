
<template>

    <div v-bind:class="['hamburger', {'close': !hideNav}]" 
         v-on:click="toggleNav">
    </div>
    
    <div class="logo">
      <h1>{{ uiLabels.welcometothearena }}</h1>
    </div>
  
  <ResponsiveNav v-bind:hideNav="hideNav">
    <button type = "button" class = "language_btn" v-on:click="switchLanguage">
      {{ uiLabels.changeLanguage }}
    </button>
  </ResponsiveNav>
  <h2>{{ uiLabels.fightforyourprogram }}</h2>
  
  <div class=section>
    <div class=sections>
    <section>
      <button class="create-game btn-primary" v-on:click="createGame">
        {{ uiLabels.createanewgame }}
      </button>
    </section>
    </div>

    <div class=sections>
    <form v-on:submit.prevent="joinGame">
      <label>
        <input 
          class="game-id-input" 
          type="text" 
          v-model="gameId" v-bind:placeholder="uiLabels.placeholderGameID">
      </label>
    </form>
    </div>
  </div>

  <p role="alert" class="error-message">{{ errorMessage }}</p>
  <PixelFire />
</template>

<script>
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelFire from '@/components/PixelFire.vue';
import { socket } from '@/socket';

export default {
  name: 'StartView',
  components: {
    ResponsiveNav,
    PixelFire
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

.logo {
  text-transform: uppercase;
  letter-spacing: 0.25em;
  font-size: 2.5rem;
  padding-top: 0.2em;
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

.game-id-input {
  font-weight: bold;
  border-radius: var(--radius-btn);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease, background-color 0.2s ease;
  padding: 14px 32px;
  font-size: 1.15rem;
  text-transform: uppercase;
  color: var(--text-light);
  background: var(--surface-bg);
  border: 1px solid var(--surface-border);
  box-shadow: var(--cta-shadow);
  
}

.game-id-input::placeholder {
  color: var(--text-muted-light);
}

@media screen and (max-width: 50em) {
  .logo {
    font-size: 5vw;
    display: flex;
    align-items: center;
    justify-content: center;
  }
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