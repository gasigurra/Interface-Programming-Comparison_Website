<script>
/* Klara och Lova */
import io from 'socket.io-client';
const socket = io("localhost:3000")

export default {
  name: 'ArenaView',
  data: function () {
    return {
        roomId: "",
        uiLabels: {},
        lang: localStorage.getItem("lang") || "en",
    }
  },
  created: function () {
    this.roomId = this.$route.params.id
    socket.on( "uiLabels", labels => this.uiLabels = labels );
    socket.emit( "getUILabels", this.lang );
  },
  methods:{

  }
}

</script>

<template>
    <div class="game-container">
        <div class="turordning">
            <h4>Vems tur är det:</h4>
        </div>

        <div class= "arena-box">
            <p>Här ska cirkeln vara</p>
        </div>

        <div class = "historik">
            <p>Historik</p>
        </div>
    </div>
</template>


<style>
.game-container {
    max-width: 1000 px;
    margin: 0 auto;
    padding: 1 rem;
    font-family: sans-serif;
    color: black
}

.turordning {
    margin: 1 rem;
}

.arena-box {
    height: 450 px;
}

.historik {
    height: 450;
}
</style>