<template>
  <div>
    Room link: 
    <input type="text" v-model="roomId">
    <button v-on:click="createRoom">
      Create room
    </button>
    <div>
      {{ uiLabels.question }}:
      <input type="text" v-model="question">
      <div>
        Answers:
        <input v-for="(_, i) in answers" 
               v-model="answers[i]" 
               v-bind:key="'answer' + i">
        <button v-on:click="addAnswer">
          Add answer alternative
        </button>
      </div>
    </div>
    <button v-on:click="addQuestion">
      Add question
    </button>
    <button v-on:click="getRandomCourseQuestion">
      {{ uiLabels.randomCourseQuestion }}
    </button>
    <input type="number" v-model="questionNumber">
    <button v-on:click="startGame">
      Start game
    </button>
    <button v-on:click="runQuestion">
      Run question
    </button>
    <router-link v-bind:to="'/result/' + roomId">Check result</router-link>
    Data: {{ roomData }}
  </div>
</template>

<script>
import io from 'socket.io-client';
const socket = io("localhost:3000");

export default {
  name: 'CreateView',
  data: function () {
    return {
      lang: localStorage.getItem("lang") || "en",
      roomId: "",
      question: "",
      answers: ["", ""],
      questionNumber: 0,
      roomData: {},
      uiLabels: {},
    }
  },
  created: function () {
    socket.on( "uiLabels", labels => this.uiLabels = labels );
    socket.on( "roomData", data => this.roomData = data );
    socket.on( "playersUpdate", p => this.roomData.players = p );
    socket.on( "randomCourseQuestion", question => {
      this.question = question.q;
      this.answers = question.a;
      this.addQuestion();
    });
    socket.emit( "getUILabels", this.lang );
  },
  methods: {
    createRoom: function () {
      socket.emit("createRoom", {roomId: this.roomId, lang: this.lang })
      socket.emit("joinRoom", this.roomId);
    },
    startGame: function () {
      socket.emit("startGame", this.roomId)
    },
    addQuestion: function () {
      socket.emit("addQuestion", {roomId: this.roomId, q: this.question, a: this.answers } )
    },
    getRandomCourseQuestion: function () {
      socket.emit("getRandomCourseQuestion", this.lang);
    },
    addAnswer: function () {
      this.answers.push("");
    },
    runQuestion: function () {
      socket.emit("runQuestion", {roomId: this.roomId, questionNumber: this.questionNumber})
    }
  }
}
</script>
