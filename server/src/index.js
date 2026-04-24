import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import { connectDb } from "./config/db.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true },
});

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

const roomScores = new Map();

io.on("connection", (socket) => {
  socket.on("room:join", ({ roomId }) => {
    socket.join(roomId);
    if (!roomScores.has(roomId)) roomScores.set(roomId, {});
    io.to(roomId).emit("room:scores", roomScores.get(roomId));
  });

  socket.on("room:score", ({ roomId, score }) => {
    const scores = roomScores.get(roomId) || {};
    scores[socket.id.slice(0, 6)] = score;
    roomScores.set(roomId, scores);
    io.to(roomId).emit("room:scores", scores);
  });

  socket.on("game:spawn", ({ roomId, fruit }) => {
    socket.to(roomId).emit("game:spawn", fruit);
  });

  socket.on("disconnect", () => {
    for (const [roomId, scores] of roomScores.entries()) {
      if (scores[socket.id.slice(0, 6)] !== undefined) {
        delete scores[socket.id.slice(0, 6)];
        io.to(roomId).emit("room:scores", scores);
      }
    }
  });
});

const port = Number(process.env.PORT || 4000);
connectDb()
  .then(() => server.listen(port, () => console.log(`Server running on :${port}`)))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
