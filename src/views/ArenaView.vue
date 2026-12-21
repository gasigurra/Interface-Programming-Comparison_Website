<script>
import OneSubject from '@/components/OneSubject.vue';
import { socket } from '@/socket';
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelAsh from '@/components/PixelAsh.vue';

export default {
  name: 'ArenaView',
  components: { OneSubject, ResponsiveNav, PixelAsh },
  data: function () {
    return {
        selectedSubject: null,
        selectedFeeling: null,
        selectedProgram: "",
        roomId: "",
        uiLabels: {},
        lang: localStorage.getItem("lang") || "en",
        hideNav: true,
        errorMessage: "",
        history: [],
        usedSubjects: [],
        totalSubjects: 0,
        hasFinished: false,
        showHistory: false, 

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

    toggleHistory: function () {
        this.showHistory = !this.showHistory;
      },

      toggleNav: function () {
        this.hideNav = !this.hideNav;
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

    getMoveImpactSymbol: function (move) {
        if (!Array.isArray(move?.changes) || !this.selectedProgram) {
            return "";
        }

        const entry = move.changes.find(c => c.id === this.selectedProgram);
        if (!entry) return "";

        const diff = entry.newDistance - entry.previousDistance;
        if (diff < 0) return "+";
        if (diff > 0) return "-";
        return "";
    },
    
    getProgramColor: function (programId) {
        return programId ? `var(--prog-${programId})` : "#111111";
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
    <ResponsiveNav v-bind:hideNav="hideNav">
        <button type="button" class="language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
        </button>
    </ResponsiveNav>

    <h1> ARENAN </h1>
    <div class="page-layout">

        <div class= "vänster-kolumn">

            <div class="box buttonFeelingsSubjects">
                <div class="feelings-row">
                    <h2>{{ uiLabels.chooseattack }}</h2>
                    <button
                    type = "button" class = "small_btn" :class="{ active: selectedFeeling === 'Älskar' }"@click="selectFeeling('Älskar')"> {{ uiLabels.love }} </button>
                    <button
                   type = "button" class = "small_btn" :class="{ active: selectedFeeling === 'Gillar' }"@click="selectFeeling('Gillar')"> {{ uiLabels.like }} </button>
                   <button
                   type = "button" class = "small_btn" :class="{ active: selectedFeeling === 'Ogillar' }"@click="selectFeeling('Ogillar')"> {{ uiLabels.dislike }} </button>
                    <button
                   type = "button" class = "small_btn" :class="{ active: selectedFeeling === 'Hatar' }"@click="selectFeeling('Hatar')"> {{ uiLabels.hate }} </button>
                    </div> 

                 <div class="subjects">
                    <h2>{{ uiLabels.choosesubject }}</h2>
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
                <p>KOD: {{ roomId }}</p>
            </div>
            <div class="box turordning">
                <p>Vems tur är det:</p>
            </div>
            
        </div>

    </div>

    <aside class="history-drawer" :class="{ open: showHistory }">
        <button
            type="button"
            class="history-tab"
            @click="toggleHistory"
            :aria-expanded="showHistory"
        >
            {{ uiLabels.history || 'Historik' }}
        </button>

        <div class="history-panel">
            <div class="history-header">
                <h3>{{ uiLabels.history || 'Historik' }}</h3>
            </div>

            <p v-if="history.length === 0" class="history-empty"> Inga drag ännu. </p>
            <ul v-else class="history-list">
                <li v-for="move in history" :key="move.id" class="history-item">
                    <span>
                        <strong>{{ move.program }}</strong> valde "{{ move.feeling.toLowerCase() }} {{ move.subject }}"
                    </span>
                    <span
                        v-if="getMoveImpactSymbol(move)"
                        class="move-impact"
                        :style="{ color: getProgramColor(selectedProgram) }"
                    >
                        {{ getMoveImpactSymbol(move) }}
                    </span>
                </li>

            </ul>
        </div>
    </aside>

    <PixelAsh />
</template>


<style scoped>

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
    padding:1rem;
}

.small_btn {
    font-size: 30px;
    padding: 5px;
    margin: 10px;
    gap: 10px;
}

.small_btn.active {
  background: #fff6cc;
  color: #280000;
  box-shadow:
    0 0 12px rgba(255, 223, 100, 0.9),
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 6px 0 #4a0812;
}

.small_btn:hover {
    background-color: #fff6cc;
}

.buttonFeelingsSubjects {
    min-height: 450 px;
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

.history-drawer {
    position: fixed;
    top: 50%;
    right: 0;
    transform: translate(100%, -50%);
    transition: transform 0.3s ease;
    z-index: 100;
    display: flex;
    align-items: center;
} 

.history-drawer.open {
    transform: translate(0, -50%);
}

/* Själva fliken som sticker ut på högerkanten */
.history-tab {
    position: absolute;
    left: 0;
    top: 50%;
    transform: translate(-100%, -50%);
    writing-mode: vertical-rl;
    text-orientation: mixed;
    padding: 1rem 0.55rem;
    background: #fff6cc;
    color: #280000;
    border: 2px solid #4a0812;
    border-right: none;
    border-radius: 10px 0 0 10px;
    font-weight: bold;
    font-size: 1rem;
    letter-spacing: 0.08em;
    cursor: pointer;
    box-shadow: -4px 4px 10px rgba(0, 0, 0, 0.35);
}

.history-tab:hover {
    background: #ffffff;
}

/* Innehållslådan som kommer fram */
.history-panel {
    width: 280px;
    max-height: 70vh;
    overflow-y: auto;
    background: rgba(40, 0, 0, 0.92);
    color: #fff6cc;
    border: 2px solid #fff6cc;
    border-right: none;
    border-radius: 12px 0 0 12px;
    padding: 1rem;
    box-shadow: -6px 6px 20px rgba(0, 0, 0, 0.5);
    box-sizing: border-box;
}

.history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
    border-bottom: 1px solid rgba(255, 246, 204, 0.3);
    padding-bottom: 0.4rem;
}

.history-header h3 {
    margin: 0;
}

.history-empty {
    margin: 0.5rem 0 0;
    font-size: 0.9rem;
    opacity: 0.8;
}

.history-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.history-item {
    display: flex;
    justify-content: space-betwwen;
    align-items: center;
    gap: 0.5rem;
    background-color: rgba(255, 255, 255, 0.92);
    color: #111;
    padding: 0.5rem 0.65rem;
    border-radius: 6px;
    font-size: 0.9rem;
    border-left: 4px solid var(--button-color);
}

.move-impact {
    font-size: 1.35rem;
    font-weight: 900;
    line-height: 1;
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