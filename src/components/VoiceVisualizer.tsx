import { useEffect, useRef } from "react";
import { AvatarVisualState } from "../hooks/useAvatarState";

interface VoiceVisualizerProps {
  state: AvatarVisualState;
  userVolume: number;
  chikaVolume: number;
  analyser: AnalyserNode | null;
}

export default function VoiceVisualizer({ state, userVolume, chikaVolume, analyser }: VoiceVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeVolume = state === "speaking" ? chikaVolume : userVolume;

  // Choose theme color for visualizer
  const getColor = () => {
    switch (state) {
      case "speaking":
        return {
          core: "#FF2D78", // Pink
          glow: "rgba(255, 45, 120, 0.4)",
          shadow: "#FF2D78"
        };
      case "thinking":
        return {
          core: "#9333EA", // Purple
          glow: "rgba(147, 51, 234, 0.4)",
          shadow: "#9333EA"
        };
      case "listening":
        return {
          core: "#3B82F6", // Blue
          glow: "rgba(59, 130, 246, 0.4)",
          shadow: "#3B82F6"
        };
      case "connecting":
        return {
          core: "#2DE1FF", // Cyan
          glow: "rgba(45, 225, 255, 0.3)",
          shadow: "#2DE1FF"
        };
      case "disconnected":
      default:
        return {
          core: "rgba(255, 255, 255, 0.15)",
          glow: "rgba(255, 255, 255, 0.05)",
          shadow: "rgba(255, 255, 255, 0.1)"
        };
    }
  };

  const theme = getColor();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = canvas.offsetWidth * window.devicePixelRatio);
    let height = (canvas.height = canvas.offsetHeight * window.devicePixelRatio);
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      height = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      const context = canvas.getContext("2d");
      if (context) {
        context.scale(window.devicePixelRatio, window.devicePixelRatio);
      }
    };
    window.addEventListener("resize", handleResize);

    // Keep smoothed volume to prevent jittery visuals
    let smoothedVolume = 0;
    // Radial offset rotations for futuristic double-rings
    let rotationAngle = 0;
    let fallbackWavePhase = 0;

    // Allocate array buffer for frequency data
    const binCount = analyser ? analyser.frequencyBinCount : 0;
    const dataArray = binCount ? new Uint8Array(binCount) : null;

    const render = () => {
      const displayWidth = canvas.offsetWidth;
      const displayHeight = canvas.offsetHeight;
      
      ctx.clearRect(0, 0, displayWidth, displayHeight);

      // Smooth the active volume
      smoothedVolume += (activeVolume - smoothedVolume) * 0.15;

      const centerX = displayWidth / 2;
      const centerY = displayHeight / 2;
      // Radius perfectly matching Chika's 280px diameter glass container
      const innerRadius = 138; 

      // 1. ADVANCED FREQUENCY SPECTRUM (CIRCULAR EQUALIZER)
      if (analyser && dataArray && state !== "disconnected") {
        analyser.getByteFrequencyData(dataArray);

        const numBars = 120; // 120 radial bars for high fidelity
        const maxBarLength = 35 + smoothedVolume * 45;

        // Draw radial frequency bars
        for (let i = 0; i < numBars; i++) {
          // Use a logarithmic-style spacing to focus on active vocal ranges
          const dataIndex = Math.floor((i / numBars) * (binCount * 0.45));
          const magnitude = dataArray[dataIndex] / 255;
          const barLength = Math.max(1, magnitude * maxBarLength);

          const angle = (i / numBars) * Math.PI * 2 + rotationAngle;

          const startX = centerX + Math.cos(angle) * innerRadius;
          const startY = centerY + Math.sin(angle) * innerRadius;

          const endX = centerX + Math.cos(angle) * (innerRadius + barLength);
          const endY = centerY + Math.sin(angle) * (innerRadius + barLength);

          // Render high tech neon pins
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = theme.core;
          ctx.shadowBlur = magnitude > 0.1 ? 6 : 0;
          ctx.shadowColor = theme.shadow;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      } else {
        // Fallback: Elegant sci-fi breathing wave when idle or disconnected
        fallbackWavePhase += 0.02;
        const numWaves = 4;
        
        for (let j = 0; j < numWaves; j++) {
          const wavePhaseOffset = j * (Math.PI / 2);
          const currentRadius = innerRadius + Math.sin(fallbackWavePhase + wavePhaseOffset) * (3 + smoothedVolume * 8);
          
          ctx.beginPath();
          ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = `${theme.core}${j === 0 ? "50" : "15"}`;
          ctx.shadowBlur = 0;
          ctx.stroke();
        }
      }

      // 2. OUTER FLOATING ELECTRONIC ORBITS
      rotationAngle += 0.003;
      
      // Orbit Ring 1
      ctx.beginPath();
      ctx.arc(centerX, centerY, innerRadius + 10 + smoothedVolume * 8, 0, Math.PI * 2);
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = `${theme.core}15`;
      ctx.setLineDash([12, 45, 5, 25]);
      ctx.stroke();
      ctx.setLineDash([]); // Reset dash

      // Orbit Ring 2 (Reversed)
      ctx.beginPath();
      ctx.arc(centerX, centerY, innerRadius + 22 + smoothedVolume * 15, 0, Math.PI * 2);
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = `${theme.core}10`;
      ctx.setLineDash([30, 80, 15, 50]);
      ctx.stroke();
      ctx.setLineDash([]); // Reset dash

      // Pulsing energy backdrop ring
      if (smoothedVolume > 0.05) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, innerRadius - 4, 0, Math.PI * 2);
        ctx.lineWidth = 2 + smoothedVolume * 4;
        ctx.strokeStyle = `${theme.core}08`;
        ctx.shadowBlur = 15;
        ctx.shadowColor = theme.shadow;
        ctx.stroke();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [state, activeVolume, analyser, theme]);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none flex items-center justify-center z-0" id="voice-visualizer-deck">
      <canvas ref={canvasRef} className="w-[480px] h-[480px] mix-blend-screen" />
    </div>
  );
}
