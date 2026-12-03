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
    <header class="banderoll">
        <h1> ARENAN </h1>
        </header>

    <div class="page-layout">

        <div class= "vänster-kolumn">

            <div class="box bottonFeelingsSubjects">
                <p>Här ska knapparna vara</p>
                <div class="feelings-row">
                    <button
                    type = "button" id = "b1" class = "small_btn" @click="select>Feeling('Älskar')">Älskar</button>
                    <button
                   type = "button" id = "b1" class = "small_btn" @click="select>Feeling('Gillar')">Gillar</button>
                   <button
                   type = "button" id = "b1" class = "small_btn" @click="select>Feeling('Ogillar')">Ogillar</button>
                   <button
                   type = "button" id = "b1" class = "small_btn" @click="select>Feeling('Hatar')">Hatar</button>
                 </div>   
            
            </div>
            <div class= "box spelplanen">
                <p>Här ska cirkeln vara</p>
            </div>
        </div>

        <div class="höger-kolumn">

            <div class="box code-box">
                <p>KOD: xx </p>
            </div>
            <div class="box turordning">
                <h4>Vems tur är det:</h4>
            </div>
            <div class ="box historik">
                <p>Historik</p>
            </div>
        </div>

    </div>
</template>


<style>
.banderoll {
    position: relative;
    width: 100%;
    height: 200px;
    overflow: hidden;
    border-bottom: 2px solid #333;

}

.banderoll::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image: url("https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQPd6cr0VY_pwYpm-5mnRRKFb_IqV0F44VfJki467sqvg&s=10");
    background-size: cover;
    background-position: center;
    opacity: 0.9;
}

.banderoll h1 {
    position: relative;
    font-size: 5rem;
    color: orange;
    padding: 5px;
}

.page-layout {
    display: flex;
    gap:0;
    width: 100%;
    min-height: 100vh;
    margin: 0;
    box-sizing: border-box;
    font-family: sans-serif;
    color: black
}

.vänster-kolumn{
    flex: 4;
    display: flex;
    flex-direction: column;
    gap: 1 rem;
}

.höger-kolumn{
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1 rem;
}

.box {
    border: 2px solid #333;
    borde-radius: 8px;
    padding:1rem;
    backround: #fff;
}

.bottonFeelingsSubjects {
    min-height: 450 px;
}

.spelplanen {
    flex: 1;
    min-height: 450 px;
}

.code-box {
    text-align: center;
}

.turordning {
    min-height: 150 px;
    margin: 1 rem;
}



.historik {
    height: 150;
}
</style>