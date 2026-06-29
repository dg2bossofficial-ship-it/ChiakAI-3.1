import { motion } from "motion/react";

interface HologramEffectsProps {
  active: boolean;
  colorTheme: {
    glow: string;
    border: string;
    shadowColor: string;
    textColor: string;
  };
}

export default function HologramEffects({ active, colorTheme }: HologramEffectsProps) {
  if (!active) return null;

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden rounded-[40px] z-20">
      
      {/* 1. ANIMATED SCAN LINES */}
      <motion.div
        className="absolute w-full h-1 bg-cyan-400/10"
        style={{
          boxShadow: `0 0 10px ${colorTheme.shadowColor}`,
          backgroundColor: colorTheme.shadowColor,
          opacity: 0.3
        }}
        animate={{
          y: ["-10%", "110%"]
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "linear"
        }}
      />

      {/* 2. SYSTEM DIGI-GLITCHES USING FRAMER MOTION */}
      <motion.div
        className="absolute inset-0 bg-[#2DE1FF]/3 mix-blend-color-dodge"
        animate={{
          opacity: [0, 0.25, 0, 0.1, 0, 0.3, 0],
          clipPath: [
            "inset(0% 0% 0% 0%)",
            "inset(15% 0% 80% 0%)",
            "inset(0% 0% 0% 0%)",
            "inset(75% 0% 20% 0%)",
            "inset(0% 0% 0% 0%)",
            "inset(40% 0% 55% 0%)",
            "inset(0% 0% 0% 0%)"
          ]
        }}
        transition={{
          repeat: Infinity,
          duration: 6,
          ease: "easeInOut",
          times: [0, 0.02, 0.04, 0.08, 0.1, 0.13, 1]
        }}
      />

      <motion.div
        className="absolute inset-0 bg-[#FF2D78]/3 mix-blend-screen"
        animate={{
          opacity: [0, 0.15, 0, 0.25, 0],
          x: [0, -4, 0, 4, 0],
          y: [0, 2, 0, -3, 0]
        }}
        transition={{
          repeat: Infinity,
          duration: 4,
          ease: "easeInOut",
          times: [0, 0.04, 0.08, 0.12, 1]
        }}
      />

      {/* 3. CORNER HOLOGRAPHIC ACCENTS */}
      <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 opacity-40" style={{ borderColor: colorTheme.shadowColor }} />
      <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 opacity-40" style={{ borderColor: colorTheme.shadowColor }} />
      <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 opacity-40" style={{ borderColor: colorTheme.shadowColor }} />
      <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 opacity-40" style={{ borderColor: colorTheme.shadowColor }} />
    </div>
  );
}
