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
  try {
    const usernameInput = typeof req.body?.username === "string" ? req.body.username : "";
    const passwordInput = typeof req.body?.password === "string" ? req.body.password : "";
    const username = usernameInput.trim().toLowerCase();
    const password = passwordInput.trim();

    if (!username || !password || password.length < 6) {
      return res.status(400).json({ message: "Username and password (min 6) required" });
    }
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      return res
        .status(400)
        .json({ message: "Username must be 3-20 chars: lowercase letters, numbers, underscore" });
    }

    const exists = await User.findOne({ username });
    if (exists) return res.status(409).json({ message: "Username already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, passwordHash });
    return res.status(201).json({
      token: sign(user),
      user: { id: user._id, username: user.username, highScore: user.highScore },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Username already exists" });
    }
    return res.status(500).json({ message: "Signup failed. Please try again." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const usernameInput = typeof req.body?.username === "string" ? req.body.username : "";
    const passwordInput = typeof req.body?.password === "string" ? req.body.password : "";
    const username = usernameInput.trim().toLowerCase();
    const password = passwordInput.trim();

    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    return res.json({
      token: sign(user),
      user: { id: user._id, username: user.username, highScore: user.highScore },
    });
  } catch {
    return res.status(500).json({ message: "Login failed. Please try again." });
  }
});

export default router;
