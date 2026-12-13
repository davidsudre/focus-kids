import React, { useEffect, useRef, useState, useCallback } from "react";
import { KidProfile } from "../types";
import {
  Rocket,
  Play,
  Pause,
  RotateCcw,
  Heart,
  Zap,
  Trophy,
  Shield,
  Sparkles,
  Gift,
  Snowflake,
  Crown,
  AlertTriangle,
} from "lucide-react";
import {
  getShipTrailById,
  getSpaceshipEvolution,
  MysteryChestResult,
} from "../lib/spaceCatalog";
import { XpEconomySummary } from "../lib/analyticsEngine";
import {
  playClickSound,
  playLaserSound,
  playSnowballThrowSound,
  playMeteorPopSound,
  playStarCollectSound,
  playHitDamageSound,
  playChestOpenSound,
  playMissionSuccessSound,
  playChristmasJingleChime,
  playBossAlertSound,
  playBossDefeatedJingle,
} from "../lib/sounds";
import MysteryChestModal from "./MysteryChestModal";

type GameState = "TITLE_MENU" | "PLAYING" | "PAUSED" | "ROUND_SUMMARY";
type ArenaMode = "christmas" | "classic";

interface SpaceshipMinigameProps {
  profile: KidProfile;
  xpEconomy: XpEconomySummary;
  onCompleteMinigameRun: (payload: {
    score: number;
    meteorsDestroyed: number;
    starsCollected: number;
    chestsCaught: number;
    bossesDefeated: number;
    rawXpEarned: number;
    arenaMode: ArenaMode;
  }) => Promise<{ awardedXp: number; newRecord: boolean }>;
  onOpenMinigameChest: (arenaMode: ArenaMode) => Promise<MysteryChestResult>;
  onGoToHangar: () => void;
}

interface LaserBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  shape: "beam" | "star" | "frost" | "candy" | "snowball";
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  kind: "icicle" | "coal" | "frost_orb";
}

interface MeteorEntity {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  hp: number;
  maxHp: number;
  angle: number;
  rotSpeed: number;
  hue: string;
  craterSeed: number;
  enemyKind: "meteor" | "snowball" | "ice_comet" | "grinch_drone";
  zigPhase?: number;
}

interface BossEntity {
  kind: "frosty_robo" | "mecha_grinch" | "yeti_king";
  name: string;
  x: number;
  y: number;
  targetY: number;
  r: number;
  vx: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  telegraphTimer: number;
  hitFlashTimer: number;
  phase: number;
}

interface PickupEntity {
  x: number;
  y: number;
  vy: number;
  kind: "star" | "shield" | "double_laser" | "magnet" | "chest";
  r: number;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface BgStar {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
}

interface SnowflakeFlake {
  x: number;
  y: number;
  r: number;
  speed: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
}

const CANVAS_W = 540;
const CANVAS_H = 620;

const CHRISTMAS_BOSS_ROSTER: {
  kind: BossEntity["kind"];
  name: string;
  baseHp: number;
  speed: number;
  radius: number;
}[] = [
  {
    kind: "frosty_robo",
    name: "Mega Frosty Robô",
    baseHp: 24,
    speed: 105,
    radius: 44,
  },
  {
    kind: "mecha_grinch",
    name: "Mecha-Grinch",
    baseHp: 34,
    speed: 145,
    radius: 42,
  },
  {
    kind: "yeti_king",
    name: "Rei Yeti Galáctico",
    baseHp: 44,
    speed: 125,
    radius: 48,
  },
];

export default function SpaceshipMinigame({
  profile,
  xpEconomy,
  onCompleteMinigameRun,
  onOpenMinigameChest,
  onGoToHangar,
}: SpaceshipMinigameProps) {
  const [arenaMode, setArenaMode] = useState<ArenaMode>("christmas");
  const [gameState, setGameState] = useState<GameState>("TITLE_MENU");
  const [hud, setHud] = useState({
    score: 0,
    lives: 3,
    combo: 1,
    chests: 0,
    bossesDefeated: 0,
    superCharge: 0,
    shieldActive: false,
    doubleLaserSec: 0,
    magnetSec: 0,
    meteorsDestroyed: 0,
    starsCollected: 0,
    bossName: "" as string,
    bossHp: 0,
    bossMaxHp: 0,
    bossWarningName: "" as string,
  });

  const [roundSummary, setRoundSummary] = useState<{
    score: number;
    meteorsDestroyed: number;
    starsCollected: number;
    chestsCaught: number;
    bossesDefeated: number;
    awardedXp: number;
    rawXp: number;
    newRecord: boolean;
    chestsRemainingToOpen: number;
    arenaMode: ArenaMode;
  } | null>(null);

  const [openingChestResult, setOpeningChestResult] =
    useState<MysteryChestResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const pointerXRef = useRef<number | null>(null);
  const arenaModeRef = useRef<ArenaMode>(arenaMode);

  useEffect(() => {
    arenaModeRef.current = arenaMode;
  }, [arenaMode]);

  const shipTrail = getShipTrailById(profile.activeShipTrailId);
  const shipEvolution = getSpaceshipEvolution(xpEconomy.totalXp);
  const isHolidayArena = arenaMode === "christmas";

  // Mutable live game world ref (keeps 60fps loop zero-allocation in React state)
  const worldRef = useRef({
    shipX: CANVAS_W / 2,
    shipY: CANVAS_H - 78,
    lives: 3,
    score: 0,
    combo: 1,
    comboTimer: 0,
    invulnTimer: 0,
    shieldActive: false,
    doubleLaserTimer: 0,
    magnetTimer: 0,
    superCharge: 0,
    fireCooldown: 0,
    meteorSpawnTimer: 0.7,
    pickupSpawnTimer: 1.5,
    chestSpawnTimer: 11,
    bossTimer: 18,
    bossWarningTimer: 0,
    bossWarningName: "",
    bossIndex: 0,
    bossesDefeated: 0,
    boss: null as BossEntity | null,
    elapsed: 0,
    meteorsDestroyed: 0,
    starsCollected: 0,
    chestsCaught: 0,
    shotIndex: 0,
    lasers: [] as LaserBullet[],
    enemyBullets: [] as EnemyBullet[],
    meteors: [] as MeteorEntity[],
    pickups: [] as PickupEntity[],
    particles: [] as Particle[],
    bgStars: Array.from({ length: 60 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      size: 1 + Math.random() * 2.1,
      speed: 25 + Math.random() * 85,
      alpha: 0.35 + Math.random() * 0.65,
    })) as BgStar[],
    snowflakes: Array.from({ length: 44 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      r: 1.8 + Math.random() * 3.2,
      speed: 45 + Math.random() * 65,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 12 + Math.random() * 22,
      alpha: 0.45 + Math.random() * 0.5,
    })) as SnowflakeFlake[],
  });

  const finishRound = useCallback(async () => {
    const w = worldRef.current;
    const mode = arenaModeRef.current;
    setGameState("ROUND_SUMMARY");
    if (mode === "christmas") {
      playChristmasJingleChime();
    } else {
      playMissionSuccessSound();
    }

    const rawXp = Math.min(
      110,
      Math.max(
        8,
        Math.round(w.score / 22) +
          w.chestsCaught * 12 +
          w.bossesDefeated * 22 +
          Math.floor(w.meteorsDestroyed / 3)
      )
    );

    const { awardedXp, newRecord } = await onCompleteMinigameRun({
      score: w.score,
      meteorsDestroyed: w.meteorsDestroyed,
      starsCollected: w.starsCollected,
      chestsCaught: w.chestsCaught,
      bossesDefeated: w.bossesDefeated,
      rawXpEarned: rawXp,
      arenaMode: mode,
    });

    setRoundSummary({
      score: w.score,
      meteorsDestroyed: w.meteorsDestroyed,
      starsCollected: w.starsCollected,
      chestsCaught: w.chestsCaught,
      bossesDefeated: w.bossesDefeated,
      awardedXp,
      rawXp,
      newRecord,
      chestsRemainingToOpen: w.chestsCaught,
      arenaMode: mode,
    });
  }, [onCompleteMinigameRun]);

  const startNewGame = useCallback(() => {
    if (arenaModeRef.current === "christmas") {
      playChristmasJingleChime();
    } else {
      playClickSound();
    }
    pointerXRef.current = null;
    keysRef.current = { left: false, right: false };

    const w = worldRef.current;
    w.shipX = CANVAS_W / 2;
    w.shipY = CANVAS_H - 78;
    w.lives = 3;
    w.score = 0;
    w.combo = 1;
    w.comboTimer = 0;
    w.invulnTimer = 0;
    w.shieldActive = false;
    w.doubleLaserTimer = 0;
    w.magnetTimer = 0;
    w.superCharge = 0;
    w.fireCooldown = 0;
    w.meteorSpawnTimer = 0.6;
    w.pickupSpawnTimer = 1.4;
    w.chestSpawnTimer = 11;
    w.bossTimer = 18;
    w.bossWarningTimer = 0;
    w.bossWarningName = "";
    w.bossIndex = 0;
    w.bossesDefeated = 0;
    w.boss = null;
    w.elapsed = 0;
    w.meteorsDestroyed = 0;
    w.starsCollected = 0;
    w.chestsCaught = 0;
    w.shotIndex = 0;
    w.lasers = [];
    w.enemyBullets = [];
    w.meteors = [];
    w.pickups = [];
    w.particles = [];

    setRoundSummary(null);
    setHud({
      score: 0,
      lives: 3,
      combo: 1,
      chests: 0,
      bossesDefeated: 0,
      superCharge: 0,
      shieldActive: false,
      doubleLaserSec: 0,
      magnetSec: 0,
      meteorsDestroyed: 0,
      starsCollected: 0,
      bossName: "",
      bossHp: 0,
      bossMaxHp: 0,
      bossWarningName: "",
    });
    setGameState("PLAYING");
  }, []);

  const triggerSuperBurst = useCallback(() => {
    const w = worldRef.current;
    if (gameState !== "PLAYING" || w.superCharge < 100) return;

    w.superCharge = 0;
    const isXmas = arenaModeRef.current === "christmas";
    if (isXmas) {
      playChristmasJingleChime();
    } else {
      playChestOpenSound();
    }

    // Clear all regular enemies with festive confetti/snow particles
    for (const m of w.meteors) {
      w.score += 20 * w.combo;
      w.meteorsDestroyed += 1;
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 170;
        w.particles.push({
          x: m.x,
          y: m.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45,
          maxLife: 0.45,
          color: isXmas
            ? i % 3 === 0
              ? "#fde047"
              : i % 3 === 1
              ? "#e0f2fe"
              : "#34d399"
            : i % 2 === 0
            ? "#fde047"
            : shipTrail.laserColor,
          size: 3 + Math.random() * 3,
        });
      }
    }
    w.meteors = [];

    // Also clear all incoming boss projectiles!
    for (const eb of w.enemyBullets) {
      for (let i = 0; i < 5; i++) {
        const ang = Math.random() * Math.PI * 2;
        w.particles.push({
          x: eb.x,
          y: eb.y,
          vx: Math.cos(ang) * 90,
          vy: Math.sin(ang) * 90,
          life: 0.3,
          maxLife: 0.3,
          color: "#e0f2fe",
          size: 3,
        });
      }
    }
    w.enemyBullets = [];

    // Deal heavy Super Nevasca damage directly to active Boss!
    if (w.boss) {
      w.boss.hp = Math.max(1, w.boss.hp - 8);
      w.boss.hitFlashTimer = 0.25;
      w.score += 80;
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 190;
        w.particles.push({
          x: w.boss.x,
          y: w.boss.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.5,
          maxLife: 0.5,
          color: i % 2 === 0 ? "#fde047" : "#bae6fd",
          size: 4 + Math.random() * 3,
        });
      }
    }

    for (let angle = -0.5; angle <= 0.5; angle += 0.2) {
      w.lasers.push({
        x: w.shipX,
        y: w.shipY - 26,
        vx: Math.sin(angle) * 280,
        vy: -560,
        color: isXmas ? "#fef08a" : "#fde047",
        shape: isXmas ? "frost" : "star",
      });
    }
  }, [gameState, shipTrail.laserColor]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = true;
        pointerXRef.current = null;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = true;
        pointerXRef.current = null;
      } else if (e.key === " " && gameState === "PLAYING") {
        e.preventDefault();
        triggerSuperBurst();
      } else if (e.key === "Escape" && gameState === "PLAYING") {
        setGameState("PAUSED");
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [gameState, triggerSuperBurst]);

  // Main 60fps Canvas Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();
    let hudTick = 0;

    const spawnParticles = (x: number, y: number, color: string, count = 10) => {
      const w = worldRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 145;
        w.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const drawStarShape = (
      cx: number,
      cy: number,
      outerR: number,
      innerR: number,
      fill: string
    ) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const drawSnowflakeBolt = (cx: number, cy: number, r: number, color: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const ang = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * -r, Math.sin(ang) * -r);
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawSnowballBullet = (cx: number, cy: number) => {
      ctx.save();
      const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 7.5);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.65, "#e0f2fe");
      grad.addColorStop(1, "#38bdf8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };

    const drawBoss = (boss: BossEntity, nowSec: number) => {
      ctx.save();
      ctx.translate(boss.x, boss.y);

      const bobY = Math.sin(nowSec * 4) * 4;
      ctx.translate(0, bobY);

      // Telegraph attack glow halo
      if (boss.telegraphTimer > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, boss.r + 12 + Math.sin(nowSec * 28) * 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (boss.kind === "frosty_robo") {
        // MEGA FROSTY ROBÔ (Giant Snowman Mech!)
        // Side thruster shoulders
        ctx.fillStyle = "#0284c7";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-48, -10, 16, 26, 6);
        ctx.roundRect(32, -10, 16, 26, 6);
        ctx.fill();
        ctx.stroke();

        // Main snowman mech torso
        ctx.beginPath();
        ctx.arc(0, 10, 34, 0, Math.PI * 2);
        ctx.fillStyle = boss.hitFlashTimer > 0 ? "#ffffff" : "#e0f2fe";
        ctx.fill();
        ctx.strokeStyle = "#0369a1";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Festive crimson scarf
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.roundRect(-26, -12, 52, 11, 5);
        ctx.fill();
        ctx.fillRect(10, -4, 10, 22);

        // Head sphere
        ctx.beginPath();
        ctx.arc(0, -22, 22, 0, Math.PI * 2);
        ctx.fillStyle = boss.hitFlashTimer > 0 ? "#ffffff" : "#f8fafc";
        ctx.fill();
        ctx.strokeStyle = "#0369a1";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Robotic glowing crimson visor
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(-16, -29, 32, 11, 5);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-7, -23.5, 3.5, 0, Math.PI * 2);
        ctx.arc(7, -23.5, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Carrot laser nose
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(14, -14);
        ctx.lineTo(0, -11);
        ctx.closePath();
        ctx.fill();

        // Metallic Top Hat with gold ribbon
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-20, -44, 40, 6);
        ctx.fillRect(-14, -60, 28, 17);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(-14, -49, 28, 5);
      } else if (boss.kind === "mecha_grinch") {
        // MECHA-GRINCH (Emerald Mech Villain with Santa Hat!)
        // Twin coal cannons
        ctx.fillStyle = "#475569";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-48, -4, 15, 32, 6);
        ctx.roundRect(33, -4, 15, 32, 6);
        ctx.fill();
        ctx.stroke();

        // Armored green hull
        ctx.beginPath();
        ctx.arc(0, 4, 36, 0, Math.PI * 2);
        ctx.fillStyle = boss.hitFlashTimer > 0 ? "#ffffff" : "#16a34a";
        ctx.fill();
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Mischievous glowing yellow eyes & angry brows
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(-12, -6, 7, 5, 0.25, 0, Math.PI * 2);
        ctx.ellipse(12, -6, 7, 5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(-11, -6, 2.6, 0, Math.PI * 2);
        ctx.arc(11, -6, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Zig-zag mech grin
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-18, 12);
        ctx.quadraticCurveTo(0, 24, 18, 12);
        ctx.stroke();

        // Stolen Santa Cap on top
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.moveTo(-24, -26);
        ctx.quadraticCurveTo(4, -58, 28, -32);
        ctx.lineTo(24, -24);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(-26, -28, 52, 9, 5);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(28, -32, 6.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // REI YETI GALÁCTICO (Crowned Frost Titan!)
        // Frost crystal aura spikes
        ctx.fillStyle = "#38bdf8";
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6 + nowSec * 0.8;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 44, Math.sin(ang) * 44, 7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Massive glacial Yeti body
        ctx.beginPath();
        ctx.arc(0, 4, 40, 0, Math.PI * 2);
        ctx.fillStyle = boss.hitFlashTimer > 0 ? "#ffffff" : "#dbeafe";
        ctx.fill();
        ctx.strokeStyle = "#1d4ed8";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Blue Yeti Face Plate
        ctx.beginPath();
        ctx.ellipse(0, -2, 24, 18, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#1e3a8a";
        ctx.fill();

        // Glowing cyan eyes
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(-10, -5, 4.5, 0, Math.PI * 2);
        ctx.arc(10, -5, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Golden King Crown
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-20, -32);
        ctx.lineTo(-22, -52);
        ctx.lineTo(-8, -42);
        ctx.lineTo(0, -56);
        ctx.lineTo(8, -42);
        ctx.lineTo(22, -52);
        ctx.lineTo(20, -32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawShip = (w: typeof worldRef.current) => {
      const { shipX: x, shipY: y } = w;
      const stage = shipEvolution.current.stage;
      const useSleighHull =
        arenaMode === "christmas" || shipTrail.hullShape === "sleigh";

      ctx.save();
      ctx.translate(x, y);

      if (w.invulnTimer > 0 && Math.floor(w.invulnTimer * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Shield bubble
      if (w.shieldActive) {
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fillStyle =
          arenaMode === "christmas"
            ? "rgba(186, 230, 253, 0.25)"
            : "rgba(56, 189, 248, 0.22)";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = arenaMode === "christmas" ? "#bae6fd" : "#38bdf8";
        ctx.stroke();
      }

      // Thruster flame glow
      const flameH = 16 + Math.sin(w.elapsed * 32) * 5;
      const drawFlame = (fx: number, fy: number, scale = 1) => {
        ctx.beginPath();
        ctx.moveTo(fx - 6 * scale, fy);
        ctx.lineTo(fx, fy + flameH * scale);
        ctx.lineTo(fx + 6 * scale, fy);
        ctx.closePath();
        ctx.fillStyle = shipTrail.thrusterColors[0];
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(fx - 3 * scale, fy);
        ctx.lineTo(fx, fy + flameH * 0.65 * scale);
        ctx.lineTo(fx + 3 * scale, fy);
        ctx.closePath();
        ctx.fillStyle = shipTrail.thrusterColors[1];
        ctx.fill();
      };

      if (useSleighHull) {
        // EVOLVING 3-STAGE SANTA TURBO SLEIGH!
        if (stage === 1) {
          drawFlame(0, 25, 1.1);
        } else if (stage === 2) {
          drawFlame(-12, 25, 1.0);
          drawFlame(12, 25, 1.0);
        } else {
          drawFlame(-15, 25, 0.95);
          drawFlame(0, 27, 1.2);
          drawFlame(15, 25, 0.95);
        }

        // Stage 2 & 3 Golden Reindeer Energy Wings
        if (stage >= 2) {
          ctx.fillStyle = stage === 3 ? "#facc15" : "#059669";
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2;
          ctx.beginPath();
          const wingSpan = stage === 3 ? 35 : 30;
          ctx.moveTo(-wingSpan, 14);
          ctx.lineTo(-18, -8);
          ctx.lineTo(18, -8);
          ctx.lineTo(wingSpan, 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Golden curved sleigh runners on both sides
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = stage === 3 ? 5 : 4.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-25, 24);
        ctx.lineTo(-25, -12);
        ctx.quadraticCurveTo(-25, -24, -17, -28);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(25, 24);
        ctx.lineTo(25, -12);
        ctx.quadraticCurveTo(25, -24, 17, -28);
        ctx.stroke();

        // Runner struts
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-24, 14);
        ctx.lineTo(-16, 14);
        ctx.moveTo(-24, -4);
        ctx.lineTo(-16, -4);
        ctx.moveTo(24, 14);
        ctx.lineTo(16, 14);
        ctx.moveTo(24, -4);
        ctx.lineTo(16, -4);
        ctx.stroke();

        // Main crimson sleigh body
        ctx.beginPath();
        ctx.moveTo(0, -31);
        ctx.quadraticCurveTo(20, -16, 19, 22);
        ctx.lineTo(-19, 22);
        ctx.quadraticCurveTo(-20, -16, 0, -31);
        ctx.closePath();
        ctx.fillStyle =
          shipTrail.season === "christmas_2026" ? shipTrail.hullPrimary : "#dc2626";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#facc15";
        ctx.stroke();

        // Festive green gift sack in back
        ctx.beginPath();
        ctx.roundRect(-13, 6, 26, 13, 6);
        ctx.fillStyle = "#16a34a";
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Cockpit dome
        ctx.beginPath();
        ctx.ellipse(0, -8, 9, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#bae6fd";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        // Stage 3 Aurora Nose Arc
        if (stage === 3) {
          ctx.beginPath();
          ctx.arc(0, -10, 26, Math.PI * 1.22, Math.PI * 1.78);
          ctx.strokeStyle = "rgba(125, 211, 252, 0.85)";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Glowing Bethlehem Star ornament on sleigh nose
        drawStarShape(0, -22, 6, 2.8, "#fde047");

        ctx.restore();
        return;
      }

      // CLASSIC 3-STAGE SPACESHIP HULL
      if (stage === 1) {
        drawFlame(0, 22, 1.1);
      } else if (stage === 2) {
        drawFlame(-12, 22, 0.95);
        drawFlame(12, 22, 0.95);
      } else {
        drawFlame(-15, 22, 0.85);
        drawFlame(0, 24, 1.15);
        drawFlame(15, 22, 0.85);
      }

      ctx.fillStyle = shipTrail.hullAccent;
      ctx.beginPath();
      if (stage === 1) {
        ctx.moveTo(-24, 20);
        ctx.lineTo(-10, -4);
        ctx.lineTo(10, -4);
        ctx.lineTo(24, 20);
      } else if (stage === 2) {
        ctx.moveTo(-30, 18);
        ctx.lineTo(-14, -8);
        ctx.lineTo(14, -8);
        ctx.lineTo(30, 18);
      } else {
        ctx.moveTo(-34, 16);
        ctx.lineTo(-22, -6);
        ctx.lineTo(0, -14);
        ctx.lineTo(22, -6);
        ctx.lineTo(34, 16);
      }
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.quadraticCurveTo(18, -10, 14, 22);
      ctx.lineTo(-14, 22);
      ctx.quadraticCurveTo(-18, -10, 0, -30);
      ctx.closePath();
      ctx.fillStyle = shipTrail.hullPrimary;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -6, 8, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#7dd3fc";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      drawStarShape(0, 11, 6, 3, "#fde047");

      ctx.restore();
    };

    const damagePlayer = (w: typeof worldRef.current, impactX: number, impactY: number) => {
      spawnParticles(impactX, impactY, "#ef4444", 16);
      if (w.shieldActive) {
        w.shieldActive = false;
        w.invulnTimer = 1.25;
        playMeteorPopSound();
        return false;
      }
      playHitDamageSound();
      w.lives -= 1;
      w.combo = 1;
      w.invulnTimer = 1.65;
      if (w.lives <= 0) {
        finishRound();
        return true;
      }
      return false;
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now * 0.001;
      const w = worldRef.current;
      const isXmas = arenaMode === "christmas";

      // Clear & draw vibrant backdrop (Winter Aurora vs Classic Space)
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      if (isXmas) {
        grad.addColorStop(0, "#051923");
        grad.addColorStop(0.45, "#0d3538");
        grad.addColorStop(0.85, "#15264c");
        grad.addColorStop(1, "#1e1b4b");
      } else {
        grad.addColorStop(0, "#09122e");
        grad.addColorStop(0.55, "#152a64");
        grad.addColorStop(1, "#0f1f4a");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      if (isXmas) {
        // Gentle Aurora Borealis ribbons
        ctx.save();
        const t = now * 0.0007;
        const aurora1 = ctx.createLinearGradient(0, 40, CANVAS_W, 240);
        aurora1.addColorStop(0, "rgba(16, 185, 129, 0)");
        aurora1.addColorStop(0.35, "rgba(52, 211, 153, 0.22)");
        aurora1.addColorStop(0.65, "rgba(56, 189, 248, 0.18)");
        aurora1.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = aurora1;
        ctx.beginPath();
        ctx.moveTo(0, 120);
        for (let px = 0; px <= CANVAS_W; px += 45) {
          const py = 95 + Math.sin(px * 0.012 + t) * 28;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(CANVAS_W, 230);
        ctx.lineTo(0, 230);
        ctx.closePath();
        ctx.fill();

        // Distant Snowy North Pole Moon + Bethlehem Star
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(96, 125, 40, 0, Math.PI * 2);
        ctx.fillStyle = "#e0f2fe";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(96, 125, 64, 13, -0.25, 0, Math.PI * 2);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.globalAlpha = 0.5;
        drawStarShape(455, 105, 16, 5, "#fef08a");
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(88, 120, 42, 0, Math.PI * 2);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(88, 120, 68, 14, -0.3, 0, Math.PI * 2);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(465, 250, 30, 0, Math.PI * 2);
        ctx.fillStyle = "#f97316";
        ctx.fill();
        ctx.restore();
      }

      // Animated scrolling stars
      for (const s of w.bgStars) {
        if (gameState === "PLAYING") {
          s.y += s.speed * dt;
          if (s.y > CANVAS_H) {
            s.y = -4;
            s.x = Math.random() * CANVAS_W;
          }
        }
        ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Falling Snowflakes in Christmas Mode
      if (isXmas) {
        for (const sf of w.snowflakes) {
          if (gameState !== "PAUSED") {
            sf.y += sf.speed * dt * (gameState === "PLAYING" ? 1.25 : 0.65);
            sf.swayPhase += dt * 2.1;
            if (sf.y > CANVAS_H + 8) {
              sf.y = -8;
              sf.x = Math.random() * CANVAS_W;
            }
          }
          const drawX = sf.x + Math.sin(sf.swayPhase) * sf.swayAmp * 0.35;
          ctx.fillStyle = `rgba(240, 249, 255, ${sf.alpha})`;
          ctx.beginPath();
          ctx.arc(drawX, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (gameState === "PLAYING") {
        w.elapsed += dt;

        // Movement
        const moveSpeed = 385;
        if (keysRef.current.left) w.shipX -= moveSpeed * dt;
        if (keysRef.current.right) w.shipX += moveSpeed * dt;
        if (pointerXRef.current !== null) {
          const diff = pointerXRef.current - w.shipX;
          w.shipX += diff * Math.min(1, dt * 14);
        }
        w.shipX = Math.max(34, Math.min(CANVAS_W - 34, w.shipX));

        // Emit thruster trail particles
        if (Math.random() < 0.72) {
          const trailCol =
            shipTrail.laserStyle === "rainbow"
              ? `hsl(${(w.elapsed * 260) % 360}, 95%, 62%)`
              : shipTrail.laserStyle === "festive"
              ? ["#ef4444", "#22c55e", "#facc15"][Math.floor(Math.random() * 3)]
              : isXmas && shipTrail.id === "trail_solar"
              ? Math.random() < 0.5
                ? "#fde047"
                : "#bae6fd"
              : shipTrail.thrusterColors[Math.random() < 0.5 ? 0 : 1];
          w.particles.push({
            x: w.shipX + (Math.random() - 0.5) * 16,
            y: w.shipY + 26,
            vx: (Math.random() - 0.5) * 32,
            vy: 90 + Math.random() * 80,
            life: 0.28,
            maxLife: 0.28,
            color: trailCol,
            size: 3.5 + Math.random() * 2.5,
          });
        }

        // Timers
        if (w.invulnTimer > 0) w.invulnTimer = Math.max(0, w.invulnTimer - dt);
        if (w.doubleLaserTimer > 0)
          w.doubleLaserTimer = Math.max(0, w.doubleLaserTimer - dt);
        if (w.magnetTimer > 0) w.magnetTimer = Math.max(0, w.magnetTimer - dt);
        if (w.comboTimer > 0) {
          w.comboTimer -= dt;
          if (w.comboTimer <= 0) w.combo = 1;
        }

        // Auto-Fire Snowballs / Hangar Lasers
        w.fireCooldown -= dt;
        const fireInterval = w.doubleLaserTimer > 0 ? 0.16 : 0.24;
        if (w.fireCooldown <= 0) {
          w.fireCooldown = fireInterval;
          w.shotIndex += 1;
          if (isXmas) {
            playSnowballThrowSound();
          } else {
            playLaserSound();
          }

          let bulletColor = shipTrail.laserColor;
          let bulletShape: LaserBullet["shape"] = isXmas ? "snowball" : "beam";

          if (shipTrail.laserStyle === "rainbow") {
            bulletColor = `hsl(${(w.elapsed * 320) % 360}, 95%, 65%)`;
            bulletShape = "beam";
          } else if (shipTrail.laserStyle === "star") {
            bulletShape = "star";
          } else if (shipTrail.laserStyle === "frost") {
            bulletShape = "frost";
            bulletColor = "#bae6fd";
          } else if (shipTrail.laserStyle === "festive") {
            bulletShape = "star";
            bulletColor = ["#ef4444", "#22c55e", "#facc15"][w.shotIndex % 3];
          } else if (shipTrail.laserStyle === "candy") {
            bulletShape = "candy";
            bulletColor = "#ef4444";
          }

          const isSpread =
            w.doubleLaserTimer > 0 ||
            shipTrail.laserStyle === "twin" ||
            shipTrail.laserStyle === "hyper" ||
            shipTrail.laserStyle === "candy";

          if (isSpread) {
            w.lasers.push(
              {
                x: w.shipX - 13,
                y: w.shipY - 22,
                vx: -15,
                vy: -580,
                color: bulletColor,
                shape: bulletShape,
              },
              {
                x: w.shipX + 13,
                y: w.shipY - 22,
                vx: 15,
                vy: -580,
                color: bulletColor,
                shape: bulletShape,
              }
            );
            if (
              w.doubleLaserTimer > 0 &&
              (shipTrail.laserStyle === "hyper" ||
                shipTrail.laserStyle === "candy" ||
                shipEvolution.current.stage === 3)
            ) {
              w.lasers.push({
                x: w.shipX,
                y: w.shipY - 30,
                vx: 0,
                vy: -620,
                color: "#fde047",
                shape: isXmas ? "frost" : "star",
              });
            }
          } else {
            w.lasers.push({
              x: w.shipX,
              y: w.shipY - 28,
              vx: 0,
              vy: -580,
              color: bulletColor,
              shape: bulletShape,
            });
          }
        }

        // Christmas Boss Encounter Cycle
        if (isXmas) {
          if (!w.boss && w.bossWarningTimer <= 0) {
            w.bossTimer -= dt;
            if (w.bossTimer <= 0) {
              const template =
                CHRISTMAS_BOSS_ROSTER[w.bossIndex % CHRISTMAS_BOSS_ROSTER.length];
              w.bossWarningName = template.name;
              w.bossWarningTimer = 2.3;
              playBossAlertSound();
            }
          } else if (w.bossWarningTimer > 0) {
            w.bossWarningTimer -= dt;
            if (w.bossWarningTimer <= 0) {
              const cycle = Math.floor(w.bossIndex / CHRISTMAS_BOSS_ROSTER.length);
              const template =
                CHRISTMAS_BOSS_ROSTER[w.bossIndex % CHRISTMAS_BOSS_ROSTER.length];
              const maxHp = template.baseHp + cycle * 12;
              w.boss = {
                kind: template.kind,
                name: template.name,
                x: CANVAS_W / 2,
                y: -75,
                targetY: 112,
                r: template.radius,
                vx: template.speed * (Math.random() < 0.5 ? 1 : -1),
                hp: maxHp,
                maxHp,
                attackTimer: 1.5,
                telegraphTimer: 0,
                hitFlashTimer: 0,
                phase: 0,
              };
              w.bossWarningName = "";
            }
          }
        }

        // Update Active Boss
        if (w.boss) {
          const boss = w.boss;
          boss.phase += dt * 2;
          if (boss.hitFlashTimer > 0) {
            boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
          }

          if (boss.y < boss.targetY) {
            boss.y += 120 * dt;
          } else {
            boss.x += boss.vx * dt;
            if (boss.x < boss.r + 22) {
              boss.x = boss.r + 22;
              boss.vx = Math.abs(boss.vx);
            } else if (boss.x > CANVAS_W - boss.r - 22) {
              boss.x = CANVAS_W - boss.r - 22;
              boss.vx = -Math.abs(boss.vx);
            }

            // Telegraphed attacks
            if (boss.telegraphTimer > 0) {
              boss.telegraphTimer -= dt;
              if (boss.telegraphTimer <= 0) {
                if (boss.kind === "frosty_robo") {
                  // 3-way icy crystal fan
                  for (const ang of [-0.34, 0, 0.34]) {
                    w.enemyBullets.push({
                      x: boss.x,
                      y: boss.y + boss.r - 4,
                      vx: Math.sin(ang) * 215,
                      vy: Math.cos(ang) * 230,
                      r: 8,
                      color: "#38bdf8",
                      kind: "icicle",
                    });
                  }
                } else if (boss.kind === "mecha_grinch") {
                  // Twin aimed coal orbs
                  const dx = w.shipX - boss.x;
                  const dy = w.shipY - boss.y;
                  const d = Math.max(1, Math.hypot(dx, dy));
                  const spd = 250;
                  for (const offset of [-18, 18]) {
                    w.enemyBullets.push({
                      x: boss.x + offset,
                      y: boss.y + 24,
                      vx: (dx / d) * spd + offset * 1.4,
                      vy: (dy / d) * spd,
                      r: 9,
                      color: "#f97316",
                      kind: "coal",
                    });
                  }
                } else {
                  // Yeti King 5-orb frost sweep
                  for (const ang of [-0.52, -0.26, 0, 0.26, 0.52]) {
                    w.enemyBullets.push({
                      x: boss.x,
                      y: boss.y + boss.r - 6,
                      vx: Math.sin(ang) * 225,
                      vy: Math.cos(ang) * 225,
                      r: 8.5,
                      color: "#a855f7",
                      kind: "frost_orb",
                    });
                  }
                }
                boss.attackTimer =
                  boss.kind === "mecha_grinch" ? 1.55 : 1.9;
              }
            } else {
              boss.attackTimer -= dt;
              if (boss.attackTimer <= 0) {
                boss.telegraphTimer = 0.55;
              }
            }
          }
        }

        // Spawn Meteors / Snowballs / Ice Comets / Grinch Toy Drones
        const difficulty = 1 + Math.min(1.8, w.elapsed / 35);
        w.meteorSpawnTimer -= dt;
        const spawnScale = w.boss ? 2.4 : w.bossWarningTimer > 0 ? 3.2 : 1;
        if (w.meteorSpawnTimer <= 0) {
          w.meteorSpawnTimer = Math.max(0.32, (0.95 / difficulty) * spawnScale);
          const roll = Math.random();

          if (isXmas && roll > 0.72) {
            // Mischievous Grinch Toy Drone (zig-zagging 2-HP target)
            w.meteors.push({
              x: 44 + Math.random() * (CANVAS_W - 88),
              y: -28,
              r: 21,
              vy: (118 + Math.random() * 55) * difficulty,
              vx: 0,
              hp: 2,
              maxHp: 2,
              angle: 0,
              rotSpeed: 0,
              hue: "#22c55e",
              craterSeed: Math.random() * 10,
              enemyKind: "grinch_drone",
              zigPhase: Math.random() * Math.PI * 2,
            });
          } else {
            const isBig = roll > 0.78;
            const isMed = !isBig && roll > 0.42;
            const r = isBig ? 30 : isMed ? 22 : 16;
            const hp = isBig ? 3 : isMed ? 2 : 1;
            w.meteors.push({
              x: 34 + Math.random() * (CANVAS_W - 68),
              y: -r - 10,
              r,
              vy: (125 + Math.random() * 85) * difficulty,
              vx: (Math.random() - 0.5) * 48,
              hp,
              maxHp: hp,
              angle: Math.random() * Math.PI * 2,
              rotSpeed: (Math.random() - 0.5) * 3.2,
              hue: isXmas
                ? isBig
                  ? "#38bdf8"
                  : isMed
                  ? "#bae6fd"
                  : "#f1f5f9"
                : isBig
                ? "#ea580c"
                : isMed
                ? "#94a3b8"
                : "#a855f7",
              craterSeed: Math.random() * 10,
              enemyKind: isXmas
                ? isBig
                  ? "ice_comet"
                  : "snowball"
                : "meteor",
            });
          }
        }

        // Spawn Stars & Power-Ups
        w.pickupSpawnTimer -= dt;
        if (w.pickupSpawnTimer <= 0) {
          w.pickupSpawnTimer = 1.15 + Math.random() * 0.7;
          const pRoll = Math.random();
          let kind: PickupEntity["kind"] = "star";
          if (pRoll > 0.9) kind = "shield";
          else if (pRoll > 0.81) kind = "double_laser";
          else if (pRoll > 0.73) kind = "magnet";

          w.pickups.push({
            x: 36 + Math.random() * (CANVAS_W - 72),
            y: -20,
            vy: 155 + Math.random() * 45,
            kind,
            r: kind === "star" ? 15 : 18,
            pulse: 0,
          });
        }

        // Spawn Wrapped Christmas Presents / Golden Chests (plus guaranteed Boss Present!)
        if (w.chestsCaught < 2 && !w.boss) {
          w.chestSpawnTimer -= dt;
          if (w.chestSpawnTimer <= 0) {
            w.chestSpawnTimer = 14 + Math.random() * 6;
            w.pickups.push({
              x: 45 + Math.random() * (CANVAS_W - 90),
              y: -26,
              vy: 135,
              kind: "chest",
              r: 22,
              pulse: 0,
            });
          }
        }

        // Update Player Lasers & Boss Hit Detection
        for (let i = w.lasers.length - 1; i >= 0; i--) {
          const l = w.lasers[i];
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          if (l.y < -20 || l.x < -20 || l.x > CANVAS_W + 20) {
            w.lasers.splice(i, 1);
            continue;
          }

          if (w.boss && w.boss.y >= w.boss.targetY - 12) {
            const distBoss = Math.hypot(l.x - w.boss.x, l.y - w.boss.y);
            if (distBoss < w.boss.r + 10) {
              w.lasers.splice(i, 1);
              w.boss.hp -= 1;
              w.boss.hitFlashTimer = 0.08;
              w.score += 10;
              w.superCharge = Math.min(100, w.superCharge + 2.5);
              spawnParticles(l.x, l.y, "#e0f2fe", 6);

              if (w.boss.hp <= 0) {
                const bx = w.boss.x;
                const by = w.boss.y;
                w.boss = null;
                w.bossesDefeated += 1;
                w.bossIndex += 1;
                w.bossTimer = 22;
                w.enemyBullets = [];
                w.score += 250 * w.combo;
                w.combo = Math.min(5, w.combo + 1);
                w.comboTimer = 4.5;
                w.superCharge = Math.min(100, w.superCharge + 35);
                playBossDefeatedJingle();

                // Big festive explosion
                spawnParticles(bx, by, "#ef4444", 18);
                spawnParticles(bx, by, "#facc15", 18);
                spawnParticles(bx, by, "#e0f2fe", 18);

                // Guaranteed Christmas Present + 3 Bethlehem Stars drop!
                w.pickups.push({
                  x: bx,
                  y: by,
                  vy: 120,
                  kind: "chest",
                  r: 23,
                  pulse: 0,
                });
                for (const sx of [-38, 0, 38]) {
                  w.pickups.push({
                    x: Math.max(36, Math.min(CANVAS_W - 36, bx + sx)),
                    y: by + 18,
                    vy: 145,
                    kind: "star",
                    r: 15,
                    pulse: 0,
                  });
                }
              }
            }
          }
        }

        // Update Enemy Boss Projectiles
        for (let i = w.enemyBullets.length - 1; i >= 0; i--) {
          const eb = w.enemyBullets[i];
          eb.x += eb.vx * dt;
          eb.y += eb.vy * dt;
          if (
            eb.y > CANVAS_H + 25 ||
            eb.x < -25 ||
            eb.x > CANVAS_W + 25
          ) {
            w.enemyBullets.splice(i, 1);
            continue;
          }

          if (w.invulnTimer <= 0) {
            const distPlayer = Math.hypot(eb.x - w.shipX, eb.y - w.shipY);
            if (distPlayer < eb.r + 20) {
              w.enemyBullets.splice(i, 1);
              const ended = damagePlayer(w, eb.x, eb.y);
              if (ended) return;
            }
          }
        }

        // Update Meteors / Snowballs / Grinch Drones & Collisions
        for (let i = w.meteors.length - 1; i >= 0; i--) {
          const m = w.meteors[i];
          if (m.enemyKind === "grinch_drone") {
            m.zigPhase = (m.zigPhase || 0) + dt * 4.2;
            m.x += Math.sin(m.zigPhase) * 145 * dt;
            m.y += m.vy * dt;
          } else {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.angle += m.rotSpeed * dt;
          }

          if (m.x < m.r) {
            m.x = m.r;
            m.vx = Math.abs(m.vx);
          } else if (m.x > CANVAS_W - m.r) {
            m.x = CANVAS_W - m.r;
            m.vx = -Math.abs(m.vx);
          }

          if (m.y > CANVAS_H + m.r + 20) {
            w.meteors.splice(i, 1);
            continue;
          }

          let destroyed = false;
          for (let j = w.lasers.length - 1; j >= 0; j--) {
            const l = w.lasers[j];
            const dist = Math.hypot(l.x - m.x, l.y - m.y);
            if (dist < m.r + 9) {
              w.lasers.splice(j, 1);
              m.hp -= 1;
              spawnParticles(l.x, l.y, isXmas ? "#e0f2fe" : "#fde047", 5);
              if (m.hp <= 0) {
                destroyed = true;
                playMeteorPopSound();
                w.meteorsDestroyed += 1;
                w.score +=
                  (m.enemyKind === "grinch_drone" ? 35 : m.maxHp * 15) * w.combo;
                w.combo = Math.min(5, w.combo + 1);
                w.comboTimer = 3.2;
                w.superCharge = Math.min(100, w.superCharge + 8);
                spawnParticles(m.x, m.y, m.hue, 14);
                if (Math.random() < 0.4) {
                  w.pickups.push({
                    x: m.x,
                    y: m.y,
                    vy: 135,
                    kind: "star",
                    r: 14,
                    pulse: 0,
                  });
                }
                w.meteors.splice(i, 1);
                break;
              }
            }
          }
          if (destroyed) continue;

          const shipDist = Math.hypot(m.x - w.shipX, m.y - w.shipY);
          if (shipDist < m.r + 22 && w.invulnTimer <= 0) {
            w.meteors.splice(i, 1);
            const ended = damagePlayer(w, m.x, m.y);
            if (ended) return;
          }
        }

        // Update Pickups
        for (let i = w.pickups.length - 1; i >= 0; i--) {
          const p = w.pickups[i];
          p.pulse += dt * 6;
          p.y += p.vy * dt;

          if (w.magnetTimer > 0 && p.kind === "star") {
            const dx = w.shipX - p.x;
            const dy = w.shipY - p.y;
            const d = Math.hypot(dx, dy);
            if (d < 220 && d > 1) {
              p.x += (dx / d) * 320 * dt;
              p.y += (dy / d) * 320 * dt;
            }
          }

          if (p.y > CANVAS_H + 30) {
            w.pickups.splice(i, 1);
            continue;
          }

          const dShip = Math.hypot(p.x - w.shipX, p.y - w.shipY);
          if (dShip < p.r + 26) {
            w.pickups.splice(i, 1);
            if (p.kind === "star") {
              playStarCollectSound();
              w.starsCollected += 1;
              w.score += 25 * w.combo;
              w.superCharge = Math.min(100, w.superCharge + 10);
              spawnParticles(p.x, p.y, "#fde047", 8);
            } else if (p.kind === "shield") {
              playStarCollectSound();
              w.shieldActive = true;
              spawnParticles(p.x, p.y, "#38bdf8", 12);
            } else if (p.kind === "double_laser") {
              playStarCollectSound();
              w.doubleLaserTimer = 7.5;
              spawnParticles(p.x, p.y, isXmas ? "#ef4444" : "#f97316", 12);
            } else if (p.kind === "magnet") {
              playStarCollectSound();
              w.magnetTimer = 8;
              spawnParticles(p.x, p.y, isXmas ? "#facc15" : "#c084fc", 12);
            } else if (p.kind === "chest") {
              if (isXmas) playChristmasJingleChime();
              else playChestOpenSound();
              w.chestsCaught += 1;
              w.score += 100;
              spawnParticles(p.x, p.y, isXmas ? "#ef4444" : "#fbbf24", 18);
            }
          }
        }

        // Update Particles
        for (let i = w.particles.length - 1; i >= 0; i--) {
          const pt = w.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) w.particles.splice(i, 1);
        }

        hudTick += dt;
        if (hudTick >= 0.08) {
          hudTick = 0;
          setHud({
            score: w.score,
            lives: w.lives,
            combo: w.combo,
            chests: w.chestsCaught,
            bossesDefeated: w.bossesDefeated,
            superCharge: Math.round(w.superCharge),
            shieldActive: w.shieldActive,
            doubleLaserSec: Math.ceil(w.doubleLaserTimer),
            magnetSec: Math.ceil(w.magnetTimer),
            meteorsDestroyed: w.meteorsDestroyed,
            starsCollected: w.starsCollected,
            bossName: w.boss ? w.boss.name : "",
            bossHp: w.boss ? w.boss.hp : 0,
            bossMaxHp: w.boss ? w.boss.maxHp : 0,
            bossWarningName: w.bossWarningTimer > 0 ? w.bossWarningName : "",
          });
        }
      }

      // Draw Player Snowballs / Lasers
      for (const l of w.lasers) {
        if (l.shape === "snowball") {
          drawSnowballBullet(l.x, l.y);
        } else if (l.shape === "star") {
          drawStarShape(l.x, l.y, 7.5, 3.4, l.color);
        } else if (l.shape === "frost") {
          drawSnowflakeBolt(l.x, l.y, 7, l.color);
        } else if (l.shape === "candy") {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.roundRect(l.x - 3.5, l.y - 11, 7, 20, 3.5);
          ctx.fill();
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(l.x - 3.5, l.y - 9, 7, 5);
          ctx.fillRect(l.x - 3.5, l.y + 1, 7, 5);
        } else {
          ctx.fillStyle = l.color;
          ctx.beginPath();
          ctx.roundRect(l.x - 3, l.y - 10, 6, 18, 3);
          ctx.fill();
        }
      }

      // Draw Enemy Boss Projectiles
      for (const eb of w.enemyBullets) {
        ctx.save();
        ctx.translate(eb.x, eb.y);
        if (eb.kind === "icicle") {
          ctx.fillStyle = "#7dd3fc";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.lineTo(-6, -8);
          ctx.lineTo(6, -8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = eb.color;
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, eb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Pickups
      for (const p of w.pickups) {
        ctx.save();
        ctx.translate(p.x, p.y);
        const s = 1 + Math.sin(p.pulse) * 0.1;
        ctx.scale(s, s);
        if (p.kind === "star") {
          drawStarShape(0, 0, isXmas ? 15 : 14, isXmas ? 5.5 : 6.5, "#fde047");
          ctx.strokeStyle = isXmas ? "#fef9c3" : "#b45309";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (p.kind === "chest") {
          if (isXmas) {
            ctx.fillStyle = "#dc2626";
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-17, -14, 34, 28, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#facc15";
            ctx.fillRect(-3.5, -14, 7, 28);
            ctx.fillRect(-17, -3.5, 34, 7);
            ctx.beginPath();
            ctx.ellipse(-6, -16, 6, 3.5, -0.35, 0, Math.PI * 2);
            ctx.ellipse(6, -16, 6, 3.5, 0.35, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = "#f59e0b";
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-18, -14, 36, 28, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#78350f";
            ctx.fillRect(-18, -2, 36, 5);
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(-5, -5, 10, 10);
          }
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fillStyle =
            p.kind === "shield"
              ? "#0ea5e9"
              : p.kind === "double_laser"
              ? isXmas
                ? "#dc2626"
                : "#f97316"
              : isXmas
              ? "#ca8a04"
              : "#a855f7";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 14px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(
            p.kind === "shield"
              ? isXmas
                ? "❄️"
                : "🛡️"
              : p.kind === "double_laser"
              ? isXmas
                ? "🍬"
                : "⚡"
              : isXmas
              ? "🦌"
              : "🧲",
            0,
            1
          );
        }
        ctx.restore();
      }

      // Draw Meteors, Snowballs, Ice Comets & Grinch Toy Drones
      for (const m of w.meteors) {
        ctx.save();
        ctx.translate(m.x, m.y);
        if (m.enemyKind === "grinch_drone") {
          // Spinning rotor halo
          ctx.strokeStyle = "#a855f7";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, -18, 18, 4, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Green drone pod
          ctx.fillStyle = "#16a34a";
          ctx.strokeStyle = "#052e16";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Glowing yellow drone eyes
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(-6, -2, 3.8, 0, Math.PI * 2);
          ctx.arc(6, -2, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#dc2626";
          ctx.beginPath();
          ctx.arc(-6, -2, 1.5, 0, Math.PI * 2);
          ctx.arc(6, -2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(m.angle);
          ctx.beginPath();
          const sides = isXmas ? 10 : 8;
          for (let s = 0; s < sides; s++) {
            const ang = (Math.PI * 2 * s) / sides;
            const jitter = isXmas
              ? 0.9 + ((s * 3 + Math.floor(m.craterSeed)) % 2) * 0.08
              : 0.84 + ((s * 3 + Math.floor(m.craterSeed)) % 3) * 0.08;
            const px = Math.cos(ang) * m.r * jitter;
            const py = Math.sin(ang) * m.r * jitter;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = m.hue;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = isXmas ? "#0369a1" : "#1e293b";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(-m.r * 0.28, -m.r * 0.22, m.r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = isXmas
            ? "rgba(255, 255, 255, 0.72)"
            : "rgba(15, 23, 42, 0.28)";
          ctx.fill();
        }
        ctx.restore();

        if (m.maxHp > 1) {
          const bw = m.r * 1.5;
          ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
          ctx.fillRect(m.x - bw / 2, m.y - m.r - 12, bw, 5);
          ctx.fillStyle =
            m.enemyKind === "grinch_drone"
              ? "#4ade80"
              : isXmas
              ? "#7dd3fc"
              : "#fde047";
          ctx.fillRect(m.x - bw / 2, m.y - m.r - 12, (bw * m.hp) / m.maxHp, 5);
        }
      }

      // Draw Active Christmas Boss
      if (w.boss) {
        drawBoss(w.boss, nowSec);
      }

      // Draw Particles
      for (const pt of w.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw Evolving Santa Sleigh or Classic Spaceship
      drawShip(w);

      rafRef.current = window.requestAnimationFrame(renderFrame);
    };

    rafRef.current = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [gameState, arenaMode, shipEvolution.current.stage, shipTrail, finishRound]);

  const handlePointerMove = (clientX: number) => {
    if (gameState !== "PLAYING" || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * CANVAS_W;
    pointerXRef.current = Math.max(30, Math.min(CANVAS_W - 30, relX));
  };

  const handleOpenCaughtChest = async () => {
    if (!roundSummary || roundSummary.chestsRemainingToOpen <= 0) return;
    const res = await onOpenMinigameChest(roundSummary.arenaMode);
    setOpeningChestResult(res);
    setRoundSummary((prev) =>
      prev
        ? {
            ...prev,
            chestsRemainingToOpen: Math.max(0, prev.chestsRemainingToOpen - 1),
          }
        : null
    );
  };

  const xpCapPercent = Math.min(
    100,
    Math.round(
      (xpEconomy.todayMinigameXp / Math.max(1, xpEconomy.dailyMinigameXpCap)) * 100
    )
  );

  const bossHpPct =
    hud.bossMaxHp > 0
      ? Math.max(0, Math.min(100, Math.round((hud.bossHp / hud.bossMaxHp) * 100)))
      : 0;

  return (
    <div className="flex flex-col gap-6" id="spaceship-minigame-view">
      <MysteryChestModal
        chestTitle={
          roundSummary?.arenaMode === "christmas"
            ? "Presente de Natal Capturado!"
            : "Baú Espacial Capturado!"
        }
        result={openingChestResult}
        onClose={() => setOpeningChestResult(null)}
      />

      {/* Top Arcade Header & Daily XP Cap Status */}
      <section
        className={`${
          isHolidayArena
            ? "christmas-hero-bg christmas-snow-overlay"
            : "space-hero-bg space-stars-overlay"
        } rounded-3xl p-5 sm:p-6 text-white shadow-xl border-2 border-red-900/35 flex flex-col lg:flex-row lg:items-center justify-between gap-5`}
      >
        <div>
          <p className="text-xs sm:text-sm font-bold text-amber-300">
            {isHolidayArena
              ? `Trenó do Noel · ${shipEvolution.current.name}`
              : `Arena Espacial · Estágio ${shipEvolution.current.stage}/3`}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {isHolidayArena ? "Batalha de Neve do Noel" : "Corrida de Meteoros"}
          </h1>
          <p className="text-xs sm:text-sm text-sky-100 font-medium mt-1">
            {isHolidayArena
              ? "Atire bolas de neve, derrube Drones do Grinch e enfrente Chefões Natalinos para ganhar Presentes e XP!"
              : "Desvie dos meteoros, atire com seu laser, pegue baús dourados e ganhe XP pro Passe!"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-950/30 border border-white/20 rounded-2xl px-4 py-3 min-w-[190px]">
            <div className="flex items-center justify-between text-[11px] font-bold text-sky-200 mb-1">
              <span>XP do Jogo Hoje</span>
              <span className="font-mono text-amber-300 tabular-nums">
                {xpEconomy.todayMinigameXp}/{xpEconomy.dailyMinigameXpCap} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-950/60 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${xpCapPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-950/30 border border-white/20 rounded-2xl px-4 py-3 flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <p className="text-[11px] font-bold text-sky-200">Recorde</p>
              <p className="font-mono text-lg font-bold text-white leading-none tabular-nums">
                {profile.minigameHighScore || 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Arena Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* Arena Mode Toggle */}
          <div className="grid grid-cols-2 gap-2.5 max-w-[560px] mx-auto w-full">
            <button
              type="button"
              disabled={gameState === "PLAYING"}
              onClick={() => {
                playClickSound();
                setArenaMode("christmas");
              }}
              className={`btn-game min-h-[44px] px-3 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
                isHolidayArena
                  ? "bg-red-600 text-white shadow-[0_4px_0_0_#991b1b]"
                  : "btn-game-neutral"
              }`}
            >
              <Snowflake className="w-4 h-4 shrink-0" />
              Batalha de Neve (Chefões)
            </button>
            <button
              type="button"
              disabled={gameState === "PLAYING"}
              onClick={() => {
                playClickSound();
                setArenaMode("classic");
              }}
              className={`btn-game min-h-[44px] px-3 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 ${
                !isHolidayArena ? "btn-game-primary" : "btn-game-neutral"
              }`}
            >
              <Rocket className="w-4 h-4 shrink-0" />
              Espaço Clássico
            </button>
          </div>

          {/* Unobtrusive Top HUD Bar */}
          <div className="game-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 max-w-[560px] mx-auto w-full">
            <div className="flex items-center gap-1.5" aria-label="Vidas restantes">
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`w-6 h-6 transition-transform ${
                    idx < hud.lives
                      ? "text-danger fill-danger scale-100"
                      : "text-line scale-90"
                  }`}
                />
              ))}
              {hud.shieldActive && (
                <span className="ml-1 text-xs font-bold text-brand flex items-center gap-1">
                  <Shield className="w-4 h-4 fill-brand/20" />
                  Escudo
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5 text-sm font-mono font-bold tabular-nums">
              <span className="text-ink">Pontos: {hud.score}</span>
              {hud.combo > 1 && <span className="text-gold">x{hud.combo}</span>}
              {hud.bossesDefeated > 0 && (
                <span className="text-danger flex items-center gap-1">
                  <Crown className="w-4 h-4" />
                  {hud.bossesDefeated}
                </span>
              )}
              {hud.chests > 0 && (
                <span className="text-amber-500 flex items-center gap-1">
                  <Gift className="w-4 h-4" />
                  {hud.chests}
                </span>
              )}
            </div>

            {gameState === "PLAYING" ? (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setGameState("PAUSED");
                }}
                className="btn-game btn-game-neutral min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Pause className="w-4 h-4" />
                Pausar
              </button>
            ) : (
              <span className="text-xs font-bold text-ink-muted">
                {shipTrail.icon} {shipTrail.name}
              </span>
            )}
          </div>

          {/* Interactive Canvas Container */}
          <div className="relative rounded-3xl overflow-hidden border-4 border-red-900/40 bg-[#051923] shadow-2xl mx-auto w-full max-w-[560px]">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onMouseMove={(e) => handlePointerMove(e.clientX)}
              onTouchStart={(e) => {
                if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
              }}
              className="w-full h-auto block touch-none cursor-crosshair"
            />

            {/* BOSS WARNING BANNER (Only during 2.3s boss entrance alert) */}
            {gameState === "PLAYING" && hud.bossWarningName && (
              <div className="pointer-events-none absolute top-4 inset-x-4 bg-red-700/95 border-2 border-amber-300 rounded-2xl px-4 py-3 text-center text-white shadow-xl">
                <p className="text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  ALERTA DE CHEFÃO NATALINO!
                </p>
                <p className="font-display text-lg font-bold text-white mt-0.5">
                  {hud.bossWarningName} está chegando!
                </p>
              </div>
            )}

            {/* ACTIVE BOSS HP BAR (Top of canvas only while Boss is alive) */}
            {gameState === "PLAYING" && hud.bossName && hud.bossMaxHp > 0 && (
              <div className="pointer-events-none absolute top-3 inset-x-3 bg-slate-950/80 backdrop-blur-sm border-2 border-red-500/80 rounded-2xl px-3.5 py-2 text-white shadow-lg">
                <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1">
                  <span className="flex items-center gap-1.5 text-amber-300 truncate">
                    <Crown className="w-4 h-4 shrink-0 text-red-400" />
                    {hud.bossName}
                  </span>
                  <span className="font-mono text-white tabular-nums shrink-0">
                    {hud.bossHp}/{hud.bossMaxHp} HP
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-yellow-300 transition-all duration-100"
                    style={{ width: `${bossHpPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* TITLE MENU OVERLAY */}
            {gameState === "TITLE_MENU" && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white gap-5">
                <div
                  className={`w-20 h-20 rounded-3xl flex items-center justify-center ${
                    isHolidayArena
                      ? "bg-red-600 text-amber-300 shadow-[0_5px_0_0_#991b1b] border-2 border-amber-300/60"
                      : "bg-amber-400 text-slate-950 shadow-[0_5px_0_0_#b45309]"
                  }`}
                >
                  {isHolidayArena ? (
                    <Snowflake className="w-10 h-10" />
                  ) : (
                    <Rocket className="w-10 h-10" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-3xl font-bold text-white">
                    {isHolidayArena
                      ? `Batalha de Neve, ${profile.name}!`
                      : `Pronto para voar, ${profile.name}?`}
                  </h2>
                  <p className="text-sm text-sky-100 mt-1.5 max-w-sm font-medium leading-relaxed">
                    {isHolidayArena
                      ? "Arraste o dedo (ou setas ← →) no Trenó! Atire bolas de neve em Drones do Grinch e derrote Chefões Natalinos para ganhar Presentes!"
                      : "Arraste o dedo (ou use as setas ← →) para mover sua nave! Os lasers disparam sozinhos. Capture estrelas e baús dourados!"}
                  </p>
                </div>

                {xpEconomy.remainingMinigameXpToday === 0 && (
                  <p className="text-xs font-bold text-amber-300 bg-slate-900/80 border border-amber-400/40 px-4 py-2 rounded-2xl">
                    Limite de {xpEconomy.dailyMinigameXpCap} XP de hoje atingido — jogue livremente para derrotar Chefões e bater seu recorde!
                  </p>
                )}

                <button
                  type="button"
                  onClick={startNewGame}
                  className="btn-game btn-game-gold min-h-[54px] px-8 rounded-2xl text-lg font-display font-bold flex items-center gap-2"
                >
                  <Play className="w-6 h-6 fill-current" />
                  {isHolidayArena ? "Decolar Trenó!" : "Decolar Missão!"}
                </button>
              </div>
            )}

            {/* PAUSED OVERLAY */}
            {gameState === "PAUSED" && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white gap-4">
                <h2 className="font-display text-3xl font-bold">Jogo Pausado</h2>
                <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setGameState("PLAYING");
                    }}
                    className="btn-game btn-game-success flex-1 min-h-[48px] rounded-2xl font-display font-bold flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Continuar
                  </button>
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="btn-game btn-game-neutral flex-1 min-h-[48px] rounded-2xl font-display font-bold flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reiniciar
                  </button>
                </div>
              </div>
            )}

            {/* ROUND SUMMARY OVERLAY */}
            {gameState === "ROUND_SUMMARY" && roundSummary && (
              <div className="absolute inset-0 bg-slate-950/84 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white gap-4 overflow-y-auto">
                <div className="flex flex-col items-center gap-1">
                  {roundSummary.newRecord && (
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                      <Trophy className="w-4 h-4" />
                      NOVO RECORDE PESSOAL!
                    </span>
                  )}
                  <h2 className="font-display text-3xl font-bold">
                    {roundSummary.arenaMode === "christmas"
                      ? "Fim da Batalha de Neve!"
                      : "Fim de Missão!"}
                  </h2>
                </div>

                <div
                  className={`grid gap-2.5 w-full max-w-sm ${
                    roundSummary.arenaMode === "christmas"
                      ? "grid-cols-2 sm:grid-cols-4"
                      : "grid-cols-3"
                  }`}
                >
                  <div className="bg-white/10 border border-white/15 rounded-2xl p-3">
                    <p className="text-[11px] font-bold text-sky-200">Pontos</p>
                    <p className="font-mono text-xl font-bold text-white tabular-nums">
                      {roundSummary.score}
                    </p>
                  </div>
                  {roundSummary.arenaMode === "christmas" && (
                    <div className="bg-white/10 border border-amber-400/35 rounded-2xl p-3">
                      <p className="text-[11px] font-bold text-amber-300">Chefões</p>
                      <p className="font-mono text-xl font-bold text-amber-300 tabular-nums">
                        {roundSummary.bossesDefeated}
                      </p>
                    </div>
                  )}
                  <div className="bg-white/10 border border-white/15 rounded-2xl p-3">
                    <p className="text-[11px] font-bold text-sky-200">
                      {roundSummary.arenaMode === "christmas" ? "Alvos" : "Meteoros"}
                    </p>
                    <p className="font-mono text-xl font-bold text-orange-300 tabular-nums">
                      {roundSummary.meteorsDestroyed}
                    </p>
                  </div>
                  <div className="bg-white/10 border border-white/15 rounded-2xl p-3">
                    <p className="text-[11px] font-bold text-sky-200">XP Ganho</p>
                    <p className="font-mono text-xl font-bold text-emerald-300 tabular-nums">
                      +{roundSummary.awardedXp}
                    </p>
                  </div>
                </div>

                {roundSummary.awardedXp === 0 && (
                  <p className="text-xs font-bold text-sky-200 max-w-xs">
                    Você já completou todo o XP diário do jogo hoje! Faça missões reais ou volte amanhã para mais XP.
                  </p>
                )}

                {roundSummary.chestsRemainingToOpen > 0 && (
                  <button
                    type="button"
                    onClick={handleOpenCaughtChest}
                    className="btn-game btn-game-gold w-full max-w-xs min-h-[50px] rounded-2xl font-display text-base font-bold flex items-center justify-center gap-2"
                  >
                    <Gift className="w-5 h-5" />
                    {roundSummary.arenaMode === "christmas"
                      ? `Abrir Presente (${roundSummary.chestsRemainingToOpen})!`
                      : `Abrir Baú Espacial (${roundSummary.chestsRemainingToOpen})!`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={startNewGame}
                  className="btn-game btn-game-primary w-full max-w-xs min-h-[50px] rounded-2xl font-display text-base font-bold flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  Jogar Novamente
                </button>
              </div>
            )}
          </div>

          {/* Super Burst Tactile Bar */}
          <div className="game-card rounded-2xl p-3.5 flex items-center justify-between gap-4 max-w-[560px] mx-auto w-full">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-ink flex items-center gap-1">
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                  {isHolidayArena
                    ? "Super Nevasca (Espaço)"
                    : "Super Rajada (Espaço)"}
                </span>
                <span className="font-mono text-brand tabular-nums">
                  {hud.superCharge}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-surface-subtle border border-line overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    hud.superCharge >= 100
                      ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400"
                      : "bg-brand"
                  }`}
                  style={{ width: `${hud.superCharge}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={gameState !== "PLAYING" || hud.superCharge < 100}
              onClick={triggerSuperBurst}
              className={`btn-game min-h-[46px] px-4 rounded-2xl font-display text-sm font-bold whitespace-nowrap flex items-center gap-1.5 ${
                gameState === "PLAYING" && hud.superCharge >= 100
                  ? "btn-game-gold"
                  : "bg-surface-subtle text-ink-muted border-2 border-line cursor-not-allowed"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Disparar!
            </button>
          </div>
        </div>

        {/* Right Side Info: Equipped Evolving Sleigh Loadout + Boss & Power-Ups Guide */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="game-card rounded-3xl p-5 flex flex-col gap-4">
            <div>
              <p className="text-xs font-bold text-brand">
                Trenó em Evolução · Estágio {shipEvolution.current.stage}/3
              </p>
              <h2 className="font-display text-xl font-bold text-ink">
                {shipEvolution.current.name}
              </h2>
              <p className="text-xs font-bold text-ink-muted mt-0.5">
                Rastro ativo: {shipTrail.icon} {shipTrail.name}
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-line aspect-[4/3] bg-slate-950">
              <img
                src={shipEvolution.current.image}
                alt={shipEvolution.current.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <button
              type="button"
              onClick={onGoToHangar}
              className="btn-game btn-game-neutral w-full min-h-[46px] rounded-2xl font-display text-sm font-bold"
            >
              Trocar Visual / Rastro no Hangar
            </button>
          </div>

          <div className="game-card rounded-3xl p-5 flex flex-col gap-3">
            <h3 className="font-display text-lg font-bold text-ink">
              {isHolidayArena
                ? "Chefões e Itens de Natal"
                : "Itens Especiais no Espaço"}
            </h3>
            <div className="flex flex-col gap-2.5 text-xs font-medium text-ink-muted">
              {isHolidayArena && (
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-danger-soft text-base flex items-center justify-center shrink-0">
                    ⛄
                  </span>
                  <span>
                    <strong className="text-ink">Chefões Natalinos:</strong>{" "}
                    derrote Mega Frosty Robô, Mecha-Grinch e Rei Yeti para ganhar Presente garantido!
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-gold-soft text-base flex items-center justify-center shrink-0">
                  ⭐
                </span>
                <span>
                  <strong className="text-ink">
                    {isHolidayArena ? "Estrelas de Belém:" : "Estrelas:"}
                  </strong>{" "}
                  aumentam pontos, combo e carregam a Super Nevasca (dá dano pesado no Chefão!).
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-base flex items-center justify-center shrink-0">
                  🎁
                </span>
                <span>
                  <strong className="text-ink">
                    {isHolidayArena ? "Presente de Natal:" : "Baú Dourado:"}
                  </strong>{" "}
                  abra ao fim do voo para ganhar XP bônus ou itens natalinos!
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-brand-soft text-base flex items-center justify-center shrink-0">
                  {isHolidayArena ? "🍬" : "🛡️"}
                </span>
                <span>
                  <strong className="text-ink">
                    {isHolidayArena
                      ? "Cristal / Bengala / Rena:"
                      : "Escudo / Laser Duplo / Ímã:"}
                  </strong>{" "}
                  poderes temporários durante a batalha!
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
