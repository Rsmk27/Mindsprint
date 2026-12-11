import { useEffect, useRef } from "react";
import toast from "react-hot-toast";

const EMERGENCY_SOUND_URL = "https://www.myinstants.com/media/sounds/wrong-lie-incorrect-buzzer.mp3";

export default function FallAlert({ fallDetected }) {
  const prevFall = useRef(false);
  const alarmAudioRef = useRef(null);

  useEffect(() => {
    if (fallDetected && !prevFall.current) {
      toast.error("⚠️ FALL DETECTED! Immediate assistance required!", {
        duration: 6000,
        style: {
          background: "#1c0b0e",
          color: "#fca5a5",
          border: "1px solid #ef4444",
          fontFamily: "Space Grotesk, sans-serif",
          fontWeight: "600",
        },
      });
    }
    prevFall.current = fallDetected;
  }, [fallDetected]);

  useEffect(() => {
    if (fallDetected) {
      if (!alarmAudioRef.current) {
        const audio = new Audio(EMERGENCY_SOUND_URL);
        audio.loop = true;
        audio.preload = "auto";
        audio.volume = 0.9;
        alarmAudioRef.current = audio;
      }

      alarmAudioRef.current
        .play()
        .then(() => {})
        .catch(() => {
          // Browser may block autoplay until user interacts with the page.
        });
    }

    if (!fallDetected && alarmAudioRef.current) {
      alarmAudioRef.current.pause();
      alarmAudioRef.current.currentTime = 0;
    }

    return () => {
      if (alarmAudioRef.current) {
        alarmAudioRef.current.pause();
        alarmAudioRef.current.currentTime = 0;
      }
    };
  }, [fallDetected]);

  if (!fallDetected) {
    return (
      <div className="relative rounded-2xl border border-emerald-500/25 bg-[#111723]/90 backdrop-blur-md p-4 shadow-lg overflow-hidden transition-all duration-300 hover:border-slate-600/80">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent" />
        <div className="relative z-10 flex flex-col justify-between h-full gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-emerald-400">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Inertial / Fall
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              LOCKED
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-emerald-400">
              STABLE
            </span>
          </div>

          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
            Accelerometer nominal — upright posture
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl border-2 border-red-500 bg-red-950/75 backdrop-blur-md p-4 shadow-xl shadow-red-950/60 overflow-hidden animate-pulse-border">
      <div className="pointer-events-none absolute inset-0 bg-red-500/15 animate-pulse" />

      <div className="relative z-10 flex flex-col justify-between h-full gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-red-500/25 border border-red-400/50 flex items-center justify-center text-red-300 animate-bounce">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-red-200">
              Inertial / Fall
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold text-red-100 bg-red-600 px-2 py-0.5 rounded-full animate-pulse">
            MAN DOWN
          </span>
        </div>

        <div>
          <p className="text-xl sm:text-2xl font-bold font-mono text-red-200 leading-none tracking-tight">
            FALL DETECTED
          </p>
        </div>

        <p className="text-[11px] text-red-200/90 pt-2 border-t border-red-500/40 font-medium animate-pulse">
          Immediate extraction & medical response needed
        </p>
      </div>
    </div>
  );
}
