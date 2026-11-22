import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles, Zap, Star, X } from "lucide-react";
import { MysteryChestResult } from "../lib/spaceCatalog";
import { playChestOpenSound, playClickSound } from "../lib/sounds";

interface MysteryChestModalProps {
  chestTitle: string;
  result: MysteryChestResult | null;
  onClose: () => void;
}

export default function MysteryChestModal({
  chestTitle,
  result,
  onClose,
}: MysteryChestModalProps) {
  const [opened, setOpened] = useState(false);

  if (!result) return null;

  const handleOpenChest = () => {
    if (opened) return;
    playChestOpenSound();
    setOpened(true);
  };

  const handleClose = () => {
    playClickSound();
    setOpened(false);
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={opened ? handleClose : undefined}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md game-card rounded-3xl overflow-hidden shadow-2xl text-center"
        >
          <div className="space-hero-bg space-stars-overlay px-6 pt-6 pb-8 text-white relative">
            {opened && (
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-4 right-4 min-w-[38px] min-h-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
                aria-label="Fechar baú"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <p className="text-xs font-bold text-amber-300">
              {opened ? "Tesouro Revelado!" : "Recompensa Misteriosa"}
            </p>
            <h3 className="font-display text-2xl font-bold text-white mt-1">
              {chestTitle}
            </h3>

            <div className="mt-6 flex items-center justify-center">
              {!opened ? (
                <motion.button
                  type="button"
                  onClick={handleOpenChest}
                  animate={{ rotate: [-3, 3, -3], scale: [1, 1.04, 1] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
                  className="w-32 h-32 rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 border-4 border-white shadow-[0_8px_0_0_#b45309] flex items-center justify-center text-6xl cursor-pointer active:translate-y-1"
                  aria-label="Tocar para abrir o baú misterioso"
                >
                  🎁
                </motion.button>
              ) : (
                <motion.div
                  initial={{ scale: 0.5, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  className="w-28 h-28 rounded-3xl bg-gradient-to-br from-amber-300 to-yellow-500 border-4 border-white shadow-xl flex items-center justify-center text-6xl"
                >
                  {result.unlockedItem ? result.unlockedItem.icon : "⚡"}
                </motion.div>
              )}
            </div>
          </div>

          <div className="p-6 flex flex-col items-center gap-4">
            {!opened ? (
              <>
                <p className="text-sm text-ink-muted font-bold">
                  Toque no baú brilhante para abrir e descobrir o que tem dentro!
                </p>
                <button
                  type="button"
                  onClick={handleOpenChest}
                  className="btn-game btn-game-gold w-full min-h-[50px] rounded-2xl text-base font-display font-bold flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Abrir Baú Agora!
                </button>
              </>
            ) : (
              <>
                <div className="w-full flex flex-col gap-3">
                  <div className="p-4 rounded-2xl bg-brand-soft border-2 border-brand/25 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-left">
                      <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 fill-current" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-ink-muted">Experiência do Passe</p>
                        <p className="font-display text-lg font-bold text-ink tabular-nums">
                          +{result.xpBonus} XP Bônus!
                        </p>
                      </div>
                    </div>
                    <Star className="w-6 h-6 text-amber-500 fill-amber-400 shrink-0" />
                  </div>

                  {result.unlockedItem && (
                    <div className="p-4 rounded-2xl bg-gold-soft border-2 border-amber-400 flex items-center gap-3 text-left">
                      <span className="w-11 h-11 rounded-xl bg-amber-400 text-2xl flex items-center justify-center shrink-0 shadow-[0_3px_0_0_#b45309]">
                        {result.unlockedItem.icon}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-gold">Item Raro Desbloqueado!</p>
                        <p className="font-display text-base font-bold text-ink">
                          {result.unlockedItem.label}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="btn-game btn-game-primary w-full min-h-[50px] rounded-2xl text-base font-display font-bold mt-1"
                >
                  Incrível! Continuar
                </button>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
