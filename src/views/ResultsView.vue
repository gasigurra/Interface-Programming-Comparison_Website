<template>
  <h1>{{ uiLabels.resultsTitle }}</h1>

    <ResponsiveNav v-bind:hideNav="hideNav">
        <div class="top-button">
          <HelpButton v-bind:uiLabels="uiLabels" />
          <button type="button" class="language_btn" v-on:click="switchLanguage">
            {{ uiLabels.changeLanguage }}
          </button>
        </div>
    </ResponsiveNav>

  <div class="section">
    <div class="results-card">
      <p v-if="topTenPrograms.length === 0" class="empty-state">
        Ingen programdata tillgänglig.
      </p>

      <ol v-else class="results-list">
        <li
          v-for="(prog, index) in topTenPrograms"
          :key="prog.id || index"
          class="result-item"
          :class="{ first: index === 0 }"
        >
          <span class="rank">#{{ index + 1 }}</span>

          <div class="program-info">
            <span class="name">{{ prog.displayName }}</span>
            <span v-if="prog.homepageUrl" class="read-more">
              {{ uiLabels.readMoreAt }}
              <a
                :href="prog.homepageUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="homepage-link"
              >
              {{ prog.homepageUrl }}
              </a>
            </span>
            </div>
          </li>
        </ol>
      </div>

    <div class="actions">
      <button type="button" class="btn-primary" @click="newGame">
        {{ uiLabels.newGame || 'Ny match' }}
      </button>
    </div>
  </div>

  <p role="alert" class="error-message">{{ errorMessage }}</p>
  <PixelAsh />
</template>

<script>
import ResponsiveNav from '@/components/ResponsiveNav.vue';
import PixelAsh from '@/components/PixelAsh.vue';
import { socket } from '@/socket';
import allProgramsData from '../../server/data/all_programs.json';
import HelpButton from '@/components/HelpButton.vue';

export default {
  name: 'ResultsView',
  components: {
    ResponsiveNav,
    PixelAsh,
    HelpButton
  },
  data: function () {
    return {
      roomId: '',
      programs: [],
      uiLabels: {},
      errorMessage: '',
      lang: localStorage.getItem('lang') || 'en',
      hideNav: true
    };
  },
  computed: {
    topTenPrograms: function () {
      return this.programs
        .map((prog) => {
          const entry = this.findProgramEntry(prog);
          if (!entry) return null;

          const name = entry.name;
          const distance =
            typeof prog.distance === 'number' ? prog.distance : 100 - (prog.hp ?? 0);

          return {
            nickname: name.nickname,
            fullName: name[this.lang],
            displayName: `${name.nickname}, ${name[this.lang]}`,
            homepageUrl: name.programhemsida,
            distance
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 10);
    }
    },
  created: function () {
    this.roomId = String(this.$route.params.id || 'TEST').trim().toUpperCase();
    this.loadSavedResults();

    this.handleUiLabels = (labels) => {
      this.uiLabels = labels;
    };
    this.handleArenaStateUpdate = (state) => {
      if (Array.isArray(state?.programs)) {
        this.programs = state.programs;
        sessionStorage.setItem(
          `results_${this.roomId}`,
          JSON.stringify({ programs: this.programs, lang: this.lang })
        );
      }
    };
    this.handleError = (error) => {
      this.errorMessage = error?.message || '';
    };

    socket.on('uiLabels', this.handleUiLabels);
    socket.on('arenaStateUpdate', this.handleArenaStateUpdate);
    socket.on('roomError', this.handleError);

    if (socket.connected) {
      socket.emit('joinArena', { roomId: this.roomId });
    }
    socket.emit('getUILabels', this.lang);
  },
  beforeUnmount: function () {
    socket.off('uiLabels', this.handleUiLabels);
    socket.off('arenaStateUpdate', this.handleArenaStateUpdate);
    socket.off('roomError', this.handleError);
  },
  methods: {
    loadSavedResults: function () {
      try {
        const raw = sessionStorage.getItem(`results_${this.roomId}`);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.programs)) {
          this.programs = parsed.programs;
        }
        if (parsed?.lang) {
          this.lang = parsed.lang;
        }
      } catch (e) {
        console.error(e);
      }
    },
    findProgramEntry: function (prog) {
  if (!prog || !allProgramsData) return null;

  if (Array.isArray(allProgramsData)) {
    return (
      allProgramsData.find(
        (item) => item?.id === prog.id || item?.name?.nickname === prog.id
      ) || null
    );
  }

  if (allProgramsData[prog.id]) {
    return allProgramsData[prog.id];
  }

  return (
    Object.values(allProgramsData).find(
      (item) => item?.name?.nickname === prog.id
    ) || null
  );
},
    newGame: function () {
      this.$router.push({ name: 'Start' });
    },
    switchLanguage: function () {
      this.lang = this.lang === 'en' ? 'sv' : 'en';
      localStorage.setItem('lang', this.lang);
      socket.emit('getUILabels', this.lang);
    }
  }
};

function uiLabelsOrFallback(label, fallback) {
  return label || fallback;
}
</script>

<style scoped>
.section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

h1 {
  margin-bottom: 1rem;
}

h2 {
  margin-top: 0;
  margin-bottom: 2.5rem;
}

.results-card {
  width: 100%;
  max-width: 720px;
  padding: 20px;
  border-radius: var(--radius-btn);
  background: rgba(40, 0, 0, 0.72);
  border: 1px solid var(--surface-border);
  font-family: "VT323", monospace;
}

.results-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.result-item {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border-radius: 8px;
  background: #ffddce;
  color: #280000;
  font-size: 1.2rem;
}

.program-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.read-more {
  font-size: 0.95rem;
  line-height: 1.3;
}

.homepage-link {
  color: #4a0812;
  font-size: 0.95rem;
  word-break: break-all;
}

.result-item.first {
  background: #fff6cc;
  box-shadow: 0 0 12px rgba(255, 223, 100, 0.8);
}

.homepage-link {
  color: #4a0812;
  font-size: 1rem;
  word-break: break-all;
}

.actions {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}

.btn-primary {
  box-sizing: border-box;
  width: 260px;
  min-height: 76px;
  padding: 14px 24px;
  font-size: 1.25rem;
  font-weight: bold;
  border-radius: var(--radius-btn);
  font-family: "VT323", monospace;
  cursor: pointer;
  border: none;
  background: #ffddce;
  color: #280000;
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 6px 0 #4a0812;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(2px);
  box-shadow:
    inset 0 -5px 0 rgba(120, 20, 30, 0.25),
    0 8px 0 #4a0812;
}

@media (max-width: 640px) {
  .result-item {
    grid-template-columns: 44px 1fr;
  }
}
</style>