'use strict';

export const ARENA_PROGRAM_IDS = ['E', 'ES', 'I', 'IT', 'K', 'W', 'STS', 'F', 'Q', 'X'];

export const INITIAL_DISTANCE = 80;
export const MIN_DISTANCE = 0;
export const MAX_DISTANCE = 100;
export const STRONG_MULTIPLIER = 1.5;

export const VALID_FEELINGS = ['Älskar', 'Gillar', 'Ogillar', 'Hatar'];

function round2(value) {
  return Math.round(value * 100) / 100;
}

function clampDistance(value) {
  return round2(Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, value)));
}

export function createInitialArenaPrograms() {
  return ARENA_PROGRAM_IDS.map(id => ({
    id,
    distance: INITIAL_DISTANCE
  }));
}

/**
 * Förberäknar antal hp per program och medelvärdet över alla program
 * för varje ämne i the_subjects.json baserat på all_programs.json.
 */
export function buildSubjectStats(allPrograms, subjectsData) {
  const programsByNickname = {};
  for (const programData of Object.values(allPrograms || {})) {
    const nickname = programData?.name?.nickname;
    if (nickname) {
      programsByNickname[nickname] = programData;
    }
  }

  const stats = {};

  for (const [subjectName, courseEntries] of Object.entries(subjectsData || {})) {
    const courseIds = new Set((courseEntries || []).map(course => course.id));
    const hpByProgram = {};
    let totalHp = 0;

    for (const arenaId of ARENA_PROGRAM_IDS) {
      const programData = programsByNickname[arenaId];

      let hp = 0;
      if (programData && Array.isArray(programData.courses)) {
        for (const course of programData.courses) {
          if (courseIds.has(course.id)) {
            hp += Number(course.credits) || 0;
          }
        }
      }

      hpByProgram[arenaId] = hp;
      totalHp += hp;
    }

    const averageHp = ARENA_PROGRAM_IDS.length > 0
      ? totalHp / ARENA_PROGRAM_IDS.length
      : 0;

    stats[subjectName] = {
      averageHp,
      hpByProgram
    };
  }

  return stats;
}

/**
 * Beräknar förändring i arenans avstånd (distance) för ett program.
 * Negativt delta = åker IN mot mitten (minskar distance).
 * Positivt delta = åker UT mot kanten (ökar distance).
 */
export function calculateDistanceDelta(hp, averageHp, feeling) {
  const diff = hp - averageHp;

  switch (feeling) {
    case 'Gillar':
      // Program över snittet åker IN med sqrt(hp över snittet).
      return diff > 0 ? -3*Math.sqrt(diff) : 0;

    case 'Älskar':
      // Program över snittet åker IN 1.5 * sqrt(hp över snittet).
      // Program under snittet åker UT med sqrt(hp under snittet).
      if (diff > 0) {
        return -STRONG_MULTIPLIER * 3*Math.sqrt(diff);
      }
      if (diff < 0) {
        return 3*Math.sqrt(-diff);
      }
      return 0;

    case 'Ogillar':
      // Program över snittet åker UT med sqrt(hp över snittet).
      return diff > 0 ? 3*Math.sqrt(diff) : 0;

    case 'Hatar':
      // Program över snittet åker UT 1.5 * sqrt(hp över snittet).
      // Program under snittet åker IN med sqrt(hp under snittet).
      if (diff > 0) {
        return STRONG_MULTIPLIER * 3*Math.sqrt(diff);
      }
      if (diff < 0) {
        return -3*Math.sqrt(-diff);
      }
      return 0;

    default:
      return 0;
  }
}

/**
 * Applicerar en attack (känsla + ämne) på nuvarande programpositioner.
 */
export function applySubjectAttack(currentPrograms, subjectStats, subject, feeling) {
  if (!VALID_FEELINGS.includes(feeling)) {
    return null;
  }

  const stats = subjectStats?.[subject];
  if (!stats) {
    return null;
  }

  const changes = [];
  const updatedPrograms = currentPrograms.map(program => {
    const hp = stats.hpByProgram[program.id] ?? 0;
    const diff = round2(hp - stats.averageHp);
    const rawDelta = calculateDistanceDelta(hp, stats.averageHp, feeling);
    const delta = round2(rawDelta);
    const previousDistance = program.distance;
    const newDistance = clampDistance(previousDistance + rawDelta);

    changes.push({
      id: program.id,
      hp,
      diff,
      delta,
      previousDistance,
      newDistance
    });

    return {
      ...program,
      distance: newDistance
    };
  });

  return {
    programs: updatedPrograms,
    move: {
      feeling,
      subject,
      averageHp: round2(stats.averageHp),
      changes
    }
  };
}
