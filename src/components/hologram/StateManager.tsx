import React, { createContext, useContext, useState, useRef, useEffect } from "react";
import { ChikaState } from "../../types";

interface HologramStateContextType {
  chikaState: ChikaState;
  setChikaState: (s: ChikaState) => void;
  userVolume: number;
  setUserVolume: (v: number) => void;
  chikaVolume: number;
  setChikaVolume: (v: number) => void;
  isMuted: boolean;
  setIsMuted: (m: boolean) => void;
  errorMessage: string | null;
  setErrorMessage: (msg: string | null) => void;
  isConnected: boolean;
  setIsConnected: (c: boolean) => void;
  chikaAnalyser: AnalyserNode | null;
  setChikaAnalyser: (analyser: AnalyserNode | null) => void;
}

const HologramStateContext = createContext<HologramStateContextType | undefined>(undefined);

export function HologramStateProvider({ children }: { children: React.ReactNode }) {
  const [chikaState, setChikaState] = useState<ChikaState>("disconnected");
  const [userVolume, setUserVolume] = useState(0);
  const [chikaVolume, setChikaVolume] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [chikaAnalyser, setChikaAnalyser] = useState<AnalyserNode | null>(null);

  // Sync isConnected with chikaState
  useEffect(() => {
    if (chikaState === "disconnected") {
      setIsConnected(false);
      setChikaVolume(0);
      setUserVolume(0);
    } else {
      setIsConnected(true);
    }
  }, [chikaState]);

  return (
    <HologramStateContext.Provider
      value={{
        chikaState,
        setChikaState,
        userVolume,
        setUserVolume,
        chikaVolume,
        setChikaVolume,
        isMuted,
        setIsMuted,
        errorMessage,
        setErrorMessage,
        isConnected,
        setIsConnected,
        chikaAnalyser,
        setChikaAnalyser,
      }}
    >
      {children}
    </HologramStateContext.Provider>
  );
}

export function useHologramState() {
  const context = useContext(HologramStateContext);
  if (!context) {
    throw new Error("useHologramState must be used within a HologramStateProvider");
  }
  return context;
}
