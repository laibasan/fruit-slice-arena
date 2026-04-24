import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    mode: { type: String, default: "single" },
    score: { type: Number, required: true },
    playedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    highScore: { type: Number, default: 0 },
    scores: { type: [Number], default: [] },
    matchHistory: { type: [matchSchema], default: [] },
    selectedBackground: { type: String, default: "" },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
