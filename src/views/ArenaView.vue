<script>
import OneSubject from '@/components/OneSubject.vue';
import { socket } from '@/socket';
import ResponsiveNav from '@/components/ResponsiveNav.vue';

export default {
  name: 'ArenaView',
  components: { OneSubject, ResponsiveNav },
  
  data: function () {
    return {
        selectedSubject: null,
        selectedFeeling: null,
        selectedProgram: "",
        roomId: "",
        uiLabels: {},
        lang: localStorage.getItem("lang") || "en",
        errorMessage: "",
        history: [],
        usedSubjects: [],
        totalSubjects: 0,
        hasFinished: false,

        programs: [
          { id: "E", distance: 80 },
          { id: "ES", distance: 80 },
          { id: "I", distance: 80 },
          { id: "IT", distance: 80 },
          { id: "K", distance: 80 },
          { id: "W", distance: 80 },
          { id: "STS", distance: 80 },
          { id: "F", distance: 80 },
          { id: "Q", distance: 80 },
          { id: "X", distance: 80 }
        ]
    }
  },
  created: function () {
    this.roomId = String(this.$route.params.id || 'TEST').trim().toUpperCase();
    this.selectedProgram = String(this.$route.query.program || '').trim();
    this.handleUILabels = (labels) => {
        this.uiLabels = labels;
    };
    socket.on( "uiLabels", labels => this.uiLabels = labels );
    socket.emit( "getUILabels", this.lang );

    this.handleUiLabels = labels => {
      this.uiLabels = labels;
    };
    this.handleArenaStateUpdate = state => {
      if (Array.isArray(state?.programs)) {
        this.programs = state.programs;
      }
      if (Array.isArray(state?.history)) {
        this.history = state.history;
        this.usedSubjects = state.history
          .map(move => move?.subject)
          .filter(Boolean);
      }
      if (Array.isArray(state?.usedSubjects)) {
        this.usedSubjects = state.usedSubjects;
      }
      this.checkGameOver();
      this.errorMessage = "";
    };
    this.handleConnect = () => {
      socket.emit("joinArena", { roomId: this.roomId });
    };
    this.handleError = error => {
      this.errorMessage = error?.message || "";
    };


    socket.on("uiLabels", this.handleUiLabels);
    socket.on("arenaStateUpdate", this.handleArenaStateUpdate);
    socket.on("connect", this.handleConnect);
    socket.on("roomError", this.handleError);
    socket.on("attackError", this.handleError);

    if (socket.connected) {
      socket.emit("joinArena", { roomId: this.roomId });
    }
    socket.emit("getUILabels", this.lang);
  },
  beforeUnmount: function () {
    socket.off("uiLabels", this.handleUiLabels);
    socket.off("arenaStateUpdate", this.handleArenaStateUpdate);
    socket.off("connect", this.handleConnect);
    socket.off("roomError", this.handleError);
    socket.off("attackError", this.handleError);
  },
    beforeUnmount: function () {
        socket.off("uiLabels", this.handleUILabels);
    },
  methods:{
    selectFeeling: function (feeling) {
      this.selectedFeeling = feeling;
    },
    selectSubject: function (subject) {
      const subjectName = subject?.name ?? subject;
      if (!subjectName || this.usedSubjects.includes(subjectName)) {
        return;
      }
      this.selectedSubject = subjectName;
    },
    submitAttack: function () {
      if (!this.selectedFeeling || !this.selectedSubject) {
        return;
      }
      if (this.usedSubjects.includes(this.selectedSubject)) {
        this.errorMessage = "Detta ämne har redan använts.";
        return;
      }
      socket.emit("submitAttack", {
        roomId: this.roomId,
        program: this.selectedProgram,
        feeling: this.selectedFeeling,
        subject: this.selectedSubject
      });
      this.usedSubjects.push(this.selectedSubject);
      this.checkGameOver();
      this.selectedFeeling = null;
      this.selectedSubject = null;
    },

    checkGameOver: function () {
        if (
            this.hasFinished ||
            this.totalSubjects <= 0 ||
            this.usedSubjects.length < this.totalSubjects
        ) {
            return;
        }

        this.hasFinished = true;
        socket.emit("gameFinished", { roomId: this.roomId });

        sessionStorage.setItem(
          `results_${this.roomId}`,
          JSON.stringify({
            programs: this.programs,
            lang: this.lang
          })
        );

        if (this.$router) {
            this.$router.push({
            name: 'ResultsView',
            params: { id: this.roomId }
            }).catch(() => {
            this.$router.push(`/results/${this.roomId}`);
            });
        }
    },
        
    boxPosition: function (index) {
      const angle = (index / this.programs.length) * 2 * Math.PI - Math.PI / 2;
      const radius = this.programs[index].distance / 100 * 45;
      return {
        left: 50 + Math.cos(angle) * radius + "%",
        top: 50 + Math.sin(angle) * radius + "%"
        }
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
    },
    programName: function (id) {
        const labelKeys = {
            E: "program1", ES: "program2", I: "program3", IT: "program4", K: "program5", W: "program6", STS: "program7", F: "program8", Q: "program9", X: "program10"
        };
        return this.uiLabels[labelKeys[id]];
    }
  }
}
</script>

<template>
    <header class="banderoll">
    <div v-bind:class="['languagechange', {'close': !hideNav}]" 
         v-on:click="toggleNav">
    </div>
        <h1> ARENAN </h1>
        </header>
    <ResponsiveNav v-bind:hideNav="hideNav">
        <button type = "button" class = "language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
        </button>
    </ResponsiveNav>
    <div class="page-layout">

        <div class= "vänster-kolumn">

            <div class="box buttonFeelingsSubjects">
                <div class="feelings-row">
                    <p>{{ uiLabels.chooseattack }}</p>
                    <button
                    type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Älskar' }"@click="selectFeeling('Älskar')"> {{ uiLabels.love }} </button>
                    <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Gillar' }"@click="selectFeeling('Gillar')"> {{ uiLabels.like }} </button>
                   <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Ogillar' }"@click="selectFeeling('Ogillar')"> {{ uiLabels.dislike }} </button>
                    <button
                   type = "button" id = "b1" class = "small_btn" :class="{ active: selectedFeeling === 'Hatar' }"@click="selectFeeling('Hatar')"> {{ uiLabels.hate }} </button>
                 </div> 

                 <div class="subjects">
                    <p>{{ uiLabels.choosesubject }}</p>
                    <OneSubject 
                    v-bind:lang="lang"
                    v-bind:ui-labels="uiLabels"
                    v-bind:selected="selectedSubject"
                    v-bind:used-subjects="usedSubjects"
                    v-on:choose="selectSubject"
                    v-on:subjects-loaded="totalSubjects = $event"
                    />
                </div>

                <div class="attack-action">
                    <button
                    type="button"
                    class="small_btn attack_btn"
                    :disabled="!selectedFeeling || !selectedSubject"
                    @click="submitAttack"
                    >
                    {{ uiLabels.confirmAttack || 'Skicka attack' }}
                    </button>
                    <p v-if="errorMessage" class="attack-error" role="alert">{{ errorMessage }}</p>
                </div>
            
            </div>

            <div class= "box spelplanen">
            <div class="arena-box">
            <div class="circle"></div>
            <div class="smallercircle"></div>
            <div v-for="(program, index) in programs"
                 v-bind:key="program.id"
                 class="program-box"
                 v-bind:style="boxPosition(index)"
                 v-bind:title="programName(program.id)">
                {{ program.id }}
            </div>
            </div>
            </div>
        </div>

        <div class="höger-kolumn">

            <div class="box code-box">
                <p> {{ uiLabels.code }}: {{ roomId }}</p>
                <p class="selected-program">{{ uiLabels.chosenprogram || 'Valt program' }}: {{ selectedProgram || '-' }}</p>
            </div>
            <div class="box turordning">
                <h4>Vems tur är det:</h4>
            </div>
            <div class ="box historik">
                <p> {{ uiLabels.history }} </p>
                <ul class="history-list">
                    <li v-for="move in history" :key="move.id" class="history-item">
                        <strong>{{ move.program }}</strong> {{ move.feeling.toLowerCase() }} <em>{{ move.subject }}</em>
                    </li>
                </ul>
            
            </div>
        </div>

    </div>
</template>


<style>

.languagechange {
    position: relative;
    z-index: 1;
    color: white;
    font-size: 1.5rem;
    padding: 0.5rem;
    cursor: pointer;
}

.languagechange::before {content: "☰"; }
. close::before{content: "x"}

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
    padding:1rem;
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

.small_btn {
    background-color: var(--button-color);
    color: white;
    cursor: pointer;
}

.small_btn.active {
    background-color: var(--button-selected-color);
    color: white;
}

.small_btn:hover {
    background-color: var(--button-hover-color);
    color: white;
}

.small_btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.attack-error {
    color: #b91c1c;
    margin-top: 0.25rem;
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
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0 0;
    display: flex;
    flex-direction: column;
    gap: 05rem;
}

.history-item {
    background-color: rgba(255, 255, 255, 0.85);
    padding: 0.5rem;
    border-radius: 6px;
    font-size: 0.9rem;
    border-left: 4px solid var(--button-color);
}

.arena-box {
    position: relative;
    width: 100%;
    max-width: 500px;
    aspect-ratio: 1;
    margin: 0 auto;
}

.circle {
    position: absolute;
    inset: 5%;
    border: 3px solid #ff1a1a;
    background-color: #5c0626;
    border-radius: 50%;
}

.smallercircle {
    position: absolute;
    inset: 38%;
    border: 2px solid rgba(144, 238, 144, 0.7);
    background-color: rgba(74, 222, 128, 0.35);
    border-radius: 50%;
    pointer-events: none; /* Gör att den inte blockerar klick */
}

.program-box {
    position: absolute;
    transform: translate(-50%, -50%);
    padding: 0.3rem 0.6rem;
    background-color: white;
    border: 2px solid var(--theme-fg-color);
    border-radius: 6px;
    transition: left 0.5s, top 0.5s;
}
</style>