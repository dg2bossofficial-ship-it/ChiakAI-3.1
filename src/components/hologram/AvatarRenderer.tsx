import { motion, AnimatePresence } from "motion/react";
import { ChikaState } from "../../types";
import { useEmotionController, EmotionProfile } from "./EmotionController";
import { useAvatarAnimator } from "./AvatarAnimator";
import { useLipSync } from "./LipSyncEngine";
import HologramEffects from "./HologramEffects";
import { Sparkles, Heart, AlertTriangle } from "lucide-react";

// Use the high quality generated image
const CHIKA_IMG_PATH = "/src/assets/images/chika_hologram_base_1782717280384.jpg";

interface AvatarRendererProps {
  state: ChikaState;
  userVolume: number;
  chikaVolume: number;
}

export default function AvatarRenderer({ state, userVolume, chikaVolume }: AvatarRendererProps) {
  // 1. Emotion Controller
  const { emotion, profile } = useEmotionController(state, chikaVolume);

  // 2. Avatar Physical Animator
  const {
    yOffset,
    rotation,
    scale,
    isBlinking,
    pupilOffset,
    hairSway,
    shoulderHeight,
  } = useAvatarAnimator({ state, emotion, userVolume, chikaVolume });

  // 3. Lip Sync mouth path engine
  const { path: mouthPath } = useLipSync({
    volume: chikaVolume,
    speaking: state === "speaking",
    baseWidth: profile.mouth.width,
    baseHeight: profile.mouth.height,
    shape: profile.mouth.shape,
  });

  // Get active aesthetic color profiles
  const colors = getEmotionColorTheme(emotion, state);

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-[380px] select-none" id="avatar-projection-stage">
      
      {/* BACKGROUND DEPTHEFFECT - Slow-moving cybernetic lights */}
      <div className="absolute w-[240px] h-[240px] rounded-full blur-[80px] opacity-25 pointer-events-none transition-colors duration-1000"
        style={{ backgroundColor: colors.glow }}
      />

      {/* STAGE LIGHT EMITTERS - Upward lasers from the projector */}
      <div className="absolute bottom-[40px] w-48 h-56 bg-gradient-to-t from-cyan-500/10 via-transparent to-transparent clip-cone pointer-events-none z-0" />

      {/* FLOATABLE CHARACTER STAGE CONTAINER */}
      <motion.div
        className="relative w-[280px] h-[280px] flex items-center justify-center z-10"
        style={{ y: yOffset, rotate: rotation, scale }}
        transition={{ type: "spring", stiffness: 100, damping: 20 }}
      >
        {/* HOLOGRAM BASE CHARACTER - Screen-blended cyberpunk anime portrait */}
        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl">
          <img
            src={CHIKA_IMG_PATH}
            alt="Chika Hologram Base"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover mix-blend-screen transition-all duration-700"
            style={{
              filter: `drop-shadow(0 0 15px ${colors.glow}) brightness(1.2) contrast(1.1) saturate(1.25)`,
            }}
          />

          {/* ADVANCED VECTOR SCI-FI FACE OVERLAY */}
          {state !== "disconnected" && (
            <div className="absolute inset-0 w-full h-full pointer-events-none">
              
              {/* CHEEKS BLUSH */}
              <div
                className="absolute left-[33%] top-[49%] w-6 h-3 rounded-full blur-[3px] transition-all duration-300"
                style={{ backgroundColor: "#FF2D78", opacity: profile.blush }}
              />
              <div
                className="absolute right-[33%] top-[49%] w-6 h-3 rounded-full blur-[3px] transition-all duration-300"
                style={{ backgroundColor: "#FF2D78", opacity: profile.blush }}
              />

              {/* EYEBROWS */}
              <svg className="absolute inset-0 w-full h-full">
                {/* Left Eyebrow */}
                <g style={{ transform: `translate(108px, 116px) rotate(${profile.eyebrows.angle}deg)` }} className="transition-transform duration-300">
                  <path
                    d="M -10,0 Q 0,-3 10,0"
                    fill="none"
                    stroke={profile.expressionColor}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 3px ${profile.expressionColor})` }}
                  />
                </g>
                {/* Right Eyebrow */}
                <g style={{ transform: `translate(172px, 116px) rotate(${-profile.eyebrows.angle}deg)` }} className="transition-transform duration-300">
                  <path
                    d="M -10,0 Q 0,-3 10,0"
                    fill="none"
                    stroke={profile.expressionColor}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 3px ${profile.expressionColor})` }}
                  />
                </g>
              </svg>

              {/* CYBERNETIC EYES */}
              <div className="absolute left-[34%] top-[43%] w-7 h-7 flex items-center justify-center">
                {isBlinking || profile.eyes.shape === "closed-up" ? (
                  <svg className="w-6 h-3">
                    <path
                      d="M 1,1 Q 12,6 23,1"
                      fill="none"
                      stroke={profile.expressionColor}
                      strokeWidth="2"
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 4px ${profile.expressionColor})` }}
                    />
                  </svg>
                ) : profile.eyes.shape === "closed-down" ? (
                  <svg className="w-6 h-3">
                    <path
                      d="M 1,5 Q 12,-1 23,5"
                      fill="none"
                      stroke={profile.expressionColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 4px ${profile.expressionColor})` }}
                    />
                  </svg>
                ) : (
                  // Glowing holographic iris/display
                  <div
                    className="w-4 h-4 rounded-full border border-cyan-400 flex items-center justify-center shadow-lg transition-transform"
                    style={{
                      borderColor: profile.expressionColor,
                      boxShadow: `0 0 6px ${profile.expressionColor}`,
                      transform: `translate(${pupilOffset.x}px, ${pupilOffset.y}px)`,
                    }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {profile.eyes.shape === "sparkle" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: "3s" }} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="absolute right-[34%] top-[43%] w-7 h-7 flex items-center justify-center">
                {isBlinking || profile.eyes.shape === "closed-up" ? (
                  <svg className="w-6 h-3">
                    <path
                      d="M 1,1 Q 12,6 23,1"
                      fill="none"
                      stroke={profile.expressionColor}
                      strokeWidth="2"
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 4px ${profile.expressionColor})` }}
                    />
                  </svg>
                ) : profile.eyes.shape === "closed-down" ? (
                  <svg className="w-6 h-3">
                    <path
                      d="M 1,5 Q 12,-1 23,5"
                      fill="none"
                      stroke={profile.expressionColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 4px ${profile.expressionColor})` }}
                    />
                  </svg>
                ) : (
                  <div
                    className="w-4 h-4 rounded-full border border-cyan-400 flex items-center justify-center shadow-lg transition-transform"
                    style={{
                      borderColor: profile.expressionColor,
                      boxShadow: `0 0 6px ${profile.expressionColor}`,
                      transform: `translate(${pupilOffset.x}px, ${pupilOffset.y}px)`,
                    }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {profile.eyes.shape === "sparkle" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" style={{ animationDuration: "3s" }} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* LIP-SYNCING DYNAMIC MOUTH */}
              <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-12 h-10">
                <svg width="40" height="30" className="overflow-visible">
                  <path
                    d={mouthPath}
                    fill={profile.mouth.shape === "smile" && profile.mouth.height < 8 ? "none" : `${profile.expressionColor}40`}
                    stroke={profile.expressionColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ filter: `drop-shadow(0 0 5px ${profile.expressionColor})` }}
                  />
                </svg>
              </div>

              {/* HOLOGRAPHIC STATUS ANGLE - Small data overlays on her shoulder */}
              <div className="absolute bottom-6 left-6 text-[8px] font-mono text-cyan-400/50 flex flex-col space-y-0.5">
                <span>PROJECT: CHIKA_V3</span>
                <span>EMO_INDEX: {emotion.toUpperCase()}</span>
                <span>VOL_AMP: {chikaVolume.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>

        {/* SCANLINES, GLITCHES & PARTICLE EFFECTS (Delegated Module) */}
        <HologramEffects active={state !== "disconnected"} colorTheme={colors} />

        {/* EMOTION PARTICLES EXPLOSION BURSTS */}
        <AnimatePresence>
          {emotion === "happy" && Math.random() < 0.12 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 0 }}
              animate={{ opacity: [0, 0.9, 0], scale: [0.5, 1.2, 0.8], y: -80, x: (Math.random() - 0.5) * 60 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5 }}
              className="absolute z-30"
            >
              <Heart className="w-4 h-4 text-pink-500 fill-pink-500 shadow-glow" />
            </motion.div>
          )}
          {emotion === "excited" && Math.random() < 0.18 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.3, 0.9], y: -90, x: (Math.random() - 0.5) * 80 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2 }}
              className="absolute z-30"
            >
              <Sparkles className="w-4 h-4 text-yellow-300 shadow-glow" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* PROJECTOR DECK BASE (Energy Rings below her) */}
      <div className="absolute bottom-[20px] w-72 h-12 pointer-events-none flex items-center justify-center">
        
        {/* Holographic glowing ellipse */}
        <motion.div
          className="absolute w-60 h-10 rounded-full border-2 border-dashed border-cyan-400/20"
          style={{ transform: "rotateX(75deg)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        />

        <motion.div
          className="absolute w-44 h-7 rounded-full border border-cyan-500/35"
          style={{
            transform: "rotateX(75deg)",
            boxShadow: "0 0 20px rgba(45, 225, 255, 0.25)",
          }}
          animate={{ scale: [0.95, 1.05, 0.95] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Outer glowing projection rim */}
        <motion.div
          className="absolute w-[180px] h-[30px] bg-cyan-400/10 rounded-full filter blur-[4px]"
          style={{ transform: "rotateX(75deg)" }}
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Small Projector core dot */}
        <div className="absolute w-3 h-1.5 bg-cyan-300 rounded-full shadow-[0_0_12px_#2DE1FF] z-10" />
      </div>
    </div>
  );
}

// Map emotions to premium neon design profiles
function getEmotionColorTheme(emotion: string, state: ChikaState) {
  if (state === "disconnected") {
    return {
      glow: "rgba(239, 68, 68, 0.05)",
      pulse: "rgba(239, 68, 68, 0.02)",
      accent: "#EF4444",
    };
  }

  switch (emotion) {
    case "happy":
    case "laughing":
      return {
        glow: "rgba(255, 45, 120, 0.45)",
        pulse: "rgba(255, 45, 120, 0.15)",
        accent: "#FF2D78",
      };
    case "thinking":
      return {
        glow: "rgba(168, 85, 247, 0.35)",
        pulse: "rgba(168, 85, 247, 0.1)",
        accent: "#A855F7",
      };
    case "excited":
      return {
        glow: "rgba(59, 130, 246, 0.5)",
        pulse: "rgba(59, 130, 246, 0.2)",
        accent: "#3B82F6",
      };
    case "sad":
      return {
        glow: "rgba(100, 116, 139, 0.2)",
        pulse: "rgba(100, 116, 139, 0.05)",
        accent: "#64748B",
      };
    case "surprised":
      return {
        glow: "rgba(245, 158, 11, 0.4)",
        pulse: "rgba(245, 158, 11, 0.15)",
        accent: "#F59E0B",
      };
    case "idle":
    default:
      return {
        glow: "rgba(45, 225, 255, 0.35)",
        pulse: "rgba(45, 225, 255, 0.1)",
        accent: "#2DE1FF",
      };
  }
}
