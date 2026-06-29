import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { AvatarVisualState } from "../hooks/useAvatarState";
import ParticleSystem from "./ParticleSystem";
import HologramEffects from "./HologramEffects";

// Standard direct video file routes served from server.ts
const VIDEO_PATHS = {
  idle: "/idle.mp4",
  thinking: "/thinking.mp4",
  talking: "/talking.mp4",
};

interface AvatarPlayerProps {
  state: AvatarVisualState;
  userVolume: number;
  chikaVolume: number;
  username?: string;
}

export default function AvatarPlayer({ state, userVolume, chikaVolume, username }: AvatarPlayerProps) {
  const idleVideoRef = useRef<HTMLVideoElement | null>(null);
  const thinkingVideoRef = useRef<HTMLVideoElement | null>(null);
  const talkingVideoRef = useRef<HTMLVideoElement | null>(null);

  // Play and preload loop management
  useEffect(() => {
    const playVideo = (video: HTMLVideoElement | null) => {
      if (video) {
        video.play().catch(() => {
          // Ignore play abort errors
        });
      }
    };

    const pauseVideo = (video: HTMLVideoElement | null) => {
      if (video) {
        video.play().catch(() => {});
      }
    };

    if (state === "speaking") {
      playVideo(talkingVideoRef.current);
      pauseVideo(idleVideoRef.current);
      pauseVideo(thinkingVideoRef.current);
    } else if (state === "thinking") {
      playVideo(thinkingVideoRef.current);
      pauseVideo(idleVideoRef.current);
      pauseVideo(talkingVideoRef.current);
    } else {
      playVideo(idleVideoRef.current);
      pauseVideo(thinkingVideoRef.current);
      pauseVideo(talkingVideoRef.current);
    }
  }, [state]);

  // Map state to holographic colors
  const getThemeColors = () => {
    switch (state) {
      case "speaking":
        return {
          glow: "rgba(255, 45, 120, 0.45)",
          border: "border-pink-500/30",
          shadowColor: "#FF2D78",
          textColor: "text-pink-400"
        };
      case "thinking":
        return {
          glow: "rgba(147, 51, 234, 0.45)",
          border: "border-purple-500/30",
          shadowColor: "#9333EA",
          textColor: "text-purple-400"
        };
      case "listening":
        return {
          glow: "rgba(59, 130, 246, 0.45)",
          border: "border-blue-500/30",
          shadowColor: "#3B82F6",
          textColor: "text-blue-400"
        };
      case "connecting":
        return {
          glow: "rgba(45, 225, 255, 0.3)",
          border: "border-cyan-500/20",
          shadowColor: "#2DE1FF",
          textColor: "text-cyan-400"
        };
      case "disconnected":
        return {
          glow: "rgba(239, 68, 68, 0.15)",
          border: "border-red-500/15",
          shadowColor: "#EF4444",
          textColor: "text-red-400"
        };
      case "connected":
      default:
        return {
          glow: "rgba(45, 225, 255, 0.35)",
          border: "border-cyan-500/30",
          shadowColor: "#2DE1FF",
          textColor: "text-cyan-400"
        };
    }
  };

  const theme = getThemeColors();

  // Gentle hovering animation for high-end cinematic feel
  const floatTransition = {
    duration: 8,
    repeat: Infinity,
    ease: "easeInOut"
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-[54vh] min-h-[380px]" id="holographic-pod-stage">
      
      {/* 1. CINEMATIC PROJECTOR CONE RAYS */}
      <div 
        className="absolute bottom-8 w-80 h-[360px] bg-gradient-to-t from-cyan-500/10 via-cyan-500/2 to-transparent clip-cone pointer-events-none z-0 transition-all duration-1000"
        style={{
          filter: `blur(10px) drop-shadow(0 0 20px ${theme.shadowColor}15)`,
          opacity: state !== "disconnected" ? 0.95 : 0.1
        }}
      />

      {/* 2. GLOWING BACKDROP DEEP BLOOM */}
      <div 
        className="absolute w-96 h-96 rounded-full blur-[110px] opacity-25 pointer-events-none transition-all duration-1000 z-0"
        style={{
          backgroundColor: theme.shadowColor
        }}
      />

      {/* 3. FLOATING HOLOGRAPHIC ENVELOPE */}
      <motion.div
        className="relative w-full max-w-[420px] aspect-square flex items-center justify-center z-10"
        animate={{
          y: state !== "disconnected" ? [0, -12, 0] : [0, -2, 0],
          rotate: state !== "disconnected" ? [0, 0.4, 0, -0.4, 0] : 0,
          scale: state === "speaking" ? 1 + chikaVolume * 0.04 : 1
        }}
        transition={floatTransition}
      >
        {/* HOLOGRAPHIC CONTAINER/FRAME */}
        <div 
          className="relative w-[340px] h-[340px] rounded-full overflow-hidden bg-[#04060f]/45 border border-cyan-500/25 shadow-[inset_0_0_35px_rgba(45,225,255,0.2),0_12px_45px_rgba(0,0,0,0.7)] transition-all duration-1000 flex items-center justify-center"
          style={{ borderColor: `${theme.shadowColor}35` }}
        >
          {/* Glass Specular reflection line */}
          <div className="absolute inset-0 w-full h-full bg-gradient-to-tr from-white/0 via-white/5 to-white/0 pointer-events-none z-20" />

          {/* Video cross-fader deck */}
          <div className="absolute inset-0 w-full h-full z-10">
            {/* 1. IDLE VIDEO */}
            <video
              ref={idleVideoRef}
              src={VIDEO_PATHS.idle}
              loop
              muted
              playsInline
              autoPlay
              className={`absolute inset-0 w-full h-full object-contain mix-blend-screen transition-opacity duration-700 ease-in-out ${
                state !== "thinking" && state !== "speaking" ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* 2. THINKING VIDEO */}
            <video
              ref={thinkingVideoRef}
              src={VIDEO_PATHS.thinking}
              loop
              muted
              playsInline
              autoPlay
              className={`absolute inset-0 w-full h-full object-contain mix-blend-screen transition-opacity duration-700 ease-in-out ${
                state === "thinking" ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* 3. TALKING VIDEO */}
            <video
              ref={talkingVideoRef}
              src={VIDEO_PATHS.talking}
              loop
              muted
              playsInline
              autoPlay
              className={`absolute inset-0 w-full h-full object-contain mix-blend-screen transition-opacity duration-500 ease-in-out ${
                state === "speaking" ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>

          {/* Scanline pattern overlay */}
          <div className="absolute inset-0 bg-scanlines pointer-events-none z-30 opacity-60" />
        </div>

        {/* 4. HOLOGRAM EFFECTS (GLITCHES, CHROMATIC ABERRATION ORBS) */}
        <HologramEffects active={state !== "disconnected"} colorTheme={theme} />

        {/* 5. FLOATING COMPANION PARTICLES */}
        <ParticleSystem active={state !== "disconnected"} color={theme.shadowColor} />
      </motion.div>

      {/* 6. PROJECTOR BASE AND ENERGY RINGS */}
      <div className="absolute -bottom-8 w-80 h-16 pointer-events-none flex items-center justify-center z-10">
        {/* Projected Core Ring */}
        <motion.div
          className="absolute w-64 h-12 rounded-full border border-dashed border-cyan-400/20"
          style={{ transform: "rotateX(75deg)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />

        {/* Reactive Secondary pulse ring */}
        <motion.div
          className="absolute w-48 h-8 rounded-full border border-cyan-500/30"
          style={{
            transform: "rotateX(75deg)",
            borderColor: theme.shadowColor,
            boxShadow: `0 0 25px ${theme.shadowColor}30`
          }}
          animate={{
            scale: state === "speaking" ? [0.95, 1.15 + chikaVolume * 0.1, 0.95] : [0.98, 1.02, 0.98]
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Energy Floor ring blur */}
        <motion.div
          className="absolute w-[200px] h-[35px] rounded-full filter blur-[6px]"
          style={{ 
            transform: "rotateX(75deg)",
            backgroundColor: `${theme.shadowColor}10`
          }}
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Small high contrast core lens dot */}
        <div 
          className="absolute w-3 h-1.5 bg-white rounded-full z-10 transition-colors duration-1000"
          style={{
            boxShadow: `0 0 15px ${theme.shadowColor}, 0 0 30px ${theme.shadowColor}`
          }}
        />
      </div>
    </div>
  );
}
