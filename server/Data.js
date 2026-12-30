'use strict';
import {
  applySubjectAttack,
  createInitialArenaPrograms
} from './ProgramMovement.js';

const DEFAULT_TURN_DURATION_MS = 30000;

function createEmptyRoom(lang = 'en') {
  return {
    lang,
    status: 'select',
    selectedPrograms: {},
    playerSockets: {},
    programs: createInitialArenaPrograms(),
    history: [],
    turnOrder: [],
    currentTurnIndex: 0,
    turnEndsAt: null,
    turnTimer: null
  };
}

// Store mutable room state in memory.
function Data(options = {}) {
  this.rooms = {};
  this.turnDurationMs = options.turnDurationMs || DEFAULT_TURN_DURATION_MS;

  // Pre-created room for local development (/select/test)
  this.rooms['TEST'] = createEmptyRoom('en');
}

Data.prototype.normalizeRoomId = function(roomId) {
  return typeof roomId === 'string' ? roomId.trim().toUpperCase() : '';
};

Data.prototype.roomExists = function(roomId) {
  const id = this.normalizeRoomId(roomId);
  return Boolean(id && this.rooms[id]);
};

Data.prototype.generateRoomId = function() {
  // Exclude easily confused characters (0/O, 1/I)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';

  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (this.roomExists(code));

  return code;
};

Data.prototype.createRoom = function(roomId, lang = 'en') {
  const id = this.normalizeRoomId(roomId);
  if (!id) {
    return null;
  }
  if (!this.roomExists(id)) {
    this.rooms[id] = createEmptyRoom(lang);
    console.log('room created', id, this.rooms[id]);
  }
  return this.rooms[id];
};

Data.prototype.getRoom = function(roomId) {
  const id = this.normalizeRoomId(roomId);
  return this.rooms[id] || null;
};

Data.prototype.resolveOwnerId = function(playerToken, socketId) {
  if (typeof playerToken === 'string' && playerToken.trim()) {
    return playerToken.trim();
  }
  return socketId || '';
};

Data.prototype.bindPlayerSocket = function(roomId, playerToken, socketId) {
  const room = this.getRoom(roomId);
  const ownerId = this.resolveOwnerId(playerToken, socketId);
  if (!room || !ownerId || !socketId) {
    return;
  }
  room.playerSockets[ownerId] = socketId;
};

Data.prototype.getProgramByOwner = function(roomId, ownerId) {
  const room = this.getRoom(roomId);
  if (!room || !ownerId) {
    return '';
  }
  for (const [prog, token] of Object.entries(room.selectedPrograms || {})) {
    if (token === ownerId) {
      return prog;
    }
  }
  return '';
};

Data.prototype.clearTurnTimer = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return;
  }
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  room.turnEndsAt = null;
};

Data.prototype.startTurnTimer = function(roomId, onTurnTimeout) {
  const room = this.getRoom(roomId);
  this.clearTurnTimer(roomId);
  if (!room || room.status !== 'playing' || room.turnOrder.length === 0) {
    return;
  }

  room.turnEndsAt = Date.now() + this.turnDurationMs;
  room.turnTimer = setTimeout(() => {
    room.turnTimer = null;
    if (room.status !== 'playing' || room.turnOrder.length === 0) {
      room.turnEndsAt = null;
      return;
    }

    const hasConnectedPlayer = Object.values(room.playerSockets).some(Boolean);
    if (!hasConnectedPlayer) {
      room.turnEndsAt = null;
      return;
    }

    room.currentTurnIndex = (room.currentTurnIndex + 1) % room.turnOrder.length;
    this.startTurnTimer(roomId, onTurnTimeout);
    if (typeof onTurnTimeout === 'function') {
      onTurnTimeout(roomId, this.getArenaState(roomId));
    }
  }, this.turnDurationMs);
};

Data.prototype.startGame = function(roomId, onTurnTimeout) {
  const room = this.getRoom(roomId);
  if (!room) {
    return { ok: false };
  }
  if (room.status === 'playing') {
    return { ok: true, alreadyStarted: true };
  }

  const shuffled = Object.keys(room.selectedPrograms);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  room.status = 'playing';
  room.turnOrder = shuffled;
  room.currentTurnIndex = 0;
  this.startTurnTimer(roomId, onTurnTimeout);
  return { ok: true, alreadyStarted: false };
};

Data.prototype.selectProgram = function(roomId, playerToken, socketId, program) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {};
  }
  const ownerId = this.resolveOwnerId(playerToken, socketId);
  if (!ownerId) {
    return this.getSelectedPrograms(roomId);
  }
  if (socketId) {
    room.playerSockets[ownerId] = socketId;
  }

  const selected = room.selectedPrograms;

  // Do not overwrite if another player already owns this program
  if (selected[program] && selected[program] !== ownerId) {
    return this.getSelectedPrograms(roomId);
  }

  // Release any previous program chosen by this player
  for (const prog in selected) {
    if (selected[prog] === ownerId) {
      delete selected[prog];
    }
  }

  selected[program] = ownerId;
  return this.getSelectedPrograms(roomId);
};

Data.prototype.getSelectedPrograms = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {};
  }
  const publicMap = {};
  for (const [program, ownerId] of Object.entries(room.selectedPrograms)) {
    publicMap[program] = room.playerSockets[ownerId] || '';
  }
  return publicMap;
};

Data.prototype.leaveRoom = function(roomId, playerToken, socketId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {};
  }
  let ownerId = typeof playerToken === 'string' && playerToken.trim() ? playerToken.trim() : '';
  if (!ownerId && socketId) {
    for (const [token, mappedSocketId] of Object.entries(room.playerSockets)) {
      if (mappedSocketId === socketId) {
        ownerId = token;
        break;
      }
    }
  }
  if (!ownerId) {
    ownerId = socketId || '';
  }

  if (room.status === 'select') {
    for (const prog in room.selectedPrograms) {
      if (room.selectedPrograms[prog] === ownerId) {
        delete room.selectedPrograms[prog];
      }
    }
    delete room.playerSockets[ownerId];
  } else if (room.status === 'playing' && socketId && room.playerSockets[ownerId] === socketId) {
    delete room.playerSockets[ownerId];
  }

  return this.getSelectedPrograms(roomId);
};

Data.prototype.releasePlayerPrograms = function(socketId) {
  const affectedRooms = [];

  for (const roomId in this.rooms) {
    const room = this.rooms[roomId];
    const disconnectedOwners = [];

    for (const [ownerId, mappedSocketId] of Object.entries(room.playerSockets)) {
      if (mappedSocketId === socketId) {
        disconnectedOwners.push(ownerId);
        delete room.playerSockets[ownerId];
      }
    }

    if (room.status === 'select' && disconnectedOwners.length > 0) {
      let removedAny = false;
      for (const prog in room.selectedPrograms) {
        if (disconnectedOwners.includes(room.selectedPrograms[prog])) {
          delete room.selectedPrograms[prog];
          removedAny = true;
        }
      }
      if (removedAny) {
        affectedRooms.push(roomId);
      }
    }
  }

  return affectedRooms;
};

Data.prototype.joinArena = function(roomId, { playerToken, socketId } = {}, onTurnTimeout) {
  const room = this.getRoom(roomId);
  if (!room) {
    return null;
  }
  const ownerId = this.resolveOwnerId(playerToken, socketId);
  const assignedProgram = this.getProgramByOwner(roomId, ownerId);
  if (socketId && ownerId) {
    room.playerSockets[ownerId] = socketId;
  }
  if (room.status === 'playing' && room.turnOrder.length > 0 && !room.turnTimer) {
    this.startTurnTimer(roomId, onTurnTimeout);
  }
  return {
    assignedProgram,
    state: this.getArenaState(roomId)
  };
};

Data.prototype.finishGame = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return false;
  }
  room.status = 'finished';
  this.clearTurnTimer(roomId);
  return true;
};

Data.prototype.getArenaState = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return null;
  }
  const currentTurnProgram = room.turnOrder.length > 0
    ? room.turnOrder[room.currentTurnIndex] || null
    : null;
  const remainingMs = room.turnEndsAt
    ? Math.max(0, room.turnEndsAt - Date.now())
    : null;

  return {
    status: room.status,
    programs: room.programs,
    history: room.history,
    turnOrder: room.turnOrder,
    currentTurnIndex: room.currentTurnIndex,
    currentTurnProgram,
    turnEndsAt: room.turnEndsAt,
    remainingMs,
    turnDurationMs: this.turnDurationMs
  };
};

Data.prototype.applyAttack = function(
  roomId,
  subjectStats,
  { feeling, subject, program, playerToken, socketId },
  onTurnTimeout
) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {
      error: {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      }
    };
  }
  if (room.status === 'finished') {
    return {
      error: {
        code: 'GAME_FINISHED',
        message: 'Spelet är redan avslutat.'
      }
    };
  }

  const normalizedToken = typeof playerToken === 'string' ? playerToken.trim() : '';
  const ownerId = this.resolveOwnerId(playerToken, socketId);
  let expectedProgram = '';

  if (room.turnOrder.length > 0) {
    expectedProgram = room.turnOrder[room.currentTurnIndex] || '';
    const expectedOwner = room.selectedPrograms[expectedProgram];
    const isValidTurn =
      ownerId === expectedOwner ||
      (!normalizedToken && socketId && room.playerSockets[expectedOwner] === socketId);

    if (!isValidTurn) {
      return {
        error: {
          code: 'NOT_YOUR_TURN',
          message: 'Det är inte din tur.'
        }
      };
    }
  }

  if (room.history.some(move => move.subject === subject)) {
    return {
      error: {
        code: 'SUBJECT_USED',
        message: 'Detta ämne har redan använts.'
      }
    };
  }

  const result = applySubjectAttack(room.programs, subjectStats, subject, feeling);
  if (!result) {
    return {
      error: {
        code: 'INVALID_ATTACK',
        message: 'Ogiltig känsla eller ämne.'
      }
    };
  }

  room.programs = result.programs;

  let attackerProgram = expectedProgram;
  if (!attackerProgram) {
    attackerProgram = this.getProgramByOwner(roomId, ownerId);
  }
  if (!attackerProgram && typeof program === 'string') {
    attackerProgram = program.trim();
  }

  room.history.unshift({
    id: `${Date.now()}-${room.history.length}`,
    program: attackerProgram,
    feeling,
    subject,
    changes: result.move.changes
  });

  const totalSubjects = Object.keys(subjectStats || {}).length;
  const usedSubjects = new Set(room.history.map(move => move?.subject).filter(Boolean));
  if (totalSubjects > 0 && usedSubjects.size >= totalSubjects) {
    this.finishGame(roomId);
  } else if (room.turnOrder.length > 0) {
    room.currentTurnIndex = (room.currentTurnIndex + 1) % room.turnOrder.length;
    this.startTurnTimer(roomId, onTurnTimeout);
  }

  return {
    state: {
      ...this.getArenaState(roomId),
      lastMove: result.move
    }
  };
};

Data.prototype.deleteOrResetRoom = function(roomId) {
  const id = this.normalizeRoomId(roomId);
  if (!this.roomExists(id)) {
    return { ok: false, action: null };
  }

  this.clearTurnTimer(id);

  if (id === 'TEST') {
    this.rooms['TEST'] = createEmptyRoom('en');
    return { ok: true, action: 'reset', roomId: id };
  }

  delete this.rooms[id];
  return { ok: true, action: 'deleted', roomId: id };
};

Data.prototype.getDevRoomsSnapshot = function(totalSubjects = 0) {
  const rooms = Object.entries(this.rooms).map(([roomId, room]) => {
    const selectedPrograms = Object.keys(room.selectedPrograms || {});
    return {
      roomId,
      isTestRoom: roomId === 'TEST',
      lang: room.lang,
      status: room.status,
      selectedPrograms,
      selectedCount: selectedPrograms.length,
      connectedPlayers: Object.values(room.playerSockets || {}).filter(Boolean).length,
      movesPlayed: Array.isArray(room.history) ? room.history.length : 0,
      totalSubjects,
      currentTurnProgram: room.turnOrder.length > 0
        ? (room.turnOrder[room.currentTurnIndex] || null)
        : null
    };
  });

  rooms.sort((a, b) => {
    if (a.roomId === 'TEST') return -1;
    if (b.roomId === 'TEST') return 1;
    return a.roomId.localeCompare(b.roomId);
  });

  return rooms;
};

export { Data };
