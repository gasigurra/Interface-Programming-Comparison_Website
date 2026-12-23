function getRoomId(data, payload) {
  const rawId = typeof payload === 'string' ? payload : payload?.roomId;
  return data.normalizeRoomId(rawId);
}

function sockets(io, socket, data, staticData) {
  const broadcastTurnTimeout = (roomId, arenaState) => {
    if (arenaState) {
      io.to(roomId).emit('arenaStateUpdate', arenaState);
    }
  };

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
  });

  socket.on('gameFinished', function(payload) {
    const roomId = getRoomId(data, payload);
    if (roomId) {
      data.finishGame(roomId);
    }
  });

  socket.on('disconnect', function() {
    const affectedRooms = data.releasePlayerPrograms(socket.id);
    for (const roomId of affectedRooms) {
      io.to(roomId).emit('selectedProgramsUpdate', data.getSelectedPrograms(roomId));
    }
  });
}

export { sockets };
