import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Info, AlertCircle } from "lucide-react";
import { useUserData } from "../hooks/useUserData";

export default function ToastStack() {
  const { toasts } = useUserData();
  return (
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.kind === "success"
              ? CheckCircle2
              : t.kind === "error"
              ? AlertCircle
              : Info;
          const color =
            t.kind === "success"
              ? "from-emerald-500 to-green-600 border-emerald-400/30"
              : t.kind === "error"
              ? "from-red-600 to-rose-600 border-red-400/30"
              : "from-orange-500 to-red-500 border-orange-400/30";
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r ${color} text-white text-sm font-medium shadow-2xl border backdrop-blur-md min-w-[260px] max-w-sm`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{t.msg}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
