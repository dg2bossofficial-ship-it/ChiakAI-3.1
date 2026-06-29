import { motion } from "motion/react";
import { Mic, MicOff, RefreshCw } from "lucide-react";
import { AvatarVisualState } from "../hooks/useAvatarState";

interface MicButtonProps {
  state: AvatarVisualState;
  isMuted: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export default function MicButton({ state, isMuted, onClick, disabled }: MicButtonProps) {
  // Compute style based on active state
  const getButtonStyles = () => {
    if (isMuted) {
      return {
        glow: "rgba(239, 68, 68, 0.45)",
        bg: "bg-gradient-to-b from-red-500 to-rose-600",
        border: "border-red-400/30",
        shadow: "shadow-[0_0_30px_rgba(239,68,68,0.4)]",
        pulse: "animate-pulse"
      };
    }

    switch (state) {
      case "speaking":
        return {
          glow: "rgba(255, 45, 120, 0.6)",
          bg: "bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500",
          border: "border-pink-400/40",
          shadow: "shadow-[0_0_45px_rgba(255,45,120,0.5)]",
          pulse: "animate-ping"
        };
      case "thinking":
        return {
          glow: "rgba(147, 51, 234, 0.55)",
          bg: "bg-gradient-to-b from-purple-500 to-indigo-600",
          border: "border-purple-400/30",
          shadow: "shadow-[0_0_40px_rgba(147,51,234,0.45)]",
          pulse: ""
        };
      case "listening":
        return {
          glow: "rgba(59, 130, 246, 0.55)",
          bg: "bg-gradient-to-b from-blue-500 to-indigo-500",
          border: "border-blue-400/30",
          shadow: "shadow-[0_0_40px_rgba(59,130,246,0.45)]",
          pulse: "animate-pulse"
        };
      case "connecting":
        return {
          glow: "rgba(45, 225, 255, 0.35)",
          bg: "bg-gradient-to-b from-cyan-400 to-blue-500",
          border: "border-cyan-300/20",
          shadow: "shadow-[0_0_30px_rgba(45,225,255,0.3)]",
          pulse: "animate-pulse"
        };
      case "disconnected":
      default:
        return {
          glow: "rgba(255, 255, 255, 0.15)",
          bg: "bg-white/5",
          border: "border-white/10 hover:border-white/20 hover:bg-white/10",
          shadow: "shadow-none",
          pulse: ""
        };
    }
  };

  const style = getButtonStyles();

  return (
    <div className="relative flex items-center justify-center" id="glowing-mic-pod">
      {/* 1. FLOATING ROTATING HUD RING BEHIND BUTTON */}
      {state === "thinking" && !isMuted && (
        <motion.div
          className="absolute rounded-full border border-dashed border-purple-500/50"
          style={{ width: 100, height: 100 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
      )}

      {state === "speaking" && !isMuted && (
        <motion.div
          className="absolute rounded-full border border-double border-pink-500/30"
          style={{ width: 105, height: 105 }}
          animate={{ scale: [1, 1.15, 1], rotate: -360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* 2. DYNAMIC BROADCAST RIPPLE (PULSER) */}
      {(state === "listening" || state === "speaking") && !isMuted && (
        <div 
          className={`absolute rounded-full pointer-events-none ${style.pulse}`}
          style={{
            width: 88,
            height: 88,
            backgroundColor: style.glow,
            opacity: 0.15
          }}
        />
      )}

      {/* 3. CORE CIRCULAR BUTTON */}
      <motion.button
        onClick={onClick}
        disabled={disabled}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center border text-white transition-all duration-300 cursor-pointer ${style.bg} ${style.border} ${style.shadow}`}
        title={isMuted ? "Unmute Microphone" : "Mute/Unmute Chika"}
      >
        {state === "thinking" && !isMuted ? (
          <RefreshCw className="w-8 h-8 animate-spin" style={{ animationDuration: "2s" }} />
        ) : isMuted ? (
          <MicOff className="w-8 h-8 text-red-100" />
        ) : (
          <Mic className="w-8 h-8 text-white" />
        )}
      </motion.button>
    </div>
  );
}
