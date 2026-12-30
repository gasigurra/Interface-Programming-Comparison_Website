/* global process */
const DEV_ROOM = '__dev__';
const DEV_CODE = (process.env.DEV_CODE || 'dev123').trim();
const SERVER_STARTED_AT = Date.now();

function getRoomId(data, payload) {
  const rawId = typeof payload === 'string' ? payload : payload?.roomId;
  return data.normalizeRoomId(rawId);
}

function buildDevState(io, data, staticData) {
  const totalSubjects = Object.keys(staticData.getSubjectStats() || {}).length;
  const rooms = data.getDevRoomsSnapshot(totalSubjects);
  const connectedSockets = io.sockets.size;
  const devSockets = io.adapter.rooms.get(DEV_ROOM)?.size || 0;
  const playerSockets = Math.max(0, connectedSockets - devSockets);

  return {
    server: {
      connectedSockets,
      playerSockets,
      devSockets,
      totalRooms: rooms.length,
      roomsByStatus: {
        select: rooms.filter(r => r.status === 'select').length,
        playing: rooms.filter(r => r.status === 'playing').length,
        finished: rooms.filter(r => r.status === 'finished').length
      },
      startedAt: SERVER_STARTED_AT,
      uptimeSeconds: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
      turnDurationMs: data.turnDurationMs
    },
    rooms
  };
}

function sockets(io, socket, data, staticData) {
  socket.data.isDev = false;

  const emitDevState = () => {
    const devRoom = io.adapter.rooms.get(DEV_ROOM);
    if (!devRoom || devRoom.size === 0) {
      return;
    }
    io.to(DEV_ROOM).emit('devState', buildDevState(io, data, staticData));
  };

  const broadcastTurnTimeout = (roomId, arenaState) => {
    if (arenaState) {
      io.to(roomId).emit('arenaStateUpdate', arenaState);
    }
    emitDevState();
  };

  emitDevState();

  socket.on('getUILabels', function(lang) {
    socket.emit('uiLabels', staticData.getUILabels(lang));
  });

  socket.on('getRandomCourseQuestion', function(lang) {
    socket.emit('randomCourseQuestion', staticData.getRandomCourseQuestion(lang));
  });

  socket.on('createRoom', function(d = {}) {
    const lang = d.lang || 'en';
    const roomId = data.generateRoomId();
    data.createRoom(roomId, lang);
    socket.join(roomId);
    socket.emit('roomCreated', { roomId });
    emitDevState();
  });

  socket.on('joinRoom', function(payload) {
    const roomId = getRoomId(data, payload);
    const playerToken = typeof payload === 'object' ? payload?.playerToken : undefined;

    if (!roomId) {
      socket.emit('roomError', {
        code: 'INVALID_ID',
        message: 'Ange en rumskod.'
      });
      return;
    }

    const room = data.getRoom(roomId);
    if (!room) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    if (room.status === 'playing' && !socket.rooms.has(roomId)) {
      socket.emit('roomError', {
        code: 'GAME_ALREADY_STARTED',
        message: 'Spelet har redan startat.'
      });
      return;
    }

    socket.join(roomId);
    data.bindPlayerSocket(roomId, playerToken, socket.id);
    socket.emit('roomJoined', { roomId });
    io.to(roomId).emit('selectedProgramsUpdate', data.getSelectedPrograms(roomId));
    emitDevState();
  });

  socket.on('leaveRoom', function(payload) {
    const roomId = getRoomId(data, payload);
    if (!data.roomExists(roomId)) {
      return;
    }

    const playerToken = typeof payload === 'object' ? payload?.playerToken : undefined;
    socket.leave(roomId);
    const updated = data.leaveRoom(roomId, playerToken, socket.id);
    io.to(roomId).emit('selectedProgramsUpdate', updated);
    emitDevState();
  });

  socket.on('selectProgram', function(d = {}) {
    const roomId = data.normalizeRoomId(d.roomId);
    if (!roomId || !d.program) {
      return;
    }
    if (!data.roomExists(roomId)) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    const updated = data.selectProgram(roomId, d.playerToken, socket.id, d.program);
    io.to(roomId).emit('selectedProgramsUpdate', updated);
    emitDevState();
  });

  socket.on('startGame', function(payload) {
    const roomId = getRoomId(data, payload);
    const result = data.startGame(roomId, broadcastTurnTimeout);
    if (!result.ok) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    if (!result.alreadyStarted) {
      io.to(roomId).emit('startGame');
      emitDevState();
    }
  });

  socket.on('joinArena', function(payload) {
    const roomId = getRoomId(data, payload);
    const playerToken = typeof payload === 'object' ? payload?.playerToken : undefined;
    const joined = data.joinArena(
      roomId,
      { playerToken, socketId: socket.id },
      broadcastTurnTimeout
    );
    if (!joined) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    socket.join(roomId);
    socket.emit('playerAssignment', { program: joined.assignedProgram });
    socket.emit('arenaStateUpdate', joined.state);
    emitDevState();
  });

  socket.on('submitAttack', function(payload = {}) {
    const roomId = getRoomId(data, payload);
    if (!data.roomExists(roomId)) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    const result = data.applyAttack(
      roomId,
      staticData.getSubjectStats(),
      {
        feeling: payload.feeling,
        subject: payload.subject,
        program: payload.program,
        playerToken: payload.playerToken,
        socketId: socket.id
      },
      broadcastTurnTimeout
    );

    if (result.error) {
      socket.emit('attackError', result.error);
      return;
    }

    io.to(roomId).emit('arenaStateUpdate', result.state);
    emitDevState();
  });

  socket.on('gameFinished', function(payload) {
    const roomId = getRoomId(data, payload);
    if (roomId && data.finishGame(roomId)) {
      emitDevState();
    }
  });

  socket.on('devAuth', function(payload) {
    const rawCode = typeof payload === 'string' ? payload : payload?.code;
    const code = typeof rawCode === 'string' ? rawCode.trim() : '';

    if (!code || code !== DEV_CODE) {
      socket.data.isDev = false;
      socket.leave(DEV_ROOM);
      socket.emit('devAuthResult', { ok: false, message: 'Fel kod.' });
      return;
    }

    socket.data.isDev = true;
    socket.join(DEV_ROOM);
    socket.emit('devAuthResult', { ok: true });
    emitDevState();
  });

  socket.on('devLogout', function() {
    socket.data.isDev = false;
    socket.leave(DEV_ROOM);
    emitDevState();
  });

  socket.on('devRequestState', function() {
    if (!socket.data.isDev) {
      socket.emit('devAuthResult', { ok: false, message: 'Inte inloggad.' });
      return;
    }
    socket.emit('devState', buildDevState(io, data, staticData));
  });

  socket.on('devDeleteRoom', function(payload) {
    if (!socket.data.isDev) {
      socket.emit('devAuthResult', { ok: false, message: 'Inte inloggad.' });
      return;
    }

    const result = data.deleteOrResetRoom(getRoomId(data, payload));
    if (!result.ok) {
      socket.emit('devActionResult', { ok: false, message: 'Rummet hittades inte.' });
      return;
    }

    io.to(result.roomId).emit('roomError', {
      code: 'ROOM_CLOSED',
      message: result.action === 'reset'
        ? 'Testrummet har återställts.'
        : 'Rummet har stängts.'
    });
    io.in(result.roomId).socketsLeave(result.roomId);

    socket.emit('devActionResult', {
      ok: true,
      action: result.action,
      roomId: result.roomId
    });
    emitDevState();
  });

  socket.on('disconnect', function() {
    const affectedRooms = data.releasePlayerPrograms(socket.id);
    for (const roomId of affectedRooms) {
      io.to(roomId).emit('selectedProgramsUpdate', data.getSelectedPrograms(roomId));
    }
    emitDevState();
  });
}

export { sockets };
