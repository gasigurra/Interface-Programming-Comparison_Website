function sockets(io, socket, data, staticData) {
  
  socket.on('getUILabels', function(lang) {
    socket.emit('uiLabels', staticData.getUILabels(lang));
  });

  socket.on('getRandomCourseQuestion', function(lang) {
    socket.emit('randomCourseQuestion', staticData.getRandomCourseQuestion(lang));
  });

  socket.on('createRoom', function(d) {
    data.createRoom(d.roomId, d.lang)
    socket.emit('roomData', data.getRoom(d.roomId));
  });

  socket.on('addQuestion', function(d) {
    data.addQuestion(d.roomId, {q: d.q, a: d.a});
    socket.emit('questionUpdate', data.activateQuestion(d.roomId));
  });

  socket.on('joinRoom', function(roomId) {
    socket.join(roomId);
    socket.emit('questionUpdate', data.activateQuestion(roomId))
    socket.emit('submittedAnswersUpdate', data.getSubmittedAnswers(roomId));
  });

  socket.on('addPlayer', function(d) {
    data.addPlayer(d.roomId, d.name);
    io.to(d.roomId).emit('playersUpdate', data.getPlayers(d.roomId));
  });
  socket.on('startGame', function(roomId) {
    io.to(roomId).emit('startGame');
  })
  socket.on('runQuestion', function(d) {
    let question = data.activateQuestion(d.roomId, d.questionNumber);
    io.to(d.roomId).emit('questionUpdate', question);
    io.to(d.roomId).emit('submittedAnswersUpdate', data.getSubmittedAnswers(d.roomId));
  });

  socket.on('submitAnswer', function(d) {
    data.submitAnswer(d.roomId, d.answer);
    io.to(d.roomId).emit('submittedAnswersUpdate', data.getSubmittedAnswers(d.roomId));
  }); 
}

export { sockets };