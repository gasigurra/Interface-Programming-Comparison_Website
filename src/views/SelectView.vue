<template>
    <header>
        <div>
            <h1>Välj ditt program</h1>
            <p>Valt program: {{ selectedProgram }}</p>
        </div>
    </header>

    <body>
      <div class = "grid-container">
        <div class="grid-item">
          <button type = "button" id = "b1" class = "small_btn" @click="chooseProgram('E')">E</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b2" class = "small_btn" @click="chooseProgram('ES')">ES</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b3" class = "small_btn" @click="chooseProgram('I')">I</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b4" class = "small_btn" @click="chooseProgram('IT')">IT</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b5" class = "small_btn" @click="chooseProgram('K')">K</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b1" class = "small_btn" @click="chooseProgram('W')">W</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b2" class = "small_btn" @click="chooseProgram('STS')">STS</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b3" class = "small_btn" @click="chooseProgram('F')">F</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b4" class = "small_btn" @click="chooseProgram('Q')">Q</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b5" class = "small_btn" @click="chooseProgram('TM')">TM</button>
        </div>
      </div>

      <div class="lobby-actions">
        <button type="button" class="arena_btn" @click="goToArena">
          Gå till arena
        </button>
      </div>
      <div class="lobby-actions">
        <button type="button" class="start_btn" @click="goToStart">
          Lobby
        </button>
      </div>
    </body>
</template>


<script>
export default {
  name: 'SelectView',

    data() {
    return{
      selectedProgram: null
    }
  },

  methods: {

    chooseProgram(program) {
      this.selectedProgram = program
    },

    goToStart() {
      this.$router.push({ name: 'Start' })
    },
    goToArena() {
        const roomId = this.$route.params.id || 'test'
        this.$router.push({ name: 'ArenaView', params: { id: roomId } })
        }
    }
}

</script>


<style>
.grid-container {
  width: 75%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;
}

.grid-item {
  display: flex;
}

.small_btn {
  width: 100%;
  min-height: 110px;
  font-size: 1.5rem;
  font-weight: bold;
  cursor: pointer;
}

.small_btn:hover {
   background-color: lightskyblue;
   cursor: pointer;
}

.lobby-actions {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}

.arena_btn,
.start_btn,
.lobby_btn {
  padding: 14px 32px;
  font-size: 1.15rem;
  font-weight: bold;
  cursor: pointer;
}

.arena_btn:hover,
.start_btn:hover,
.lobby_btn:hover {
   background-color: lightskyblue;
   cursor: pointer;
}
</style>