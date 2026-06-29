import { useState, useEffect } from "react";
import { ChikaState } from "../../types";

export type EmotionType = "idle" | "happy" | "thinking" | "excited" | "sad" | "surprised" | "laughing";

export interface EmotionProfile {
  type: EmotionType;
  eyebrows: {
    leftY: number;
    rightY: number;
    angle: number; // degrees
  };
  eyes: {
    shape: "normal" | "sparkle" | "closed-up" | "closed-down" | "wide";
    size: number; // scale factor
  };
  mouth: {
    shape: "smile" | "laugh" | "o" | "flat" | "frown";
    width: number;
    height: number;
  };
  blush: number; // opacity 0 to 1
  pulseRate: number; // speed multiplier
  expressionColor: string; // neon color of facial elements
}

export const EMOTION_PRESETS: Record<EmotionType, EmotionProfile> = {
  idle: {
    type: "idle",
    eyebrows: { leftY: 0, rightY: 0, angle: 0 },
    eyes: { shape: "normal", size: 1.0 },
    mouth: { shape: "smile", width: 24, height: 6 },
    blush: 0.1,
    pulseRate: 1,
    expressionColor: "#2DE1FF", // Electric Cyan
  },
  happy: {
    type: "happy",
    eyebrows: { leftY: -1, rightY: -1, angle: -5 },
    eyes: { shape: "normal", size: 1.05 },
    mouth: { shape: "smile", width: 28, height: 10 },
    blush: 0.55,
    pulseRate: 1.2,
    expressionColor: "#FF2D78", // Hot Pink
  },
  thinking: {
    type: "thinking",
    eyebrows: { leftY: -3, rightY: -1, angle: 8 },
    eyes: { shape: "normal", size: 0.95 },
    mouth: { shape: "flat", width: 16, height: 2 },
    blush: 0.2,
    pulseRate: 0.8,
    expressionColor: "#A855F7", // Neon Purple
  },
  excited: {
    type: "excited",
    eyebrows: { leftY: -4, rightY: -4, angle: -10 },
    eyes: { shape: "sparkle", size: 1.15 },
    mouth: { shape: "laugh", width: 32, height: 16 },
    blush: 0.8,
    pulseRate: 1.8,
    expressionColor: "#3B82F6", // Laser Blue
  },
  sad: {
    type: "sad",
    eyebrows: { leftY: 1, rightY: 1, angle: 12 },
    eyes: { shape: "closed-down", size: 0.9 },
    mouth: { shape: "frown", width: 20, height: 6 },
    blush: 0.15,
    pulseRate: 0.6,
    expressionColor: "#64748B", // Steel Gray
  },
  surprised: {
    type: "surprised",
    eyebrows: { leftY: -5, rightY: -5, angle: 0 },
    eyes: { shape: "wide", size: 1.2 },
    mouth: { shape: "o", width: 14, height: 14 },
    blush: 0.35,
    pulseRate: 1.5,
    expressionColor: "#F59E0B", // Cyber Amber
  },
  laughing: {
    type: "laughing",
    eyebrows: { leftY: -2, rightY: -2, angle: -3 },
    eyes: { shape: "closed-up", size: 1.0 },
    mouth: { shape: "laugh", width: 34, height: 14 },
    blush: 0.7,
    pulseRate: 1.6,
    expressionColor: "#FF2D78", // Hot Pink
  },
};

export function useEmotionController(chikaState: ChikaState, speakingLoudness: number) {
  const [currentEmotion, setCurrentEmotion] = useState<EmotionType>("idle");

  // Keep track of emotions based on Chika's core voice activity states
  useEffect(() => {
    if (chikaState === "disconnected") {
      setCurrentEmotion("sad");
    } else if (chikaState === "connecting") {
      setCurrentEmotion("thinking");
    } else if (chikaState === "listening") {
      setCurrentEmotion("thinking");
    } else if (chikaState === "connected") {
      setCurrentEmotion("idle");
    } else if (chikaState === "speaking") {
      // While speaking, let's randomly change emotions to mimic real laughter/excitement!
      setCurrentEmotion("happy");
      
      const interval = setInterval(() => {
        // Decide a random speech-compatible emotion
        const speechEmotions: EmotionType[] = ["happy", "excited", "laughing", "idle"];
        const randomEm = speechEmotions[Math.floor(Math.random() * speechEmotions.length)];
        setCurrentEmotion(randomEm);
      }, 3500);

      return () => clearInterval(interval);
    }
  }, [chikaState]);

  // Adjust current emotion dynamically if loudness is extremely high
  useEffect(() => {
    if (chikaState === "speaking" && speakingLoudness > 0.6) {
      setCurrentEmotion("excited");
    }
  }, [speakingLoudness, chikaState]);

  const preset = EMOTION_PRESETS[currentEmotion];

  return {
    emotion: currentEmotion,
    profile: preset,
    setEmotion: setCurrentEmotion,
  };
}
