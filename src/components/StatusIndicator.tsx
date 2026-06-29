import { motion, AnimatePresence } from "motion/react";
import { AvatarVisualState } from "../hooks/useAvatarState";

interface StatusIndicatorProps {
  state: AvatarVisualState;
}

export default function StatusIndicator({ state }: StatusIndicatorProps) {
  // Map state to text and colors
  const getStatusDetails = () => {
    switch (state) {
      case "speaking":
        return {
          text: "Speaking...",
          color: "text-pink-400",
          glow: "bg-pink-500 shadow-[0_0_10px_#FF2D78]"
        };
      case "thinking":
        return {
          text: "Thinking...",
          color: "text-purple-400",
          glow: "bg-purple-500 shadow-[0_0_10px_#A855F7] animate-pulse"
        };
      case "listening":
        return {
          text: "Listening...",
          color: "text-blue-400",
          glow: "bg-blue-500 shadow-[0_0_10px_#3B82F6] animate-pulse"
        };
      case "connecting":
        return {
          text: "Connecting...",
          color: "text-cyan-400",
          glow: "bg-cyan-400 shadow-[0_0_10px_#2DE1FF] animate-pulse"
        };
      case "connected":
        return {
          text: "Connected / Idle",
          color: "text-emerald-400",
          glow: "bg-emerald-500 shadow-[0_0_10px_#10B981]"
        };
      case "disconnected":
      default:
        return {
          text: "Disconnected",
          color: "text-rose-500",
          glow: "bg-rose-500 shadow-[0_0_10px_#EF4444]"
        };
    }
  };

  const details = getStatusDetails();

  return (
    <div className="flex flex-col items-center justify-center space-y-1" id="status-indicator-deck">
      <AnimatePresence mode="wait">
        <motion.div
          key={state}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex items-center space-x-2.5 px-4 py-1.5 rounded-full border border-white/5 bg-slate-950/40 backdrop-blur-md"
        >
          {/* Glowing led bulb */}
          <div className={`w-2 h-2 rounded-full ${details.glow}`} />
          
          {/* Precise monospace display label */}
          <span className={`text-[11px] font-mono tracking-[0.2em] uppercase font-semibold ${details.color}`}>
            {details.text}
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
