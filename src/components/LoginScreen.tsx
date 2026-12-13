import React, { useState } from "react";
import { UserSession, ManagedUser } from "../types";
import {
  Key,
  User,
  ShieldAlert,
  HelpCircle,
  Mail,
  ArrowLeft,
  Send,
  CheckCircle2,
  X,
  Clock,
  Award,
  Sparkles,
  Snowflake,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db } from "../firebase";
import { playClickSound, playChristmasJingleChime } from "../lib/sounds";
import { doc, setDoc } from "firebase/firestore";
import { CHRISTMAS_HERO_IMAGE, MASCOT_IMAGE } from "../lib/spaceCatalog";

interface LoginScreenProps {
  users: ManagedUser[];
  onLogin: (session: UserSession) => void;
}

type AuthMode = "login" | "signup" | "forgot";

export default function LoginScreen({ users, onLogin }: LoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mascotImgFailed, setMascotImgFailed] = useState(false);

  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState<"pai" | "mae">("pai");
  const [regAvatar, setRegAvatar] = useState("👨‍💼");

  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const input = usernameOrEmail.trim().toLowerCase();
    const inputPrefix = input.includes("@") ? input.split("@")[0] : input;

    const foundUser = users.find(
      (u) =>
        u.username.toLowerCase() === input ||
        (u.email && u.email.toLowerCase() === input) ||
        u.username.toLowerCase() === inputPrefix ||
        (u.email && u.email.toLowerCase().split("@")[0] === input)
    );

    if (foundUser) {
      if (foundUser.password === password.trim()) {
        playChristmasJingleChime();
        onLogin({
          role: foundUser.role,
          name: foundUser.name,
          avatar: foundUser.avatar,
          username: foundUser.username,
        });
        setLoading(false);
        return;
      } else {
        setErrorMsg("Senha incorreta. Confira e tente novamente.");
        setLoading(false);
        return;
      }
    }

    if (input === "bernardo" && password.trim() === "1234") {
      playChristmasJingleChime();
      onLogin({
        role: "kid",
        name: "Bernardo",
        avatar: "🧑‍🚀",
        username: "bernardo",
      });
      setLoading(false);
      return;
    }

    setErrorMsg("Usuário não encontrado. Verifique seu login ou e-mail.");
    setLoading(false);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const emailClean = regEmail.trim().toLowerCase();
    const nameClean = regName.trim();
    const passClean = regPassword.trim();

    if (!nameClean || !emailClean || !passClean) {
      setErrorMsg("Preencha todos os campos para continuar.");
      return;
    }
    if (passClean.length < 4) {
      setErrorMsg("A senha deve ter pelo menos 4 caracteres.");
      return;
    }

    const exists = users.some(
      (u) =>
        u.username.toLowerCase() === emailClean ||
        (u.email && u.email.toLowerCase() === emailClean)
    );
    if (exists) {
      setErrorMsg("Este e-mail já está cadastrado. Faça login na sua conta.");
      return;
    }

    setLoading(true);
    const id = `u_${Date.now()}`;
    const newUser: ManagedUser = {
      id,
      username: emailClean,
      email: emailClean,
      password: passClean,
      name: nameClean,
      role: regRole,
      avatar: regAvatar,
      linkedUserIds: ["u_bernardo"],
    };

    try {
      await setDoc(doc(db, "users", id), newUser);
      playChristmasJingleChime();
      onLogin({
        role: newUser.role,
        name: newUser.name,
        avatar: newUser.avatar,
        username: newUser.username,
      });
    } catch {
      setErrorMsg("Não foi possível criar sua conta agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const emailClean = recoveryEmail.trim().toLowerCase();
    if (!emailClean) {
      setErrorMsg("Informe o e-mail ou usuário cadastrado.");
      return;
    }
    playClickSound();
    setRecoverySent(true);
  };

  return (
    <div className="min-h-screen w-full bg-canvas flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Visual Showcase: Vibrant Christmas Sleigh & North Pole Hero */}
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border-2 border-red-900/40 christmas-hero-bg flex flex-col justify-between min-h-[300px] lg:min-h-[600px] shadow-xl">
          {!heroImgFailed ? (
            <img
              src={CHRISTMAS_HERO_IMAGE}
              alt="Trenó espacial brilhante do Papai Noel voando sobre a vila nevada do Polo Norte sob a aurora boreal"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 christmas-hero-bg christmas-snow-overlay" />
          )}

          {/* Measured bottom scrim for WCAG AA text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#091620]/95 via-[#091620]/40 to-[#7f1d1d]/25" />

          {/* Top Brand Lockup */}
          <div className="relative z-10 p-6 sm:p-7 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-600 text-amber-300 flex items-center justify-center shadow-[0_3px_0_0_#991b1b] border border-amber-300/60 shrink-0">
                <Snowflake className="w-6 h-6" />
              </div>
              <div className="leading-none">
                <span className="font-display font-bold text-2xl tracking-tight text-white drop-shadow-sm whitespace-nowrap block">
                  Focus Kids
                </span>
                <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap">
                  Especial de Natal
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setShowHowItWorks(true);
              }}
              className="btn-game min-h-[42px] px-4 rounded-2xl bg-white/18 hover:bg-white/28 backdrop-blur-md text-white text-sm font-bold flex items-center gap-1.5 border border-white/25 whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4" />
              Como funciona
            </button>
          </div>

          {/* Bottom Narrative + Capitão Noel Cheer */}
          <div className="relative z-10 p-6 sm:p-8 flex flex-col gap-4 mt-auto">
            <div className="flex items-center gap-3.5">
              {!mascotImgFailed ? (
                <img
                  src={MASCOT_IMAGE}
                  alt="Capitão Noel Espacial"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotImgFailed(true)}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-300 shadow-lg shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-red-600 border-2 border-amber-300 flex items-center justify-center text-2xl shrink-0">
                  🎅
                </div>
              )}
              <div className="text-white">
                <p className="text-xs font-bold text-amber-300">
                  Polo Norte · Aventura de Natal
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-white">
                  Complete missões e evolua o Trenó do Noel!
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-sky-100 leading-relaxed max-w-xl font-medium">
              Ganhe moedas reais e XP em cada tarefa, enfrente chefões na Batalha de Neve e desbloqueie personagens natalinos no Passe Especial!
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-amber-200 pt-1">
              <span>Trenó que evolui</span>
              <span aria-hidden="true">·</span>
              <span>Batalha de Neve com Chefões</span>
              <span aria-hidden="true">·</span>
              <span>Passe de Natal grátis por XP</span>
            </div>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-5 game-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="mb-6">
              <p className="text-xs font-bold text-brand">
                {mode === "login"
                  ? "Estação Polo Norte"
                  : mode === "signup"
                  ? "Nova Conta de Responsável"
                  : "Recuperação de Acesso"}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1">
                {mode === "login"
                  ? "Pronto para decolar o Trenó?"
                  : mode === "signup"
                  ? "Criar conta da família"
                  : "Recuperar minha senha"}
              </h2>
              <p className="text-sm text-ink-muted mt-1.5 font-medium">
                {mode === "login"
                  ? "Entre com seu usuário para cumprir missões de Natal ou acessar o painel dos pais."
                  : mode === "signup"
                  ? "Cadastre um responsável para acompanhar e aprovar as missões."
                  : "Informe o e-mail ou nome de usuário para receber ajuda."}
              </p>
            </div>

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-ink-muted">
                    Usuário ou E-mail
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={usernameOrEmail}
                      onChange={(e) => setUsernameOrEmail(e.target.value)}
                      placeholder="Ex: bernardo ou david"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-ink-muted">Senha</label>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setMode("forgot");
                        setErrorMsg(null);
                        setRecoverySent(false);
                      }}
                      className="text-xs font-bold text-brand hover:underline"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <div className="relative">
                    <Key className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite sua senha"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-2xl bg-danger-soft text-danger text-xs font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-game btn-game-primary w-full min-h-[52px] rounded-2xl text-base font-display font-bold mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Snowflake className="w-5 h-5" />
                  {loading ? "Aquecendo o Trenó..." : "Entrar no Polo Norte"}
                </button>
              </form>
            )}

            {mode === "signup" && (
              <form onSubmit={handleSignupSubmit} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-ink-muted">Nome completo</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ex: Mãe (Camila)"
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-ink-muted">E-mail</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="voce@email.com"
                      className="w-full min-h-[46px] pl-10 pr-3.5 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-ink-muted">Senha</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRegRole("pai");
                      setRegAvatar("👨‍💼");
                    }}
                    className={`btn-game min-h-[46px] rounded-2xl text-sm font-bold ${
                      regRole === "pai"
                        ? "btn-game-primary"
                        : "btn-game-neutral"
                    }`}
                  >
                    👨‍💼 Sou Pai
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRegRole("mae");
                      setRegAvatar("👩‍💼");
                    }}
                    className={`btn-game min-h-[46px] rounded-2xl text-sm font-bold ${
                      regRole === "mae"
                        ? "btn-game-primary"
                        : "btn-game-neutral"
                    }`}
                  >
                    👩‍💼 Sou Mãe
                  </button>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-2xl bg-danger-soft text-danger text-xs font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-game btn-game-success w-full min-h-[50px] rounded-2xl text-base font-display font-bold mt-1 disabled:opacity-60"
                >
                  {loading ? "Criando conta..." : "Criar Conta e Entrar"}
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <div className="flex flex-col gap-4">
                {recoverySent ? (
                  <div className="p-5 rounded-2xl bg-success-soft text-success flex flex-col gap-2">
                    <div className="flex items-center gap-2 font-display font-bold text-base">
                      <CheckCircle2 className="w-5 h-5" />
                      Solicitação registrada
                    </div>
                    <p className="text-xs leading-relaxed text-ink font-medium">
                      Peça ao administrador principal da família para revisar ou redefinir sua senha no Painel dos Pais na aba Ajustes.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-ink-muted">
                        E-mail ou usuário cadastrado
                      </label>
                      <input
                        type="text"
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        placeholder="Digite seu login"
                        className="w-full min-h-[48px] px-3.5 rounded-2xl bg-surface-subtle border-2 border-line text-sm font-semibold text-ink focus:border-brand focus:bg-surface outline-none"
                        required
                      />
                    </div>

                    {errorMsg && (
                      <div className="p-3.5 rounded-2xl bg-danger-soft text-danger text-xs font-bold">
                        {errorMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn-game btn-game-primary w-full min-h-[48px] rounded-2xl text-sm font-display font-bold flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Solicitar Ajuda
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Bottom Mode Switcher */}
          <div className="pt-6 mt-6 border-t-2 border-line/70 flex items-center justify-between text-xs font-semibold">
            {mode === "login" ? (
              <>
                <span className="text-ink-muted">Novo responsável?</span>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setMode("signup");
                    setErrorMsg(null);
                  }}
                  className="font-bold text-brand hover:underline"
                >
                  Criar conta gratuita
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setMode("login");
                  setErrorMsg(null);
                }}
                className="font-bold text-brand hover:underline flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para o login
              </button>
            )}
          </div>
        </div>
      </div>

      {/* How It Works Modal */}
      <AnimatePresence>
        {showHowItWorks && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowHowItWorks(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg game-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-brand">Guia da Aventura</p>
                  <h3 className="font-display text-2xl font-bold text-ink mt-0.5">
                    Como funciona o Focus Kids
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHowItWorks(false)}
                  className="btn-game btn-game-neutral min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center"
                  aria-label="Fechar guia"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-3.5 text-sm">
                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-brand-soft/60">
                  <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-ink">
                      1. Complete missões com foco
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed font-medium">
                      Use o cronômetro de foco ou marque cada etapa das missões da Manhã, Tarde e Noite para ganhar estrelas e liberar o Tablet.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-success-soft/70">
                  <div className="w-10 h-10 rounded-xl bg-success text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-ink">
                      2. Evolua o Trenó e vença Chefões de Neve
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed font-medium">
                      Os pais aprovam as missões com recados de incentivo. Cada XP evolui o Trenó do Noel e libera itens no Passe de Natal!
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-gold-soft/80">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-ink">
                      3. Troque moedas por Prêmios Reais
                    </h4>
                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed font-medium">
                      Suas moedas ficam protegidas para prêmios da família, enquanto o XP destrava avatares, temas e rastros no Hangar.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="btn-game btn-game-primary w-full min-h-[48px] rounded-2xl text-base font-display font-bold"
              >
                Entendi, vamos lá!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
