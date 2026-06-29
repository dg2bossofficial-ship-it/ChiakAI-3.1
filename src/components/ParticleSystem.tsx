import { useEffect, useRef } from "react";

interface ParticleSystemProps {
  active: boolean;
  color: string;
}

export default function ParticleSystem({ active, color }: ParticleSystemProps) {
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

    class Particle {
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      opacity: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = height + Math.random() * 40;
        this.size = Math.random() * 2.5 + 1;
        this.speedY = -(Math.random() * 1.5 + 0.5);
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.7 + 0.1;
      }

      update() {
        this.y += this.speedY;
        this.x += this.speedX;

        if (this.y < 0) {
          this.y = height + Math.random() * 20;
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
        context.fillStyle = color;
        context.shadowBlur = 8;
        context.shadowColor = color;
        context.globalAlpha = this.opacity;
        context.fill();
        context.restore();
      }
    }

    const particles: Particle[] = Array.from({ length: 40 }, () => new Particle());

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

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
  }, [active, color]);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-10">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full mix-blend-screen" />
    </div>
  );
}
