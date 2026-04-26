import { motion } from "framer-motion";
import { ArrowRight, Sparkles, type LucideIcon } from "lucide-react";

interface CollectionEmptyProps {
  icon: LucideIcon;
  title: string;
  description: string;
  cta?: string;
  onCta?: () => void;
  accent?: string; // tailwind gradient classes e.g. "from-pink-500 to-red-500"
  hint?: string; // small tip line below CTA
}

export default function CollectionEmpty({
  icon: Icon,
  title,
  description,
  cta,
  onCta,
  accent = "from-red-500 to-orange-500",
  hint,
}: CollectionEmptyProps) {
  return (
    <div className="relative mt-10 flex items-center justify-center px-4">
      {/* Ambient glow */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center`}
      >
        <div
          className={`w-[520px] h-[520px] max-w-full rounded-full blur-3xl opacity-20 bg-gradient-to-br ${accent}`}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative w-full max-w-2xl"
      >
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] backdrop-blur-xl p-8 sm:p-12 text-center">
          {/* Decorative grid */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {/* Floating icon */}
          <div className="relative mx-auto mb-6 w-fit">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="relative"
            >
              {/* Glow behind icon */}
              <div
                className={`absolute inset-0 rounded-3xl blur-2xl opacity-60 bg-gradient-to-br ${accent}`}
              />
              <div
                className={`relative w-20 h-20 rounded-3xl bg-gradient-to-br ${accent} flex items-center justify-center shadow-2xl`}
              >
                <Icon className="w-10 h-10 text-white" strokeWidth={1.8} />
              </div>

              {/* Sparkle accents */}
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white/90 flex items-center justify-center shadow-lg"
              >
                <Sparkles className="w-3 h-3 text-orange-500" />
              </motion.div>
              <motion.div
                animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0.9, 0.4] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: 0.5 }}
                className="absolute -bottom-1 -left-3 w-3 h-3 rounded-full bg-orange-400/80"
              />
              <motion.div
                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 2.8, repeat: Infinity, delay: 1 }}
                className="absolute top-1/2 -right-6 w-2 h-2 rounded-full bg-red-400/80"
              />
            </motion.div>
          </div>

          {/* Title */}
          <motion.h3
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative text-2xl sm:text-3xl font-black text-white mb-3"
          >
            {title}
          </motion.h3>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="relative text-sm sm:text-base text-white/60 max-w-md mx-auto leading-relaxed"
          >
            {description}
          </motion.p>

          {/* CTA */}
          {cta && onCta && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="relative mt-7 flex flex-col items-center gap-3"
            >
              <button
                onClick={onCta}
                className={`group inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r ${accent} text-white font-semibold text-sm shadow-lg shadow-black/40 hover:shadow-xl hover:scale-[1.03] active:scale-[0.98] transition-all`}
              >
                {cta}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              {hint && (
                <p className="text-xs text-white/30">{hint}</p>
              )}
            </motion.div>
          )}

          {/* Bottom gradient line */}
          <div
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-px w-3/4 bg-gradient-to-r from-transparent ${accent.replace(
              "from-",
              "via-"
            )} to-transparent opacity-50`}
          />
        </div>

        {/* Tips row */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <EmptyTip
            num="1"
            text="Telusuri katalog film"
          />
          <EmptyTip
            num="2"
            text="Klik ikon di poster"
          />
          <EmptyTip
            num="3"
            text="Daftar tersimpan otomatis"
          />
        </div>
      </motion.div>
    </div>
  );
}

function EmptyTip({ num, text }: { num: string; text: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/5">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-white/70">
        {num}
      </div>
      <span className="text-xs text-white/50">{text}</span>
    </div>
  );
}
