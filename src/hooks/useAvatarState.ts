import { useState, useEffect, useRef } from "react";
import { ChikaState } from "../types";

export type AvatarVisualState = "disconnected" | "connecting" | "connected" | "listening" | "thinking" | "speaking";

interface UseAvatarStateProps {
  chikaState: ChikaState;
  userVolume: number;
  chikaVolume: number;
}

export function useAvatarState({ chikaState, userVolume, chikaVolume }: UseAvatarStateProps): AvatarVisualState {
  const [visualState, setVisualState] = useState<AvatarVisualState>("disconnected");
  const [isWaitingForResponse, setIsWaitingForResponse] = useState(false);
  const userSpeakingRef = useRef(false);
  const quietTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Reset waiting if we disconnect or connect
    if (chikaState === "disconnected" || chikaState === "connecting") {
      setIsWaitingForResponse(false);
      userSpeakingRef.current = false;
      if (quietTimeoutRef.current) {
        clearTimeout(quietTimeoutRef.current);
        quietTimeoutRef.current = null;
      }
      setVisualState(chikaState);
      return;
    }

    if (chikaState === "speaking") {
      setIsWaitingForResponse(false);
      userSpeakingRef.current = false;
      if (quietTimeoutRef.current) {
        clearTimeout(quietTimeoutRef.current);
        quietTimeoutRef.current = null;
      }
      setVisualState("speaking");
      return;
    }

    // Now, we are in "listening" or "connected" state
    // Let's analyze user's mic volume to detect if they are speaking and then switch to thinking
    if (userVolume > 0.05) {
      userSpeakingRef.current = true;
      setIsWaitingForResponse(false);
      setVisualState("listening");

      // Clear any quiet countdown
      if (quietTimeoutRef.current) {
        clearTimeout(quietTimeoutRef.current);
        quietTimeoutRef.current = null;
      }
    } else {
      // If user was speaking, and now they stopped, start a timeout to transition to "thinking"
      if (userSpeakingRef.current && !quietTimeoutRef.current) {
        quietTimeoutRef.current = setTimeout(() => {
          userSpeakingRef.current = false;
          setIsWaitingForResponse(true);
          setVisualState("thinking");
          quietTimeoutRef.current = null;
        }, 1200); // 1.2 seconds of silence after speaking triggers "thinking"
      }
    }

    // Default fallback visual states
    if (!userSpeakingRef.current && !isWaitingForResponse) {
      if (chikaState === "connected") {
        setVisualState("connected");
      } else {
        setVisualState("connected"); // Treat listening-idle as "connected" when silent
      }
    }
  }, [chikaState, userVolume, isWaitingForResponse]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (quietTimeoutRef.current) {
        clearTimeout(quietTimeoutRef.current);
      }
    };
  }, []);

  return visualState;
}
