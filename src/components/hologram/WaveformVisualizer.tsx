import { useEffect, useRef } from "react";
import { ChikaState } from "../../types";

interface WaveformVisualizerProps {
  state: ChikaState;
  userVolume: number;
  chikaVolume: number;
  analyser: AnalyserNode | null;
}

export default function WaveformVisualizer({ state, userVolume, chikaVolume, analyser }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let phase = 0;

    // Handle high DPI retina screens
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, width, height);

      // Colors matching state
      let color = "rgba(45, 225, 255, 0.75)"; // Cyan
      let shadowColor = "#2DE1FF";
      let activeVolume = 0;

      if (state === "speaking") {
        color = "rgba(255, 45, 120, 0.8)"; // Pink
        shadowColor = "#FF2D78";
        activeVolume = chikaVolume;
      } else if (state === "listening") {
        color = "rgba(79, 70, 229, 0.85)"; // Purple/Indigo
        shadowColor = "#4F46E5";
        activeVolume = userVolume;
      } else if (state === "connecting") {
        color = "rgba(45, 225, 255, 0.4)";
        shadowColor = "#2DE1FF";
      } else {
        color = "rgba(255, 255, 255, 0.25)";
        shadowColor = "#FFFFFF";
      }

      // Draw background sci-fi grid overlay inside the visualizer box
      ctx.strokeStyle = "rgba(255, 255, 255, 0.02)";
      ctx.lineWidth = 0.5;
      const step = 15;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 1. ACTIVE EQUALIZER SPECTRUM BAR CHART
      if (analyser && state === "speaking") {
        analyser.getByteFrequencyData(dataArray);

        const barWidth = (width / bufferLength) * 1.5;
        let x = 0;

        ctx.shadowBlur = 12;
        ctx.shadowColor = shadowColor;

        for (let i = 0; i < bufferLength; i++) {
          const percent = dataArray[i] / 255;
          const barHeight = percent * (height - 20);

          // Draw dual symmetric sci-fi digital bars (glowing towers)
          const grad = ctx.createLinearGradient(0, height, 0, height - barHeight);
          grad.addColorStop(0, `${shadowColor}10`);
          grad.addColorStop(0.5, `${shadowColor}60`);
          grad.addColorStop(1, shadowColor);

          ctx.fillStyle = grad;
          // Left to Right bar
          ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
          // Symmetric mirror bar
          ctx.fillRect(width - x - barWidth, height - barHeight, barWidth - 2, barHeight);

          x += barWidth;
        }
        ctx.shadowBlur = 0;
      }
      
      // 2. SINUSOIDAL COGNITIVE WAVEFORMS (For Listening / Idle)
      else if (state === "listening" || state === "connected" || state === "connecting" || state === "disconnected") {
        ctx.shadowBlur = 10;
        ctx.shadowColor = shadowColor;
        ctx.lineWidth = 2;

        const wavesCount = state === "listening" ? 3 : 1;
        const baseAmplitude = state === "listening" ? 10 + activeVolume * 30 : 3;
        const speed = state === "listening" ? 0.18 : 0.03;

        for (let j = 0; j < wavesCount; j++) {
          ctx.beginPath();
          ctx.strokeStyle = j === 0 ? color : `${shadowColor}${50 - j * 15}`;
          const amp = baseAmplitude * (1 - j * 0.25);
          const freq = 0.015 + j * 0.005;

          for (let i = 0; i < width; i++) {
            // Apply gaussian multiplier so edges gracefully fade to zero amplitude (looks like a clean capsule node!)
            const edgeMultiplier = Math.sin((i / width) * Math.PI);
            const y = height / 2 + Math.sin(i * freq + phase + j * 1.8) * amp * edgeMultiplier;
            
            if (i === 0) ctx.moveTo(i, y);
            else ctx.lineTo(i, y);
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        phase += speed;
      }

      // 3. FLOATING DIGITAL AUDIO PARTICLES ON PEAKS
      if (activeVolume > 0.15 && Math.random() < 0.3) {
        ctx.save();
        ctx.fillStyle = shadowColor;
        ctx.shadowBlur = 8;
        ctx.shadowColor = shadowColor;
        for (let p = 0; p < 3; p++) {
          const px = Math.random() * width;
          const py = (height / 2) + (Math.random() - 0.5) * (activeVolume * height);
          ctx.beginPath();
          ctx.arc(px, py, Math.random() * 2 + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [state, userVolume, chikaVolume, analyser]);

  return (
    <div className="w-full h-full relative" id="hologram-visualizer-deck">
      <canvas ref={canvasRef} className="w-full h-full block rounded-xl border border-white/5 bg-slate-950/25" />
      {/* Sci-fi bounding corner lines */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-400/50" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyan-400/50" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyan-400/50" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-400/50" />
    </div>
  );
}
