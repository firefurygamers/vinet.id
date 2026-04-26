import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Lock, User, LogIn, Eye, EyeOff } from "lucide-react";
import { BRAND_LOGO_URL } from "../constants/brand";

const VALID_USER = "admin";
const VALID_PASS = "FireFury01pr00";

export default function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const block = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === "u") {
        e.preventDefault();
      }
      if (e.ctrlKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
      }
      if (e.key === "F12") {
        e.preventDefault();
      }
    };
    const blockContext = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener("keydown", block);
    document.addEventListener("contextmenu", blockContext);
    return () => {
      document.removeEventListener("keydown", block);
      document.removeEventListener("contextmenu", blockContext);
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    await new Promise((r) => setTimeout(r, 600));

    if (username === VALID_USER && password === VALID_PASS) {
      localStorage.setItem("vinet-admin-auth", "true");
      onLogin();
    } else {
      setError("Wrong username or password");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-orange-500/10 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="rounded-3xl overflow-hidden border border-white/10 bg-[#100808] shadow-2xl">
          <div className="p-8">
            <div className="text-center mb-8">
              <img
                src={BRAND_LOGO_URL}
                alt="VINET"
                className="h-14 w-auto object-contain mx-auto mb-4"
                draggable={false}
              />
              <h1 className="text-2xl font-black text-white mb-2">Admin Panel</h1>
              <p className="text-xs text-white/40">Sign in to manage movies</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/40"
                  placeholder="Username"
                  autoComplete="username"
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35" />
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPass ? "text" : "password"}
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500/40"
                  placeholder="Password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {error && (
                <div className="text-xs text-red-400 text-center bg-red-500/10 border border-red-500/20 rounded-xl py-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="px-8 pb-6">
            <div className="text-[10px] text-white/20 text-center leading-relaxed">
              Protected by VINET Security.
              <br />
              Unauthorized access is prohibited.
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
