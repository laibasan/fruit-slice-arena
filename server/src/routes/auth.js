import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

const router = Router();

function sign(user) {
  return jwt.sign({ sub: user._id.toString(), username: user.username }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

router.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password || password.length < 6) {
    return res.status(400).json({ message: "Username and password (min 6) required" });
  }
  const exists = await User.findOne({ username });
  if (exists) return res.status(409).json({ message: "Username already exists" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ username, passwordHash });
  res.status(201).json({
    token: sign(user),
    user: { id: user._id, username: user.username, highScore: user.highScore },
  });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });
  res.json({
    token: sign(user),
    user: { id: user._id, username: user.username, highScore: user.highScore },
  });
});

export default router;
