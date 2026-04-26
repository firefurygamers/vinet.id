import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Mail, Lock, User, AtSign, LogIn } from "lucide-react";
import { BRAND_LOGO_URL } from "../constants/brand";
import { useUserData } from "../hooks/useUserData";

interface AuthModalProps {
  open?: boolean;
  onClose?: () => void;
  asPage?: boolean;
}

export default function AuthModal(props: AuthModalProps) {
  const {
    authOpen,
    closeAuth,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useUserData();
  const isOpen = props.open ?? authOpen;
  const handleClose = props.onClose ?? closeAuth;
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const submit = async () => {
    if (mode === "signin") {
      await signInWithEmail(email, password);
      return;
    }
    await signUpWithEmail({ name, username, email, password, confirmPassword });
  };

  const inputBase =
    "w-full h-11 pl-10 pr-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/40";

  const panel = (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.96 }}
      transition={{ type: "spring", damping: 24, stiffness: 300 }}
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-md rounded-3xl overflow-hidden border border-white/10 bg-[#100808] shadow-2xl"
    >
      <div className="absolute -top-24 -right-24 w-52 h-52 bg-orange-500/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-24 -left-24 w-52 h-52 bg-red-600/20 rounded-full blur-3xl" />

      <button
        onClick={handleClose}
        className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 flex items-center justify-center text-white/70 hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="relative p-6 sm:p-7">
        <div className="text-center mb-6">
          <img
            src={BRAND_LOGO_URL}
            alt="VINET"
            className="h-12 w-auto object-contain mx-auto mb-3"
            draggable={false}
          />
          <h2 className="text-2xl font-black text-white">
            {mode === "signin" ? "Welcome back" : "Create account"}
          </h2>
          <p className="text-xs text-white/40 mt-1">
            {mode === "signin"
              ? "Sign in to comment and save your watch history."
              : "Use a Gmail address for future Google verification."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            onClick={() => setMode("signin")}
            className={`py-2 rounded-xl text-sm font-bold border ${
              mode === "signin"
                ? "bg-red-600/25 text-red-200 border-red-500/40"
                : "bg-white/5 text-white/50 border-white/10"
            }`}
          >
            Sign in
          </button>
          <button
            onClick={() => setMode("signup")}
            className={`py-2 rounded-xl text-sm font-bold border ${
              mode === "signup"
                ? "bg-orange-500/25 text-orange-200 border-orange-500/40"
                : "bg-white/5 text-white/50 border-white/10"
            }`}
          >
            Sign up
          </button>
        </div>

        <div className="space-y-3">
          {mode === "signup" && (
            <>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputBase}
                  placeholder="Full name"
                />
              </div>
              <div className="relative">
                <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={inputBase}
                  placeholder="Username"
                />
              </div>
            </>
          )}
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputBase}
              placeholder={mode === "signin" ? "Email or username" : "Gmail address"}
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className={inputBase}
              placeholder="Password"
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </div>
          {mode === "signup" && (
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
              <input
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                type="password"
                className={inputBase}
                placeholder="Confirm password"
                onKeyDown={(e) => e.key === "Enter" && submit()}
              />
            </div>
          )}
        </div>

        <button
          onClick={submit}
          className="w-full mt-5 py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-black text-sm shadow-lg shadow-red-900/30"
        >
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>

        <button
          onClick={signInWithGoogle}
          className="w-full mt-3 py-3 rounded-xl bg-white text-black font-black text-sm flex items-center justify-center gap-2"
        >
          <LogIn className="w-4 h-4" />
          Continue with Google
        </button>

        <p className="text-[10px] text-white/28 mt-4 leading-relaxed text-center">
          Note: GitHub Pages cannot securely store user passwords or dynamic
          account data. This build uses local storage for demo accounts. For a
          production IDLIX-like user system, connect Firebase Auth, Supabase,
          or your own backend database.
        </p>
      </div>
    </motion.div>
  );

  if (props.asPage) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px]" />
          <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-orange-500/10 rounded-full blur-[120px]" />
        </div>
        {panel}
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[250] flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />
          {panel}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
