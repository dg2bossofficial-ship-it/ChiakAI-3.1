import { useState, useEffect, useRef } from "react";

interface LipSyncProps {
  volume: number; // 0 to 1 real-time vocal loudness
  speaking: boolean;
  baseWidth: number;
  baseHeight: number;
  shape: "smile" | "laugh" | "o" | "flat" | "frown";
}

export function useLipSync({ volume, speaking, baseWidth, baseHeight, shape }: LipSyncProps) {
  const [mouthHeight, setMouthHeight] = useState(baseHeight);
  const [mouthWidth, setMouthWidth] = useState(baseWidth);
  const prevHeightRef = useRef(baseHeight);
  const prevWidthRef = useRef(baseWidth);

  useEffect(() => {
    let animationId: number;

    const updateMouth = () => {
      // Calculate target dimensions based on real-time sound amplitude
      let targetHeight = baseHeight;
      let targetWidth = baseWidth;

      if (speaking && volume > 0.02) {
        // Map volume (0.02 to 1.0) to dramatic mouth opens (vowel pronunciation)
        const volumeFactor = Math.min(volume * 3.5, 1.2); // boost small sounds
        
        if (shape === "o") {
          targetHeight = baseHeight + volumeFactor * 24;
          targetWidth = baseWidth - volumeFactor * 6;
        } else if (shape === "laugh" || shape === "smile") {
          targetHeight = baseHeight + volumeFactor * 20;
          targetWidth = baseWidth + volumeFactor * 8;
        } else {
          targetHeight = baseHeight + volumeFactor * 14;
          targetWidth = baseWidth + volumeFactor * 4;
        }
      } else {
        // Standard idle breath fluctuation
        const breathTime = Date.now() * 0.003;
        targetHeight = baseHeight + Math.sin(breathTime) * 0.8;
      }

      // Smooth interpolation (Low-pass filter to make it look organic instead of jittery)
      const smoothingFactor = speaking ? 0.35 : 0.15;
      const currentHeight = prevHeightRef.current + (targetHeight - prevHeightRef.current) * smoothingFactor;
      const currentWidth = prevWidthRef.current + (targetWidth - prevWidthRef.current) * smoothingFactor;

      setMouthHeight(currentHeight);
      setMouthWidth(currentWidth);

      prevHeightRef.current = currentHeight;
      prevWidthRef.current = currentWidth;

      animationId = requestAnimationFrame(updateMouth);
    };

    updateMouth();

    return () => cancelAnimationFrame(animationId);
  }, [volume, speaking, baseWidth, baseHeight, shape]);

  // Generate responsive SVG path for mouth based on the shape and current lip-sync dimensions
  const getMouthPath = () => {
    const w = mouthWidth;
    const h = mouthHeight;
    const hHalf = h / 2;

    switch (shape) {
      case "smile":
        if (h <= 7) {
          // Closed smiling line
          return `M 0,0 Q ${w / 2},${h + 5} ${w},0`;
        } else {
          // Open smiling mouth (showing red interior/tongue)
          return `M 0,0 Q ${w / 2},${h} ${w},0 Z`;
        }
      case "laugh":
        // Big wide open laughing mouth
        return `M 0,-4 Q ${w / 2},${h * 1.2} ${w},-4 Q ${w / 2},${-4 + hHalf} 0,-4 Z`;
      case "o":
        // Rounded circle or vertical oval
        return `M 0,${-hHalf} A ${w/2},${hHalf} 0 1,0 0,${hHalf} A ${w/2},${hHalf} 0 1,0 0,${-hHalf} Z`;
      case "frown":
        // Sad upside-down curved line or sad open mouth
        if (h <= 7) {
          return `M 0,0 Q ${w / 2},${-h - 4} ${w},0`;
        } else {
          return `M 0,0 Q ${w / 2},${-h} ${w},0 Q ${w / 2},2 0,0 Z`;
        }
      case "flat":
      default:
        // Horizontal quiet lip line
        return `M 0,0 L ${w},0 Q ${w / 2},${hHalf} 0,0`;
    }
  };

  return {
    width: mouthWidth,
    height: mouthHeight,
    path: getMouthPath(),
  };
}
