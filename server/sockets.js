function getRoomId(data, payload) {
  const rawId = typeof payload === 'string' ? payload : payload?.roomId;
  return data.normalizeRoomId(rawId);
}

function sockets(io, socket, data, staticData) {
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
    socket.emit('roomJoined', { roomId });
    socket.emit('selectedProgramsUpdate', data.getSelectedPrograms(roomId));
  });

  socket.on('leaveRoom', function(payload) {
    const roomId = getRoomId(data, payload);
    if (!data.roomExists(roomId)) {
      return;
    }

    socket.leave(roomId);
    const updated = data.leaveRoom(roomId, socket.id);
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

    const updated = data.selectProgram(roomId, socket.id, d.program);
    io.to(roomId).emit('selectedProgramsUpdate', updated);
  });

  socket.on('startGame', function(payload) {
    const roomId = getRoomId(data, payload);
    if (!data.startGame(roomId)) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    io.to(roomId).emit('startGame');
  });

  socket.on('joinArena', function(payload) {
    const roomId = getRoomId(data, payload);
    const arenaState = data.getArenaState(roomId);
    if (!arenaState) {
      socket.emit('roomError', {
        code: 'NOT_FOUND',
        message: 'Rummet hittades inte.'
      });
      return;
    }

    socket.join(roomId);
    socket.emit('arenaStateUpdate', arenaState);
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

    const updated = data.applyAttack(roomId, staticData.getSubjectStats(), {
      feeling: payload.feeling,
      subject: payload.subject,
      program: payload.program,
      socketId: socket.id
    });

    if (!updated) {
      socket.emit('attackError', {
        code: 'INVALID_ATTACK',
        message: 'Ogiltig känsla eller ämne.'
      });
      return;
    }

    io.to(roomId).emit('arenaStateUpdate', updated);
  });

  socket.on('disconnect', function() {
    const affectedRooms = data.releasePlayerPrograms(socket.id);
    for (const roomId of affectedRooms) {
      io.to(roomId).emit('selectedProgramsUpdate', data.getSelectedPrograms(roomId));
    }
  });
}

export { sockets };
