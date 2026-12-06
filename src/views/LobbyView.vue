<template>
<!-- Gustav & Gustav väljer denna fil, ingen annan rör-->
  <div>
    {{roomId}}
    <div v-if="!joined">
      <input type="text" v-model="userName">
      <button v-on:click="addPlayer">
        {{ this.uiLabels.joinRoom }}
      </button>
    </div>
    <div v-if="joined">
      <p>Waiting for game to start</p>
      {{ players }}
  </div>
  </div>
</template>

<script>
import io from 'socket.io-client';
const socket = io("localhost:3000");

export default {
  name: 'LobbyView',
  data: function () {
    return {
      userName: "",
      roomId: "inactive room",
      uiLabels: {},
      joined: false,
      lang: localStorage.getItem("lang") || "en",
      players: []
    }
  },
  created: function () {
    this.roomId = this.$route.params.id;
    socket.on( "uiLabels", labels => this.uiLabels = labels );
    socket.on( "playersUpdate", p => this.players = p );
    socket.on( "startGame", () => this.$router.push("/poll/" + this.roomId) );
    socket.emit( "joinRoom", this.roomId );
    socket.emit( "getUILabels", this.lang );
  },
  methods: {
    addPlayer: function () {
      socket.emit( "addPlayer", {roomId: this.roomId, name: this.userName} )
      this.joined = true;
    }
  }
}
</script>
