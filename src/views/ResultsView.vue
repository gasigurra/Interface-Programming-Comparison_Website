<template>
  <section class="results-view" aria-labelledby="results-heading">
    <header class="results-header">
      <div>
        <h1 id="results-heading">🏆 Slutställning (Plats 1–10)</h1>
        <p class="subtitle">
          Rankad efter kortast avstånd till mitten när spelet avslutades.
        </p>
      </div>

      <div class="header-actions">
        <button
          type="button"
          class="btn btn-secondary"
          @click="handleRematch"
        >
          ↻ Returmatch
        </button>
        <button
          type="button"
          class="btn btn-primary"
          @click="handleNewGame"
        >
          Ny match
        </button>
      </div>
    </header>

    <div v-if="topTenPrograms.length === 0" class="empty-state">
      Ingen programdata tillgänglig för scoreboarden.
    </div>

    <ol v-else class="scoreboard-list">
      <li
        v-for="(prog, index) in topTenPrograms"
        :key="prog.id || index"
        class="scoreboard-row"
        :class="{ 'is-first': index === 0 }"
      >
        <div class="rank-col" :class="{ 'gold-rank': index === 0 }">
          {{ index + 1 }}
        </div>

        <div class="program-col">
          <div class="program-name-row">
            <strong class="program-title">{{ prog.displayName }}</strong>
            <span v-if="prog.nickname" class="program-nick">({{ prog.nickname }})</span>
          </div>

          <div class="program-link-row">
            <a
              v-if="prog.homepageUrl"
              :href="prog.homepageUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="homepage-link"
            >
              {{ prog.homepageUrl }} ↗
            </a>
            <span v-else class="missing-link">
              Ingen programhemsida angiven i all_programs.json
            </span>
          </div>
        </div>

        <div class="distance-col">
          <span class="distance-value">Avstånd: {{ prog.distance }}</span>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { socket } from '@/socket';
import allProgramsData from '../../server/data/all_programs.json';

const props = defineProps({
  programs: {
    type: Array,
    default: () => []
  },
  lang: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['rematch', 'new-game']);

const route = useRoute();
const router = useRouter();

const roomId = String(route.params.id || 'TEST').trim().toUpperCase();
const storedPrograms = ref([]);
const currentLang = ref(props.lang || localStorage.getItem('lang') || 'sv');

function loadFromStorage() {
  try {
    const raw = sessionStorage.getItem(`results_${roomId}`);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.programs)) {
      storedPrograms.value = parsed.programs;
    }
    if (!props.lang && parsed?.lang) {
      currentLang.value = parsed.lang;
    }
  } catch (error) {
    console.error('Kunde inte läsa sparade resultat:', error);
  }
}

function handleArenaStateUpdate(state) {
  if (Array.isArray(state?.programs)) {
    storedPrograms.value = state.programs;
    sessionStorage.setItem(
      `results_${roomId}`,
      JSON.stringify({
        programs: state.programs,
        lang: currentLang.value
      })
    );
  }
}

onMounted(() => {
  loadFromStorage();
  socket.on('arenaStateUpdate', handleArenaStateUpdate);
  if (socket.connected) {
    socket.emit('joinArena', { roomId });
  }
});

onBeforeUnmount(() => {
  socket.off('arenaStateUpdate', handleArenaStateUpdate);
});

function findProgramEntry(prog) {
  if (!prog || !allProgramsData || typeof allProgramsData !== 'object') {
    return null;
  }

  if (Array.isArray(allProgramsData)) {
    return (
      allProgramsData.find(
        (item) =>
          item?.id === prog.id ||
          item?.name?.nickname === prog.id
      ) || null
    );
  }

  if (allProgramsData[prog.id]) {
    return allProgramsData[prog.id];
  }

  return (
    Object.values(allProgramsData).find(
      (entry) =>
        entry?.id === prog.id ||
        entry?.name?.nickname === prog.id
    ) || null
  );
}

function getProgramName(prog, entry, lang) {
  const nameObj =
    (typeof prog?.name === 'object' && prog.name !== null ? prog.name : null) ||
    (typeof entry?.name === 'object' && entry.name !== null ? entry.name : null);

  if (nameObj) {
    return nameObj[lang] || nameObj.sv || nameObj.en || prog.shortName || prog.id || 'Okänt program';
  }

  return prog?.name || entry?.name || prog?.shortName || prog?.id || 'Okänt program';
}

function getNickname(prog, entry) {
  return (
    prog?.name?.nickname ||
    entry?.name?.nickname ||
    prog?.nickname ||
    ''
  );
}

function getHomepageUrl(prog, entry) {
  const rawUrl =
    prog?.programhemsida ||
    prog?.name?.programhemsida ||
    entry?.name?.programhemsida ||
    entry?.programhemsida ||
    '';

  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return '';

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const topTenPrograms = computed(() => {
  const sourceList = props.programs.length > 0 ? props.programs : storedPrograms.value;

  const normalized = sourceList.map((prog) => {
    const entry = findProgramEntry(prog);
    const rawDistance =
      typeof prog.distance === 'number'
        ? prog.distance
        : typeof prog.hp === 'number'
          ? 100 - prog.hp
          : Number.POSITIVE_INFINITY;

    return {
      ...prog,
      displayName: getProgramName(prog, entry, currentLang.value),
      nickname: getNickname(prog, entry),
      homepageUrl: getHomepageUrl(prog, entry),
      distance: rawDistance
    };
  });

  return normalized
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 10);
});

function handleRematch() {
  emit('rematch');
  router.push(`/arena/${roomId}`);
}

function handleNewGame() {
  emit('new-game');
  router.push('/');
}
</script>

<style scoped>
.results-view {
  max-width: 880px;
  margin: 0 auto;
  padding: 1.25rem;
  background: #111827;
  color: #f8fafc;
  border: 2px solid #283548;
  border-radius: 18px;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
}

.results-header h1 {
  margin: 0;
  font-size: 1.4rem;
}

.subtitle {
  margin: 0.25rem 0 0;
  color: #94a3b8;
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.btn {
  border-radius: 10px;
  padding: 0.55rem 1rem;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}

.btn-primary {
  background: #38bdf8;
  color: #020617;
  border: none;
}

.btn-secondary {
  background: #1e293b;
  color: #f8fafc;
  border: 1px solid #334155;
}

.scoreboard-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.scoreboard-row {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  align-items: center;
  gap: 0.9rem;
  padding: 0.8rem 1rem;
  border-radius: 12px;
  background: #1e293b;
  border: 1px solid #283548;
}

.scoreboard-row.is-first {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
}

.rank-col {
  font-weight: 900;
  font-size: 1rem;
  text-align: center;
  color: #94a3b8;
}

.rank-col.gold-rank {
  color: #fbbf24;
  font-size: 1.15rem;
}

.program-name-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.program-nick {
  color: #94a3b8;
  font-size: 0.85rem;
}

.program-link-row {
  margin-top: 0.25rem;
  font-size: 0.84rem;
  word-break: break-word;
}

.homepage-link {
  color: #38bdf8;
  text-decoration: none;
  font-weight: 600;
}

.homepage-link:hover {
  text-decoration: underline;
}

.missing-link {
  color: #94a3b8;
  font-style: italic;
}

.distance-col {
  font-size: 0.88rem;
  font-weight: 700;
  color: #cbd5e1;
  font-variant-numeric: tabular-nums;
}

.empty-state {
  padding: 1.5rem;
  text-align: center;
  color: #94a3b8;
}

@media (max-width: 640px) {
  .scoreboard-row {
    grid-template-columns: 36px 1fr;
  }

  .distance-col {
    grid-column: 2;
  }
}
</style>