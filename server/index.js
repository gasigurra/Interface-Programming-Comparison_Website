import { createServer } from "http";
import { Server } from "socket.io";

const httpServer = createServer();
const io = new Server(httpServer, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET"],
      credentials: true
  }
});

// Initialize mutable room state and static catalog data separately.

import { Data } from "./Data.js";
import { StaticData } from "./StaticData.js";

//
import { sockets } from "./sockets.js";

let data = new Data();
let staticData = new StaticData();

io.on('connection', function (socket) {
  sockets(this, socket, data, staticData);
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, function() {
    console.log("Socket.io server running on http://localhost:" + PORT);
});
