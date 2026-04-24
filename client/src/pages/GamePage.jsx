import { useEffect, useRef, useState } from "react";
import { Hands } from "@mediapipe/hands";
import { socket } from "../lib/socket";
import { api } from "../lib/api";

const FRUITS = ["apple", "melon", "orange"];

function movingAverage(points, next, size = 5) {
  const updated = [...points, next].slice(-size);
  const avg = updated.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { trail: updated, point: { x: avg.x / updated.length, y: avg.y / updated.length } };
}

export default function GamePage() {
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const gameRef = useRef({ fruits: [], particles: [], score: 0, over: false, combo: 0, bg: null, trail: [] });
  const [score, setScore] = useState(0);
  const [roomId, setRoomId] = useState("public-room");
  const [multiplayerScores, setMultiplayerScores] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/api/users/me").then(({ user }) => {
      if (user.selectedBackground) gameRef.current.bg = user.selectedBackground;
    });
  }, []);

  useEffect(() => {
    socket.connect();
    socket.emit("room:join", { roomId });
    socket.on("room:scores", setMultiplayerScores);
    socket.on("game:spawn", (fruit) => {
      gameRef.current.fruits.push(fruit);
    });
    return () => {
      socket.off("room:scores");
      socket.off("game:spawn");
      socket.disconnect();
    };
  }, [roomId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let raf;
    let lastSpawn = 0;

    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = (t) => {
      const game = gameRef.current;
      if (t - lastSpawn > 900 && !game.over) {
        const fruit = {
          id: crypto.randomUUID(),
          type: Math.random() < 0.18 ? "bomb" : FRUITS[(Math.random() * FRUITS.length) | 0],
          x: 80 + Math.random() * (canvas.width - 160),
          y: canvas.height + 24,
          vx: (Math.random() - 0.5) * 2.8,
          vy: - (12 + Math.random() * 3),
          r: 28,
          sliced: false,
        };
        game.fruits.push(fruit);
        socket.emit("game:spawn", { roomId, fruit });
        lastSpawn = t;
      }

      if (game.bg) {
        const bg = new Image();
        bg.src = game.bg;
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = "#020617";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      game.fruits = game.fruits.filter((f) => f.y < canvas.height + 70 && !f.sliced);
      for (const f of game.fruits) {
        f.vy += 0.24;
        f.x += f.vx * 2;
        f.y += f.vy * 2;
        ctx.beginPath();
        ctx.fillStyle = f.type === "bomb" ? "#ef4444" : "#22c55e";
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      game.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();

      game.particles = game.particles.filter((p) => p.life > 0);
      for (const p of game.particles) {
        p.life -= 1;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = `rgba(250, 204, 21, ${p.life / 30})`;
        ctx.fillRect(p.x, p.y, 3, 3);
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setLoading(false);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [roomId]);

  useEffect(() => {
    let stream;
    let alive = true;
    const setup = async () => {
      const video = videoRef.current;
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 } });
      video.srcObject = stream;
      await video.play();

      const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });

      let smoothHistory = [];
      hands.onResults((result) => {
        if (!alive) return;
        const lm = result.multiHandLandmarks?.[0]?.[8];
        if (!lm) return;
        const canvas = canvasRef.current;
        const game = gameRef.current;
        const raw = { x: lm.x * canvas.width, y: lm.y * canvas.height };
        const smoothed = movingAverage(smoothHistory, raw, 6);
        smoothHistory = smoothed.trail;
        game.trail = [...game.trail, smoothed.point].slice(-10);

        if (game.trail.length < 2 || game.over) return;
        const a = game.trail[game.trail.length - 2];
        const b = game.trail[game.trail.length - 1];
        const speed = Math.hypot(b.x - a.x, b.y - a.y);
        if (speed < 12) return;

        for (const fruit of game.fruits) {
          const dist = Math.hypot(fruit.x - b.x, fruit.y - b.y);
          if (dist < fruit.r) {
            fruit.sliced = true;
            if (fruit.type === "bomb") {
              game.over = true;
            } else {
              game.combo = Math.min(game.combo + 1, 5);
              const add = 10 + game.combo * 2;
              game.score += add;
              setScore(game.score);
              socket.emit("room:score", { roomId, score: game.score });
              for (let i = 0; i < 18; i++) {
                game.particles.push({
                  x: fruit.x,
                  y: fruit.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  life: 30,
                });
              }
              new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=").play().catch(() => {});
            }
          }
        }
      });

      const loop = async () => {
        if (!alive) return;
        await hands.send({ image: video });
        requestAnimationFrame(loop);
      };
      loop();
    };
    setup();
    return () => {
      alive = false;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [roomId]);

  useEffect(() => {
    return () => {
      const game = gameRef.current;
      api("/api/users/score", {
        method: "POST",
        body: JSON.stringify({ score: game.score, mode: "webcam" }),
      }).catch(() => {});
    };
  }, []);

  const over = gameRef.current.over;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded bg-slate-800 px-3 py-1">Score: {score}</span>
        <label className="rounded bg-slate-800 px-3 py-1">
          Room:
          <input className="ml-2 rounded bg-slate-700 px-2" value={roomId} onChange={(e) => setRoomId(e.target.value)} />
        </label>
        <span className="rounded bg-slate-800 px-3 py-1">Live: {Object.entries(multiplayerScores).map(([u, s]) => `${u}:${s}`).join(" | ") || "waiting"}</span>
      </div>

      <div className="relative h-[70vh] overflow-hidden rounded-xl border border-slate-800">
        {loading && <div className="absolute inset-0 z-20 grid place-items-center bg-black/80">Loading tracking + engine...</div>}
        {over && <div className="absolute inset-0 z-20 grid place-items-center bg-black/75 text-center"><div><h2 className="text-3xl font-bold text-red-400">Game Over</h2><p className="mt-2">Final score: {score}</p></div></div>}
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>
      <video ref={videoRef} className="mt-3 h-20 rounded border border-slate-700" muted playsInline />
    </div>
  );
}
