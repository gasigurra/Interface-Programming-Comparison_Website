<template>
    <header>
        <div>
            <h1>
                Välj ditt program
            </h1>
        </div>
    </header>
    <body>
      <div class = "grid-container">
        <div class="grid-item">
          <button type = "button" id = "b1" class = "small_btn">E</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b2" class = "small_btn">ES</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b3" class = "small_btn">I</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b4" class = "small_btn">IT</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b5" class = "small_btn">K</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b1" class = "small_btn">W</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b2" class = "small_btn">STS</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b3" class = "small_btn">F</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b4" class = "small_btn">Q</button>
        </div>
        <div class="grid-item">
          <button type = "button" id = "b5" class = "small_btn">TM</button>
        </div>
      </div>

      <div class="lobby-actions">
        <button type="button" class="lobby_btn" @click="goToLobby">
          Gå till lobby
        </button>
      </div>
    </body>
</template>


<script>
export default {
  name: 'SelectView',
  methods: {
    goToLobby() {
      const roomId = this.$route.params.id || 'test'
      this.$router.push({ name: 'LobbyView', params: { id: roomId } })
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

.lobby-actions {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}

.lobby_btn {
  padding: 14px 32px;
  font-size: 1.15rem;
  font-weight: bold;
  cursor: pointer;
}
</style>