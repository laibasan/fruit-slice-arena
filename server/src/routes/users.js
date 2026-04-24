import { Router } from "express";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/me", async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      username: req.user.username,
      highScore: req.user.highScore,
      selectedBackground: req.user.selectedBackground,
    },
  });
});

router.get("/dashboard", async (req, res) => {
  const leaderboard = await User.find().sort({ highScore: -1 }).limit(10).select("username highScore");
  res.json({
    highScore: req.user.highScore,
    matchHistory: req.user.matchHistory,
    leaderboard,
  });
});

router.post("/background", async (req, res) => {
  const { backgroundDataUrl } = req.body;
  if (!backgroundDataUrl || !backgroundDataUrl.startsWith("data:image/")) {
    return res.status(400).json({ message: "Invalid image data URL" });
  }
  req.user.selectedBackground = backgroundDataUrl;
  await req.user.save();
  res.json({ ok: true });
});

router.post("/score", async (req, res) => {
  const { score, mode = "single" } = req.body;
  const numeric = Number(score || 0);
  req.user.scores.push(numeric);
  req.user.matchHistory.unshift({ score: numeric, mode });
  req.user.matchHistory = req.user.matchHistory.slice(0, 100);
  req.user.highScore = Math.max(req.user.highScore, numeric);
  await req.user.save();
  res.json({ ok: true, highScore: req.user.highScore });
});

export default router;
