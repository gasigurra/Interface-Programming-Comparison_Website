'use strict';

// Store data in an object to keep the global namespace clean. In an actual implementation this would be interfacing a database...
function Data() {
  this.rooms = {};
  this.rooms['test'] = {
    lang: "en",
    questions: [
      {q: "How old are you?", 
       a: ["0-13", "14-18", "19-25", "26-35", "36-45","45-"]
      },
      {q: "How much do you enjoy coding?", 
       a: ["1", "2", "3", "4", "5"]
      }
    ],
    answers: [],
    currentQuestion: 0,
    players: []
  }
}

/***********************************************
For performance reasons, methods are added to the
prototype of the Data object/class
https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures
***********************************************/

Data.prototype.roomExists = function (roomId) {
  return typeof this.rooms[roomId] !== "undefined"
}

Data.prototype.createRoom = function(roomId, lang="en") {
  if (!this.roomExists(roomId)) {
    let room = {};
    room.lang = lang;  
    room.questions = [];
    room.answers = [];
    room.players = [];
    room.currentQuestion = 0;              
    this.rooms[roomId] = room;
    console.log("room created", roomId, room);
  }
  return this.rooms[roomId];
}

Data.prototype.getRoom = function(roomId) {
  if (this.roomExists(roomId)) {
    return this.rooms[roomId];
  }
  return {};
}

Data.prototype.addPlayer = function(roomId, name) {
  console.log("player will be added to", roomId, name);
  if (this.roomExists(roomId)) {
    this.rooms[roomId].players.push({name: name, answers: []})
  }
}

Data.prototype.getPlayers = function(roomId) {
  console.log("players requested for", roomId);
  if (this.roomExists(roomId)) { 
    return this.rooms[roomId].players
  }
  return [];
}

Data.prototype.addQuestion = function(roomId, q) {
  if (this.roomExists(roomId)) {
    this.rooms[roomId].questions.push(q);
  }
}

Data.prototype.activateQuestion = function(roomId, qId = null) {
  if (this.roomExists(roomId)) {
    const room = this.rooms[roomId];
    if (qId !== null) {
      room.currentQuestion = qId;
    }
    return room.questions[room.currentQuestion];
  }
  return {}
}

Data.prototype.getSubmittedAnswers = function(roomId) {
  if (this.roomExists(roomId)) {
    const room = this.rooms[roomId];
    const answers = room.answers[room.currentQuestion];
    if (typeof room.questions[room.currentQuestion] !== 'undefined') {
      return answers;
    }
  }
  return {}
}

Data.prototype.submitAnswer = function(roomId, answer) {
  if (this.roomExists(roomId)) {
    const room = this.rooms[roomId];
    let answers = room.answers[room.currentQuestion];
    // create answers object if no answers have yet been submitted
    if (typeof answers !== 'object') {
      answers = {};
      answers[answer] = 1;
      room.answers.push(answers);
    }
    // create answer property if that specific answer has not yet been submitted
    else if (typeof answers[answer] === 'undefined') {
      answers[answer] = 1;
    }
    // if the property already exists, increase the number
    else
      answers[answer] += 1
    console.log("answers looks like ", answers, typeof answers);
  }
}

export { Data };



