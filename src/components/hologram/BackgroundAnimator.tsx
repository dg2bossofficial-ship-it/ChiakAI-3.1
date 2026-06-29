import { useEffect, useRef } from "react";
import { motion } from "motion/react";

export default function BackgroundAnimator() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full bg-[#030308] overflow-hidden pointer-events-none select-none z-0"
      id="cosmic-cyber-background"
    >
      {/* 1. LAYER ONE: Dynamic Moving Cosmic Glow Spheres */}
      <div className="absolute w-[800px] h-[800px] rounded-full bg-[#FF2D78]/5 blur-[160px] top-[-200px] right-[-200px] animate-floatSlow" />
      <div className="absolute w-[900px] h-[900px] rounded-full bg-[#4F46E5]/5 blur-[180px] bottom-[-250px] left-[-200px] animate-floatSlow delay-1000" />
      <div className="absolute w-[600px] h-[600px] rounded-full bg-[#2DE1FF]/3 blur-[120px] top-1/2 left-1/3 -translate-y-1/2 animate-floatSlow delay-2000" />

      {/* 2. LAYER TWO: Futuristic Perspective 3D Wireframe Grid */}
      <div className="absolute inset-0 w-full h-full [perspective:1000px] opacity-[0.14]">
        <div 
          className="absolute inset-0 w-full h-[200%] bg-cyber-grid origin-top"
          style={{
            transform: "rotateX(65deg) translateY(-25%)",
            animation: "gridScroll 20s linear infinite",
          }}
        />
      </div>

      {/* 3. LAYER THREE: Slow Rotating Cybernetic HUD Rings */}
      <div className="absolute top-10 left-10 w-44 h-44 rounded-full border border-cyan-500/10 flex items-center justify-center animate-spin" style={{ animationDuration: "50s" }}>
        <div className="w-40 h-40 rounded-full border border-dashed border-purple-500/15" />
        <div className="absolute w-3 h-3 border border-cyan-400/30 rounded-full" style={{ left: "50%", transform: "translateX(-50%)" }} />
      </div>

      <div className="absolute bottom-10 right-10 w-64 h-64 rounded-full border border-pink-500/10 flex items-center justify-center animate-spin" style={{ animationDuration: "80s", animationDirection: "reverse" }}>
        <div className="w-60 h-60 rounded-full border border-dashed border-cyan-500/10" />
        <div className="absolute w-2 h-2 bg-[#FF2D78]/20 rounded-full" />
      </div>

      {/* 4. LAYER FOUR: Subtle Slow-Moving Vertical Light Beams */}
      <div className="absolute top-0 bottom-0 left-[20%] w-[1px] bg-gradient-to-b from-transparent via-cyan-400/10 to-transparent animate-pulse" style={{ animationDuration: "6s" }} />
      <div className="absolute top-0 bottom-0 right-[25%] w-[1px] bg-gradient-to-b from-transparent via-[#FF2D78]/10 to-transparent animate-pulse" style={{ animationDuration: "4s" }} />

      {/* 5. HUD TELEMETRY INFO FOR DECORATIVE DEPTH */}
      <div className="absolute bottom-4 left-6 text-[8px] font-mono text-white/10 select-none hidden md:flex flex-col space-y-0.5">
        <span>OS_LOADER: GR_MATRIX_ONLINE</span>
        <span>LATENCY: 12MS</span>
        <span>PREVIEW_MODE: FRAME_INGRESS</span>
      </div>
    </div>
  );
}
