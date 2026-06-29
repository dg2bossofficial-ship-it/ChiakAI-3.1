import { useAvatarState } from "../hooks/useAvatarState";
import AvatarPlayer from "./AvatarPlayer";
import VoiceVisualizer from "./VoiceVisualizer";
import StatusIndicator from "./StatusIndicator";
import { ChikaState } from "../types";

interface ChikaAvatarProps {
  state: ChikaState;
  userVolume: number; // float from 0 to 1 representing mic loudness
  chikaVolume: number; // float from 0 to 1 representing companion speaking loudness
  analyser: AnalyserNode | null;
  username?: string;
}

export default function ChikaAvatar({ state, userVolume, chikaVolume, analyser, username }: ChikaAvatarProps) {
  // Translate the basic Gemini live state into a rich visual state (disconnected, thinking, etc.)
  const avatarState = useAvatarState({ chikaState: state, userVolume, chikaVolume });

  return (
    <div className="w-full flex flex-col items-center justify-center relative space-y-6" id="chika-avatar-wrapper">
      <div className="relative w-full max-w-md aspect-square flex items-center justify-center">
        {/* Dynamic surrounding voice wave glow rings */}
        <VoiceVisualizer state={avatarState} userVolume={userVolume} chikaVolume={chikaVolume} analyser={analyser} />
        
        {/* Living, preloaded holographic companion videos player */}
        <AvatarPlayer state={avatarState} userVolume={userVolume} chikaVolume={chikaVolume} username={username} />
      </div>

      {/* Cybernetic telemetry state display indicator */}
      <StatusIndicator state={avatarState} />
    </div>
  );
}
