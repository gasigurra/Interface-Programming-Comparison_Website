'use strict';
import {
  applySubjectAttack,
  createInitialArenaPrograms
} from './ProgramMovement.js';

// Store mutable room state in memory.
function Data() {
  this.rooms = {};

  // Pre-created room for local development (/select/test)
  this.rooms['TEST'] = {
    lang: 'en',
    status: 'select',
    selectedPrograms: {},
    programs: createInitialArenaPrograms(),
    history: []
  };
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
    this.rooms[id] = {
      lang,
      status: 'select',
      selectedPrograms: {},
      programs: createInitialArenaPrograms(),
      history: []
    };
    console.log('room created', id, this.rooms[id]);
  }
  return this.rooms[id];
};

Data.prototype.getRoom = function(roomId) {
  const id = this.normalizeRoomId(roomId);
  return this.rooms[id] || null;
};

Data.prototype.startGame = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return false;
  }
  room.status = 'playing';
  return true;
};

Data.prototype.selectProgram = function(roomId, socketId, program) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {};
  }
  const selected = room.selectedPrograms;

  // Do not overwrite if another player already owns this program
  if (selected[program] && selected[program] !== socketId) {
    return selected;
  }

  // Release any previous program chosen by this player
  for (const prog in selected) {
    if (selected[prog] === socketId) {
      delete selected[prog];
    }
  }

  selected[program] = socketId;
  return selected;
};

Data.prototype.getSelectedPrograms = function(roomId) {
  const room = this.getRoom(roomId);
  return room ? room.selectedPrograms : {};
};

Data.prototype.leaveRoom = function(roomId, socketId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return {};
  }
  const selected = room.selectedPrograms;

  for (const prog in selected) {
    if (selected[prog] === socketId) {
      delete selected[prog];
    }
  }

  return selected;
};

Data.prototype.releasePlayerPrograms = function(socketId) {
  const affectedRooms = [];

  for (const roomId in this.rooms) {
    const selected = this.rooms[roomId].selectedPrograms;
    for (const prog in selected) {
      if (selected[prog] === socketId) {
        delete selected[prog];
        affectedRooms.push(roomId);
      }
    }
  }

  return affectedRooms;
};

Data.prototype.getArenaState = function(roomId) {
  const room = this.getRoom(roomId);
  if (!room) {
    return null;
  }
  return {
    programs: room.programs,
    history: room.history
  };
};

Data.prototype.applyAttack = function(roomId, subjectStats, { feeling, subject, program, socketId }) {
  const room = this.getRoom(roomId);
  if (!room) {
    return null;
  }

  const result = applySubjectAttack(room.programs, subjectStats, subject, feeling);
  if (!result) {
    return null;
  }

  room.programs = result.programs;

  let attackerProgram = '';
  if (socketId) {
    for (const [prog, ownerSocketId] of Object.entries(room.selectedPrograms || {})) {
      if (ownerSocketId === socketId) {
        attackerProgram = prog;
        break;
      }
    }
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

  return {
    programs: room.programs,
    history: room.history,
    lastMove: result.move
  };
};

export { Data };
