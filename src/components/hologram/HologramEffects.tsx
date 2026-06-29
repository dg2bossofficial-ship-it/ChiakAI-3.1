import { useEffect, useRef } from "react";
import { motion } from "motion/react";

interface HologramEffectsProps {
  active: boolean;
  colorTheme: {
    glow: string;
    pulse: string;
    accent: string;
  };
}

export default function HologramEffects({ active, colorTheme }: HologramEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    // Particle class for futuristic floating dust
    class Particle {
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      opacity: number;
      color: string;

      constructor() {
        this.x = Math.random() * width;
        this.y = height + Math.random() * 20;
        this.size = Math.random() * 2 + 1;
        this.speedY = -(Math.random() * 1.2 + 0.3);
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.opacity = Math.random() * 0.6 + 0.2;
        // Cyan, pink, or purple matching the theme
        const colors = ["#2DE1FF", "#FF2D78", "#4F46E5", "#A855F7"];
        this.color = colors[Math.floor(Math.random() * colors.length)];
      }

      update() {
        this.y += this.speedY;
        this.x += this.speedX;
        if (this.y < 0) {
          this.y = height;
          this.x = Math.random() * width;
        }
        if (this.x < 0 || this.x > width) {
          this.speedX *= -1;
        }
      }

      draw(context: CanvasRenderingContext2D) {
        context.save();
        context.beginPath();
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.fillStyle = this.color;
        context.shadowBlur = 6;
        context.shadowColor = this.color;
        context.globalAlpha = this.opacity;
        context.fill();
        context.restore();
      }
    }

    const particles: Particle[] = Array.from({ length: 35 }, () => new Particle());

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw faint grid background occasionally
      ctx.strokeStyle = "rgba(45, 225, 255, 0.02)";
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      particles.forEach((p) => {
        p.update();
        p.draw(ctx);
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden rounded-full z-10">
      {/* Canvas for high performance particle rendering */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full mix-blend-screen" />

      {/* Futuristic Scanlines overlay */}
      <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-[0.18]" />

      {/* Cyberpunk Glitch Overlays using Framer Motion */}
      <motion.div
        className="absolute inset-0 bg-[#2DE1FF]/5 mix-blend-color-dodge opacity-0"
        animate={
          active
            ? {
                opacity: [0, 0.2, 0, 0.08, 0, 0.15, 0],
                clipPath: [
                  "inset(0% 0% 0% 0%)",
                  "inset(10% 0% 85% 0%)",
                  "inset(0% 0% 0% 0%)",
                  "inset(60% 0% 35% 0%)",
                  "inset(0% 0% 0% 0%)",
                  "inset(30% 0% 60% 0%)",
                  "inset(0% 0% 0% 0%)",
                ],
              }
            : {}
        }
        transition={{
          repeat: Infinity,
          repeatType: "mirror",
          duration: 5,
          ease: "linear",
          times: [0, 0.02, 0.04, 0.1, 0.12, 0.15, 1],
        }}
      />

      <motion.div
        className="absolute inset-0 bg-[#FF2D78]/5 mix-blend-screen opacity-0"
        animate={
          active
            ? {
                opacity: [0, 0.1, 0, 0.2, 0],
                x: [0, -3, 0, 4, 0],
                y: [0, 2, 0, -2, 0],
              }
            : {}
        }
        transition={{
          repeat: Infinity,
          duration: 3,
          ease: "easeInOut",
          times: [0, 0.05, 0.1, 0.15, 1],
        }}
      />
    </div>
  );
}
