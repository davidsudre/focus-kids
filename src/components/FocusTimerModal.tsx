import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mission } from "../types";
import { Play, Pause, RotateCcw, CheckCircle2, X, Timer } from "lucide-react";
import { playClickSound, playMissionSuccessSound } from "../lib/sounds";
import { ASTROBOT_MASCOT_IMAGE } from "../lib/spaceCatalog";

interface FocusTimerModalProps {
  mission: Mission | null;
  onClose: () => void;
  onCompleteWithFocus: (missionId: string, focusSecondsSpent: number) => void;
}

const PRESET_MINUTES = [5, 10, 15, 20, 30];

function getStorageKey(missionId: string) {
  return `focus_kids_timer_${missionId}`;
}

export default function FocusTimerModal({
  mission,
  onClose,
  onCompleteWithFocus,
}: FocusTimerModalProps) {
  const defaultMinutes =
    mission?.focusMinutes && mission.focusMinutes > 0 ? mission.focusMinutes : 15;

  const [selectedMinutes, setSelectedMinutes] = useState<number>(defaultMinutes);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(defaultMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasFinishedCountdown, setHasFinishedCountdown] = useState<boolean>(false);
  const [botImgError, setBotImgError] = useState(false);

  useEffect(() => {
    if (!mission) return;
    const baseMinutes =
      mission.focusMinutes && mission.focusMinutes > 0 ? mission.focusMinutes : 15;
    try {
      const savedRaw = localStorage.getItem(getStorageKey(mission.id));
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (
          parsed &&
          typeof parsed.selectedMinutes === "number" &&
          typeof parsed.secondsRemaining === "number" &&
          typeof parsed.elapsedSeconds === "number"
        ) {
          setSelectedMinutes(parsed.selectedMinutes);
          setSecondsRemaining(parsed.secondsRemaining);
          setElapsedSeconds(parsed.elapsedSeconds);
          setHasFinishedCountdown(
            parsed.secondsRemaining === 0 && parsed.elapsedSeconds > 0
          );
          setIsRunning(false);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSelectedMinutes(baseMinutes);
    setSecondsRemaining(baseMinutes * 60);
    setElapsedSeconds(0);
    setHasFinishedCountdown(false);
    setIsRunning(false);
  }, [mission?.id]);

  useEffect(() => {
    if (!mission) return;
    try {
      localStorage.setItem(
        getStorageKey(mission.id),
        JSON.stringify({
          selectedMinutes,
          secondsRemaining,
          elapsedSeconds,
        })
      );
    } catch {
      // ignore
    }
  }, [mission?.id, selectedMinutes, secondsRemaining, elapsedSeconds]);

  useEffect(() => {
    if (!isRunning || !mission) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setHasFinishedCountdown(true);
          playMissionSuccessSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, mission]);

  if (!mission) return null;

  const totalSeconds = selectedMinutes * 60;
  const progressRatio =
    totalSeconds > 0 ? (totalSeconds - secondsRemaining) / totalSeconds : 0;
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(1, Math.max(0, progressRatio)));

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const handleSelectPreset = (minutes: number) => {
    playClickSound();
    setIsRunning(false);
    setSelectedMinutes(minutes);
    setSecondsRemaining(minutes * 60);
    setHasFinishedCountdown(false);
  };

  const handleReset = () => {
    playClickSound();
    setIsRunning(false);
    setSecondsRemaining(selectedMinutes * 60);
    setElapsedSeconds(0);
    setHasFinishedCountdown(false);
  };

  const handleFinish = () => {
    setIsRunning(false);
    try {
      localStorage.removeItem(getStorageKey(mission.id));
    } catch {
      // ignore
    }
    const recordedSeconds = Math.max(elapsedSeconds, 1);
    onCompleteWithFocus(mission.id, recordedSeconds);
    onClose();
  };

  const botSpeech = hasFinishedCountdown
    ? "Bip-bop! Tempo completo! Missão cumprida com super foco!"
    : isRunning
    ? "Motores de foco ligados! Você está mandando muito bem!"
    : "Escolha o tempo e aperte Iniciar para ativar o Modo Turbo Foco!";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 14 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md game-card rounded-3xl overflow-hidden shadow-2xl flex flex-col"
        >
          {/* Vibrant Space Header with Astro-Bot */}
          <div className="space-hero-bg space-stars-overlay px-6 py-5 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {!botImgError ? (
                <img
                  src={ASTROBOT_MASCOT_IMAGE}
                  alt="Astro-Robô parceiro de foco"
                  referrerPolicy="no-referrer"
                  onError={() => setBotImgError(true)}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-300 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-blue-500 border-2 border-amber-300 flex items-center justify-center text-2xl shrink-0">
                  🤖
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5" />
                  Cronômetro Turbo Foco
                </p>
                <h3 className="font-display text-lg font-bold text-white truncate">
                  {mission.icon} {mission.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
              aria-label="Fechar cronômetro"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 flex flex-col items-center gap-5">
            {/* Mascot Speech Bubble */}
            <div className="w-full bg-brand-soft/70 border-2 border-brand/20 rounded-2xl px-4 py-2.5 text-center">
              <p className="text-xs font-bold text-ink">{botSpeech}</p>
            </div>

            {/* Circular Progress Gauge */}
            <div className="relative flex items-center justify-center my-1">
              <svg className="w-52 h-52 -rotate-90" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="var(--theme-surface-subtle)"
                  strokeWidth="14"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={hasFinishedCountdown ? "#10b981" : "var(--theme-brand)"}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: "stroke-dashoffset 250ms linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold text-ink tabular-nums tracking-tight">
                  {formattedTime}
                </span>
                <span className="text-xs font-bold text-ink-muted mt-1 tabular-nums">
                  {hasFinishedCountdown
                    ? "Meta concluída!"
                    : elapsedSeconds > 0
                    ? `Focado: ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`
                    : `+${mission.points} estrelas ao concluir`}
                </span>
              </div>
            </div>

            {/* Preset Minutes Selector */}
            <div className="w-full flex items-center justify-center gap-2 flex-wrap">
              {PRESET_MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleSelectPreset(m)}
                  className={`btn-game min-h-[40px] px-3.5 rounded-xl text-xs font-bold tabular-nums whitespace-nowrap disabled:opacity-50 ${
                    selectedMinutes === m ? "btn-game-primary" : "btn-game-neutral"
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>

            {/* Tactile 3D Controls */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  if (secondsRemaining === 0) {
                    setSecondsRemaining(selectedMinutes * 60);
                    setHasFinishedCountdown(false);
                  }
                  setIsRunning((prev) => !prev);
                }}
                className={`btn-game min-h-[50px] px-4 rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2 whitespace-nowrap ${
                  isRunning ? "btn-game-gold" : "btn-game-primary"
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-5 h-5" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" />
                    {elapsedSeconds > 0 ? "Continuar" : "Iniciar Foco"}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="btn-game btn-game-success min-h-[50px] px-4 rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <CheckCircle2 className="w-5 h-5" />
                Concluir Missão!
              </button>
            </div>

            {elapsedSeconds > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-bold text-ink-muted hover:text-ink flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Zerar cronômetro
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
