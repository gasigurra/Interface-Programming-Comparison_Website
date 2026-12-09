import { createServer } from "http";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { Server } from "socket.io";

import { Data } from "./Data.js";
import { StaticData } from "./StaticData.js";
import { sockets } from "./sockets.js";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Serve the built frontend (dist/) when available (after `npm run build`).
const distPath = fileURLToPath(new URL("../dist", import.meta.url));
const indexPath = path.join(distPath, "index.html");

if (existsSync(indexPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(indexPath);
  });
}

// Initialize mutable room state and static catalog data separately.
const data = new Data();
const staticData = new StaticData();

io.on("connection", function (socket) {
  sockets(this, socket, data, staticData);
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, function () {
  console.log("Server running on http://localhost:" + PORT);
});
