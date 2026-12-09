  <!-- VILMA väljer denna fil, ingen annan rör-->

<template>
  <header>
    <div v-bind:class="['hamburger', {'close': !hideNav}]" 
         v-on:click="toggleNav">
    </div>
    <div class="logo">
      Arena Program Game
      <img src="https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fstatic.vecteezy.com%2Fsystem%2Fresources%2Fpreviews%2F007%2F934%2F066%2Fnon_2x%2Ftwo-swords-clashing-cartoon-icon-free-vector.jpg&f=1&nofb=1&ipt=b1c967f4f6a6249a1c83668c6a13300b17ecde002f324bfa161197c31ca1c188&ipo=images">
    </div>
  </header>
  <ResponsiveNav v-bind:hideNav="hideNav">
    <button v-on:click="switchLanguage">
      {{ uiLabels.changeLanguage }}
    </button>
  </ResponsiveNav>
  <h1>{{ uiLabels["sales-pitch"] }}</h1>
  <div class=section>
    <div class=sections>
    <h2>{{ uiLabels.subHeading1 }}</h2>
    <section>
      <button class="create-game" v-on:click="createGame">
      </button>
    </section>
    </div>
    <div class=sections>
    <h2>{{ uiLabels.subHeading2 }}</h2>
    <form v-on:submit.prevent="joinGame">
      <label>
        <input type="text" v-model="gameId" v-bind:placeholder="uiLabels.placeholderGameID">
      </label>
      <button type="submit">Join</button>
    </form>
    </div>
  </div>

  <p role="alert">{{ errorMessage }}</p>
</template>

<script>
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import { socket } from '@/socket';

export default {
  name: 'StartView',
  components: {
    ResponsiveNav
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
    gap: 100px;
  }

  .sections {
    margin: 35px;
  }

  header {
    background-color: #900C3F;
    width: 100%;
    display: grid;
    grid-template-columns: 2em auto;
  }
  .logo {
    text-transform: uppercase;
    letter-spacing: 0.25em;
    font-size: 2.5rem;
    color: white;
    padding-top:0.2em;
  }
  .logo img {
    height:2.5rem;
    vertical-align: bottom;
    margin-right: 0.5rem; 
  }
  .hamburger {
    color:white;
    width:1em;
    display: flex;
    align-items: center;
    justify-content: left;
    padding:0.5rem;
    top:0;
    left:0;
    height: 2rem;
    cursor: pointer;
    font-size: 1.5rem;
  }
  
  .create-game {
    width: 200px;
    height: 50px;
    background-color: var(--button-color);
  }

  button:hover {
   background-color: var(--button-hover-color);
   cursor: pointer;
  }
  

@media screen and (max-width:50em) {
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
    left:-12em;
  }
}
</style>
