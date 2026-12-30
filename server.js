
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static("public"));

const players = {};

io.on("connection", (socket) => {
  socket.on("player:join", (name) => {
    const safeName = String(name || "Player").slice(0, 16);

    players[socket.id] = {
      id: socket.id,
      name: safeName,
      x: Math.random() * 10 - 5,
      z: Math.random() * 10 - 5,
      rot: 0
    };

    socket.emit("world:init", Object.values(players));
    socket.broadcast.emit("player:joined", players[socket.id]);
  });

  socket.on("player:move", (data) => {
    const p = players[socket.id];
    if (!p || !data) return;

    const x = Number(data.x);
    const z = Number(data.z);
    const rot = Number(data.rot);

    if (![x, z, rot].every(Number.isFinite)) return;
    if (Math.abs(x) > 10000 || Math.abs(z) > 10000) return;

    p.x = x;
    p.z = z;
    p.rot = rot;

    socket.broadcast.emit("player:moved", p);
  });

  socket.on("chat:send", (message) => {
    const p = players[socket.id];
    if (!p) return;

    const msg = String(message || "").trim().slice(0, 150);
    if (!msg) return;

    io.emit("chat:message", {
      name: p.name,
      message: msg
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("player:left", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Open World Server running on port " + PORT);
});
