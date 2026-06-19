import { useState } from "react";
import { usePin } from "@/context/PinContext";
import { motion } from "framer-motion";
import { Lock, Delete } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function PinLock() {
  const { verifyPin, unlockApp } = usePin();
  const [digits, setDigits] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const addDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = [...digits, d];
    setDigits(next);
    if (next.length === 4) {
      const ok = verifyPin(next.join(""));
      if (ok) {
        unlockApp();
      } else {
        setError(true);
        setShake(true);
        setTimeout(() => { setDigits([]); setShake(false); }, 600);
        setTimeout(() => setError(false), 1200);
      }
    }
  };

  const removeDigit = () => setDigits((d) => d.slice(0, -1));

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xs text-center"
      >
        <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-emerald-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-1">Enter PIN</h2>
        <p className="text-slate-400 text-sm mb-8">Enter your 4-digit PIN to continue</p>

        {/* Dots */}
        <motion.div
          animate={shake ? { x: [-8, 8, -8, 8, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="flex justify-center gap-4 mb-8"
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
              digits.length > i
                ? error ? "bg-red-500 border-red-500" : "bg-emerald-400 border-emerald-400"
                : "border-slate-600"
            }`} />
          ))}
        </motion.div>

        {error && <p className="text-red-400 text-sm mb-4 -mt-4">Incorrect PIN</p>}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3">
          {["1","2","3","4","5","6","7","8","9","","0","⌫"].map((key) => (
            <button
              key={key}
              onClick={() => {
                if (key === "⌫") removeDigit();
                else if (key !== "") addDigit(key);
              }}
              disabled={key === ""}
              className={`h-14 rounded-2xl text-lg font-semibold transition-all active:scale-95 ${
                key === ""
                  ? "cursor-default"
                  : key === "⌫"
                  ? "bg-slate-700 text-slate-300 hover:bg-slate-600"
                  : "bg-slate-800 text-white hover:bg-slate-700"
              }`}
            >
              {key === "⌫" ? <Delete className="w-5 h-5 mx-auto" /> : key}
            </button>
          ))}
        </div>

        <button
          onClick={() => signOut(auth)}
          className="mt-6 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          Sign out instead
        </button>
      </motion.div>
    </div>
  );
}
