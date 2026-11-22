import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Info, X, Sparkles } from "lucide-react";
import { getSpaceAvatarById } from "../lib/spaceCatalog";

export type ToastType = "success" | "error" | "info" | "celebration";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export interface ConfirmDialogConfig {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed top-4 right-4 z-[70] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const icon =
            toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
            ) : toast.type === "error" ? (
              <AlertTriangle className="w-5 h-5 text-danger shrink-0" />
            ) : toast.type === "celebration" ? (
              <Sparkles className="w-5 h-5 text-gold shrink-0" />
            ) : (
              <Info className="w-5 h-5 text-brand shrink-0" />
            );

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto bg-surface border border-line rounded-2xl p-4 shadow-lg flex items-start gap-3"
            >
              <div className="mt-0.5">{icon}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
                aria-label="Fechar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function ConfirmDialog({
  config,
  onClose,
}: {
  config: ConfirmDialogConfig | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {config && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  config.tone === "danger"
                    ? "bg-danger-soft text-danger"
                    : "bg-brand-soft text-brand"
                }`}
              >
                {config.tone === "danger" ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Info className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">{config.title}</h3>
                <p className="text-sm text-ink-muted mt-1 leading-relaxed">
                  {config.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-xl bg-surface-subtle hover:opacity-90 text-ink text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {config.cancelLabel || "Cancelar"}
              </button>
              <button
                type="button"
                onClick={() => {
                  config.onConfirm();
                  onClose();
                }}
                className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  config.tone === "danger"
                    ? "bg-danger text-white hover:opacity-90"
                    : "bg-brand text-brand-ink hover:bg-brand-hover"
                }`}
              >
                {config.confirmLabel || "Confirmar"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ExplorerAvatar({
  activeAvatarId,
  fallbackEmoji = "🧑‍🚀",
  name = "Bernardo",
  size = "md",
  className = "",
}: {
  activeAvatarId?: string;
  fallbackEmoji?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarItem = getSpaceAvatarById(activeAvatarId || "avatar_cadet");

  const sizeClass =
    size === "sm"
      ? "w-10 h-10 text-lg rounded-xl"
      : size === "md"
      ? "w-14 h-14 text-2xl rounded-2xl"
      : size === "lg"
      ? "w-16 h-16 text-3xl rounded-2xl"
      : "w-24 h-24 text-4xl rounded-3xl";

  if (avatarItem && !imgFailed) {
    return (
      <div
        className={`${sizeClass} overflow-hidden border border-line bg-brand-soft shrink-0 ${className}`}
      >
        <img
          src={avatarItem.image}
          alt={`Avatar espacial de ${name}: ${avatarItem.name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} bg-brand-soft border border-line flex items-center justify-center shrink-0 select-none ${className}`}
      aria-label={`Avatar de ${name}`}
    >
      <span>{fallbackEmoji}</span>
    </div>
  );
}
