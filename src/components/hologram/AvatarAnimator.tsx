import { useState, useEffect, useRef } from "react";
import { ChikaState } from "../../types";
import { EmotionType } from "./EmotionController";

interface AnimatorProps {
  state: ChikaState;
  emotion: EmotionType;
  userVolume: number;
  chikaVolume: number;
}

export function useAvatarAnimator({ state, emotion, userVolume, chikaVolume }: AnimatorProps) {
  const [yOffset, setYOffset] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const [isBlinking, setIsBlinking] = useState(false);
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });
  const [headTilt, setHeadTilt] = useState(0);
  const [hairSway, setHairSway] = useState(0);
  const [shoulderHeight, setShoulderHeight] = useState(0);

  // 1. Idle breathing and floating movement
  useEffect(() => {
    let animationId: number;
    let startTime = Date.now();

    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000; // seconds

      // Adjust float frequency and amplitude based on Chika's state/emotion
      let floatFreq = 1.2; // Rads/sec
      let floatAmp = 4;    // Pixels
      let tiltAmp = 0.8;   // Degrees
      let scaleAmp = 0.005;

      if (emotion === "excited" || emotion === "laughing") {
        floatFreq = 4.0;
        floatAmp = 8;
        tiltAmp = 2.5;
        scaleAmp = 0.015;
      } else if (state === "speaking") {
        floatFreq = 2.5;
        floatAmp = 6;
        tiltAmp = 1.5;
      } else if (state === "listening") {
        floatFreq = 0.8;
        floatAmp = 2;
        tiltAmp = 0.4;
      }

      // Breathing motion calculations
      const baseSin = Math.sin(elapsed * floatFreq);
      const baseCos = Math.cos(elapsed * floatFreq * 0.85);

      setYOffset(baseSin * floatAmp);
      setRotation(baseCos * tiltAmp);
      setScale(1 + baseSin * scaleAmp);
      setHairSway(Math.sin(elapsed * 1.5) * 2);
      setShoulderHeight(Math.sin(elapsed * floatFreq) * 1.2);

      // Natural eye movement (pupils darting occasionally)
      if (Math.random() < 0.005) {
        // Only look around in idle/thinking states, keep center focus in listening/speaking
        if (state === "connected" || emotion === "thinking") {
          const rx = (Math.random() - 0.5) * 4;
          const ry = (Math.random() - 0.5) * 2;
          setPupilOffset({ x: rx, y: ry });
        } else {
          setPupilOffset({ x: 0, y: 0 });
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(animationId);
  }, [state, emotion]);

  // 2. Scheduled eye blinking mechanism
  useEffect(() => {
    let blinkTimeout: NodeJS.Timeout;

    const scheduleBlink = () => {
      const nextBlinkIn = Math.random() * 3000 + 2000; // 2-5 seconds
      blinkTimeout = setTimeout(() => {
        setIsBlinking(true);

        // Blinking duration
        setTimeout(() => {
          setIsBlinking(false);

          // Occasional quick double-blink for cuteness!
          if (Math.random() < 0.25) {
            setTimeout(() => {
              setIsBlinking(true);
              setTimeout(() => {
                setIsBlinking(false);
              }, 100);
            }, 120);
          }
        }, 120);

        scheduleBlink();
      }, nextBlinkIn);
    };

    scheduleBlink();
    return () => clearTimeout(blinkTimeout);
  }, []);

  // 3. React to vocal volumes for nodding/focusing
  useEffect(() => {
    if (state === "speaking") {
      // Nod head slightly in time with voice volume
      const nod = chikaVolume * 5;
      setYOffset((prev) => prev + nod);
      // Slight scale-up when speaking excitedly
      setScale((prev) => prev + chikaVolume * 0.03);
    } else if (state === "listening") {
      // Focus lean: tilt head slightly to the left (listening ear)
      setHeadTilt(-3 + userVolume * 4);
    } else {
      setHeadTilt(0);
    }
  }, [chikaVolume, userVolume, state]);

  return {
    yOffset,
    rotation: rotation + headTilt,
    scale,
    isBlinking,
    pupilOffset,
    hairSway,
    shoulderHeight,
  };
}
