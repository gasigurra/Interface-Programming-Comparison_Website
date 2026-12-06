<script>
/* Klara och Lova */
import io from 'socket.io-client';
const socket = io("localhost:3000")
import OneSubject from '@/components/OneSubject.vue';

export default {
  name: 'ArenaView',
  components: { OneSubject },
  data: function () {
    return {
        selectedSubject: null,
        selectedFeeling: null,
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
    selectFeeling: function (feeling) {
    this.selectedFeeling = feeling;
    console.log("Vald känsla:", feeling);
    },
    selectSubject: function (subject) {
        console.log("Valt ämne", subject);
        this.selectedSubject = subject.name ?? subject;
    }

  }
}

</script>

<template>
    <header class="banderoll">
        <h1> ARENAN </h1>
        </header>

    <div class="page-layout">

        <div class= "vänster-kolumn">

            <div class="box buttonFeelingsSubjects">
                <div class="feelings-row">
                    <p>Välj din attack:</p>
                    <button
                    type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Älskar' }"@click="selectFeeling('Älskar')">Älskar</button>
                    <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Gillar' }"@click="selectFeeling('Gillar')">Gillar</button>
                   <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Ogillar' }"@click="selectFeeling('Ogillar')">Ogillar</button>
                    <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Hatar' }"@click="selectFeeling('Hatar')">Hatar</button>
                 </div> 

                 <div class="subjects">
                    <p>Välj ett ämne till din attack:</p>
                    <OneSubject 
                    v-bind:lang="lang"
                    v-on:choose="selectSubject"
                    />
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

button {
    font-size: 30px;
    padding: 5px;
    margin: 10px;
    gap: 10px;
}
.buttonFeelingsSubjects {
    min-height: 450 px;
}

.small_btn.active {
  background-color: var(--button-selected-color);
  color: #ffffff;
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