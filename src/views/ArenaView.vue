<script>

import OneSubject from '@/components/OneSubject.vue';
import { socket, getPlayerToken } from '@/socket';
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelAsh from '@/components/PixelAsh.vue';
import HelpButton from '@/components/HelpButton.vue';

export default {
  name: 'ArenaView',
  components: { OneSubject, ResponsiveNav, PixelAsh, HelpButton },
  data: function () {
    return {
        selectedSubject: null,
        selectedFeeling: null,
        selectedProgram: "",
        playerToken: getPlayerToken(),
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
        turnOrder: [],
        currentTurnProgram: null,
        localTurnEndsAt: null,
        remainingSeconds: 0,
        timerIntervalId: null,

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
  computed: {
    isTurnBased: function () {
      return this.turnOrder.length > 0 && Boolean(this.currentTurnProgram);
    },
    isMyTurn: function () {
      return !this.isTurnBased || (Boolean(this.selectedProgram) && this.currentTurnProgram === this.selectedProgram);
    },
    turnStatusText: function () {
      if (!this.currentTurnProgram) {
        return "";
      }
      if (this.isMyTurn) {
        return `${this.uiLabels.yourTurn || 'Din tur'} (${this.currentTurnProgram}) — ${this.remainingSeconds}s`;
      }
      return `${this.uiLabels.currentTurn || 'Tur'}: ${this.currentTurnProgram} — ${this.remainingSeconds}s`;
    }
  },
  created: function () {
    this.roomId = String(this.$route.params.id || 'TEST').trim().toUpperCase();
    this.selectedProgram = String(this.$route.query.program || '').trim();

    this.handleUiLabels = labels => {
      this.uiLabels = labels;
    };
    this.handlePlayerAssignment = ({ program } = {}) => {
      if (program) {
        this.selectedProgram = program;
      }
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
      this.turnOrder = Array.isArray(state?.turnOrder) ? state.turnOrder : [];
      this.currentTurnProgram = state?.currentTurnProgram || null;

      if (typeof state?.remainingMs === 'number') {
        this.localTurnEndsAt = Date.now() + state.remainingMs;
        this.updateRemainingSeconds();
      } else {
        this.localTurnEndsAt = null;
        this.remainingSeconds = 0;
      }

      if (!this.isMyTurn) {
        this.selectedFeeling = null;
        this.selectedSubject = null;
      }

      this.checkGameOver();
      this.errorMessage = "";
    };
    this.handleConnect = () => {
      socket.emit("joinArena", { roomId: this.roomId, playerToken: this.playerToken });
    };
    this.handleError = error => {
      if (error?.code === 'NOT_YOUR_TURN') {
        this.errorMessage = this.uiLabels.notYourTurn || error.message;
      } else if (error?.code === 'SUBJECT_USED') {
        this.errorMessage = this.uiLabels.subjectAlreadyUsed || error.message;
      } else {
        this.errorMessage = error?.message || "";
      }
    };


    socket.on("uiLabels", this.handleUiLabels);
    socket.on("playerAssignment", this.handlePlayerAssignment);
    socket.on("arenaStateUpdate", this.handleArenaStateUpdate);
    socket.on("connect", this.handleConnect);
    socket.on("roomError", this.handleError);
    socket.on("attackError", this.handleError);

    if (socket.connected) {
      socket.emit("joinArena", { roomId: this.roomId, playerToken: this.playerToken });
    }
    socket.emit("getUILabels", this.lang);

    this.timerIntervalId = setInterval(this.updateRemainingSeconds, 250);
  },
  beforeUnmount: function () {
    if (this.timerIntervalId) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
    socket.off("uiLabels", this.handleUiLabels);
    socket.off("playerAssignment", this.handlePlayerAssignment);
    socket.off("arenaStateUpdate", this.handleArenaStateUpdate);
    socket.off("connect", this.handleConnect);
    socket.off("roomError", this.handleError);
    socket.off("attackError", this.handleError);
  },
  methods:{
    updateRemainingSeconds: function () {
      if (!this.localTurnEndsAt) {
        this.remainingSeconds = 0;
        return;
      }
      this.remainingSeconds = Math.max(0, Math.ceil((this.localTurnEndsAt - Date.now()) / 1000));
    },
    selectFeeling: function (feeling) {
      if (!this.isMyTurn) {
        return;
      }
      this.selectedFeeling = feeling;
    },
    selectSubject: function (subject) {
      if (!this.isMyTurn) {
        return;
      }
      const subjectName = subject?.name ?? subject;
      if (!subjectName || this.usedSubjects.includes(subjectName)) {
        return;
      }
      this.selectedSubject = subjectName;
    },
    submitAttack: function () {
      if (!this.isMyTurn || !this.selectedFeeling || !this.selectedSubject) {
        return;
      }
      if (this.usedSubjects.includes(this.selectedSubject)) {
        this.errorMessage = this.uiLabels.subjectAlreadyUsed || "Detta ämne har redan använts.";
        return;
      }
      socket.emit("submitAttack", {
        roomId: this.roomId,
        program: this.selectedProgram,
        feeling: this.selectedFeeling,
        subject: this.selectedSubject,
        playerToken: this.playerToken
      });
      this.selectedFeeling = null;
      this.selectedSubject = null;

    },

    toggleHistory: function () {
        this.showHistory = !this.showHistory;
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
    },
    isMyProgram: function (id) {
    return Boolean(this.selectedProgram) && id === this.selectedProgram;
    }
  }
}
</script>


<template>
  <header class="arena_header">
    <div class="arena-title-group">
      <h1> {{ uiLabels.thearena }} </h1>
      <p> {{ uiLabels.code }}: {{ roomId }}</p>
    </div>

    <ResponsiveNav v-bind:hideNav="hideNav" class="arena-nav">
        <div class="top-button">
          <HelpButton v-bind:uiLabels="uiLabels" />
          <button type="button" class="language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
          </button>
        </div>
    </ResponsiveNav>
    </header>

    <main class="arena-shell">
      <section class="arena-left">
              <p v-if="isTurnBased">{{ turnStatusText }}</p>
              <div class="arena-box">
                <div class="circle"></div>
                  <div class="smallercircle"></div>
                    <div v-for="(program, index) in programs"
                        v-bind:key="program.id"
                        class="program-box"
                        :class="[program.id, { 'my-program': isMyProgram(program.id) }]"
                        v-bind:style="boxPosition(index)"
                        v-bind:title="programName(program.id)">
                        {{ program.id }}
                    </div>
              </div>
      </section>
    
      <section class="panel attack-panel">
        <div class="feelings-row">
            <h2>{{ uiLabels.choosefeeling }}</h2>
            <button
              type = "button" class = "small_btn feeling_love" :class="{ active: selectedFeeling === 'Älskar' }" :disabled="!isMyTurn" @click="selectFeeling('Älskar')"> <img src="/img/smiley_love.svg" :alt="uiLabels.love || 'Älskar'" class="feeling-icon" /> </button>
            <button
              type = "button" class = "small_btn feeling_like" :class="{ active: selectedFeeling === 'Gillar' }" :disabled="!isMyTurn" @click="selectFeeling('Gillar')"> <img src="/img/smiley_like.svg" :alt="uiLabels.like || 'Gillar'" class="feeling-icon" /> </button>
            <button
              type = "button" class = "small_btn feeling_dislike" :class="{ active: selectedFeeling === 'Ogillar' }" :disabled="!isMyTurn" @click="selectFeeling('Ogillar')"> <img src="/img/smiley_dislike.svg" :alt="uiLabels.dislike || 'Ogillar'" class="feeling-icon" /> </button>
            <button
              type = "button" class = "small_btn feeling_hate" :class="{ active: selectedFeeling === 'Hatar' }" :disabled="!isMyTurn" @click="selectFeeling('Hatar')"> <img src="/img/smiley_hate.svg" :alt="uiLabels.hate || 'Hatar'" class="feeling-icon" /> </button>
        </div> 

        <div class="subjects">
            <h2>{{ uiLabels.choosesubject }}</h2>
            <OneSubject
            v-bind:lang="lang"
            v-bind:ui-labels="uiLabels"
            v-bind:selected="selectedSubject"
            v-bind:used-subjects="usedSubjects"
            :disabled="!isMyTurn"
            v-on:choose="selectSubject"
            v-on:subjects-loaded="totalSubjects = $event"
            />
        </div>

        <div class="attack-action">
            <button
            type="button"
            class="small_btn attack_btn"
            :disabled="!isMyTurn || !selectedFeeling || !selectedSubject"
            @click="submitAttack"
            >
            {{ uiLabels.confirmAttack || 'Skicka attack' }}
            </button>
            <p v-if="errorMessage" class="attack-error" role="alert">{{ errorMessage }}</p>
        </div>
      </section>
    </main>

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

/* ==========================================================================
   1. Layout & Header

      The header is structured as a grid with 3 different columns. 
      .arena-title-group is placed as the middle one of these columns, .arena-nav 
      to the right and empty space to the left. 
   ========================================================================== */

.arena_header {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 0.75rem 1.5rem 0.25rem;
  background: transparent; 
}

.arena-title-group {
  grid-column: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.arena-nav {
  grid-column: 3;
  justify-self: end;
}

.arena-title-group h1,
.arena-title-group p {
  margin: 0;
  white-space: nowrap;
}

.arena-shell {
  display: grid;
  grid-template-columns: minmax(300px, 1.1fr) minmax(320px, 0.9fr);
  gap: 1.5rem;
  align-items: center;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0.5rem 1.5rem 1rem;
  min-height: calc(100vh - 90px);
  box-sizing: border-box;
}

/* ==========================================================================
   2. Arena Board & Programs
   ========================================================================== */

.arena-left {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.arena-box {
  position: relative;
  width: min(74vh, 640px);
  max-width: 100%;
  aspect-ratio: 1;
}

.circle {
    position: absolute;
    inset: 5%;
    border-radius: 50%;
    border: 3px solid var(--theme-bg-start);
    background:
      radial-gradient(
        circle at center,
        rgba(40, 0, 0, 0.92) 0%,
        rgba(151, 14, 14, 0.72) 68%,
        rgba(40, 0, 0, 0.95) 100%
      );
    box-shadow:
      0 0 28px rgba(255, 109, 42, 0.25),
      inset 0 0 36px rgba(0, 0, 0, 0.75);
}

.smallercircle {
    position: absolute;
    inset: 38%;
    border-radius: 50%;
    border: 2px dashed rgba(255, 221, 206, 0.55);
    background: radial-gradient(
      circle at center,
      rgba(255, 109, 42, 0.22) 0%,
      rgba(40, 0, 0, 0.45) 100%
    );
    pointer-events: none; 
}

.program-box {
  position: absolute;
  z-index: 2;
  color: var(--accent-color);
  background-color: #ffddce;
  border: 2px solid var(--accent-color);
  border-radius: var(--radius-btn);
  padding: 0.25rem 0.55rem;
  font-weight: bold;
  transform: translate(-50%, -50%);
  box-shadow: 0 3px 0 #4a0812;
  transition: left 0.5s, top 0.5s;
}

.program-box.my-program {
  border: 3px solid #fff6cc;
  box-shadow:
    0 0 12px rgba(255, 223, 100, 0.9),
    0 0 24px rgba(255, 195, 50, 0.55),
    inset 0 0 8px rgba(255, 255, 255, 0.35);
}

.program-box.E   { border-color: var(--prog-E); }
.program-box.ES  { border-color: var(--prog-ES); }
.program-box.I   { border-color: var(--prog-I); }
.program-box.IT  { border-color: var(--prog-IT); }
.program-box.K   { border-color: var(--prog-K); }
.program-box.W   { border-color: var(--prog-W); }
.program-box.STS { border-color: var(--prog-STS); }
.program-box.F   { border-color: var(--prog-F); }
.program-box.Q   { border-color: var(--prog-Q); }
.program-box.X   { border-color: var(--prog-X); }

/* ==========================================================================
   3. Attack Console & Controls
   ========================================================================== */

.attack-panel {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.attack-panel h2 {
  font-size: 1.2rem;
  margin: 0 0 0.5rem;
}

.subjects :deep(div),
.subjects :deep(ul) {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.attack-error {
    color: #b91c1c;
    margin-top: 0.25rem;
}

.feeling-icon {
  display: block;
  width: 32px;
  height: 32px;
  margin: 0 auto;
  image-rendering: pixelated;
}

.small_btn {
    min-height: 50px;
    margin: 10px;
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

.small_btn.feeling_love:not(:disabled):hover,
.small_btn.feeling_love.active {
  background: #ffd6df;
}

.small_btn.feeling_like:not(:disabled):hover,
.small_btn.feeling_like.active {
  background: #fff0b8;
}

.small_btn.feeling_dislike:not(:disabled):hover,
.small_btn.feeling_dislike.active {
  background: #e6d5cc;
  color: #280000;
}

.small_btn.feeling_hate:not(:disabled):hover,
.small_btn.feeling_hate.active {
  background: #ff9d8a;
}

.attack_btn {
  width: 100%;
  margin: 0; 
  background-color: #991b1b;
  color: #fff6cc;
}

.attack_btn:hover {
    background-color: #c81e1e;
}

/* ==========================================================================
   4. History Drawer
   ========================================================================== */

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
    justify-content: space-between;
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
</style>