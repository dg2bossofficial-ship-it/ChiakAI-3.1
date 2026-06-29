import { useState, useEffect, useRef, useCallback, FormEvent } from "react";
import ChikaAvatar from "./components/ChikaAvatar";
import Background from "./components/Background";
import MicButton from "./components/MicButton";
import { useAvatarState } from "./hooks/useAvatarState";
import { ChikaState, RecentAction, WsMessage, Memory } from "./types";
import { float32ToPcm16, base64ToFloat32, arrayBufferToBase64 } from "./utils/audioHelper";
import { GoogleDrivePortal } from "./components/GoogleDrivePortal";
import { getAccessToken } from "./utils/firebaseAuth";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Globe,
  Search,
  Youtube,
  MapPin,
  Clipboard,
  Clock,
  CloudSun,
  Cloud,
  Terminal,
  Compass,
  Sparkles,
  VolumeX,
  Volume2,
  HelpCircle,
  Brain,
  Trash2,
  Plus,
  Tag,
  X,
  Download
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [chikaState, setChikaState] = useState<ChikaState>("disconnected");
  const [isMuted, setIsMuted] = useState(false);
  const [userVolume, setUserVolume] = useState(0);
  const [chikaVolume, setChikaVolume] = useState(0);
  const [recentActions, setRecentActions] = useState<RecentAction[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // States for floating HUD drawers
  const [isPromptsOpen, setIsPromptsOpen] = useState(false);
  const [isMemoriesOpen, setIsMemoriesOpen] = useState(false);
  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [isDriveOpen, setIsDriveOpen] = useState(false);

  // Compute rich holographic visual state of the Chika Avatar
  const avatarVisualState = useAvatarState({ chikaState, userVolume, chikaVolume });

  // Chika's Brain Memory states
  const [memories, setMemories] = useState<Memory[]>([]);
  const [activeTab, setActiveTab] = useState<"brain" | "actions">("brain");
  const [isAddingMemory, setIsAddingMemory] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newCategory, setNewCategory] = useState("Preferences");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");

  // User's name from memory
  const userNicknameMemory = memories.find((m) => m.key.toLowerCase() === "user_nickname");
  const username = userNicknameMemory ? userNicknameMemory.value : "Divyansh";

  // Fetch memories from server on mount
  useEffect(() => {
    fetch("/api/memories")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setMemories(data);
        }
      })
      .catch((err) => console.error("Error loading memories:", err));
  }, []);

  // Refs for Web Audio API and WebSockets
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const playAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorNodeRef = useRef<ScriptProcessorNode | null>(null);
  const chikaAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const scheduledSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Track the connection status
  const isConnected = chikaState !== "disconnected";

  // Formatter for action details
  const getActionDetail = (name: string, args: Record<string, any>, result?: any) => {
    switch (name) {
      case "openWebsite":
        return `Opened URL in new tab: "${args.url}"`;
      case "searchWeb":
        return `Web Search completed for "${args.query}" -> ${result?.summary || "Fetched raw text content."}`;
      case "openYouTube":
        return `Launched YouTube search page for: "${args.searchQuery}"`;
      case "openGoogleMaps":
        return `Opened Google Maps tab for location: "${args.location}"`;
      case "copyToClipboard":
        return `Copied content to clipboard: "${args.text.substring(0, 30)}..."`;
      case "getTime":
        return `Provided local system time: ${result?.time || new Date().toLocaleTimeString()}`;
      case "getWeather":
        return `Retrieved weather forecast for "${args.location}": ${result?.weather || "Cloudy"}`;
      case "launchApplication":
        return `Launched app: "${args.appName}"`;
      default:
        return `Executed function "${name}" successfully.`;
    }
  };

  // Close connections cleanly
  const disconnectChika = useCallback(() => {
    setChikaState("disconnected");
    setUserVolume(0);
    setChikaVolume(0);

    // Stop and clear all voice sources
    scheduledSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch (e) {}
    });
    scheduledSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    // Close WebSocket
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    // Stop Microphone streams
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    // Stop Audio Processors
    if (processorNodeRef.current) {
      processorNodeRef.current.disconnect();
      processorNodeRef.current = null;
    }

    if (inputAudioCtxRef.current && inputAudioCtxRef.current.state !== "closed") {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }

    if (playAudioCtxRef.current && playAudioCtxRef.current.state !== "closed") {
      playAudioCtxRef.current.close();
      playAudioCtxRef.current = null;
    }
  }, []);

  // Connect to Chika Voice Server
  const connectChika = async () => {
    try {
      setErrorMessage(null);
      setChikaState("connecting");

      // 1. Establish Audio Context for Playback (24kHz sampling format matching Chika)
      const playCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      playAudioCtxRef.current = playCtx;

      // Setup analyser for voice visualization
      const analyser = playCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.connect(playCtx.destination);
      chikaAnalyserRef.current = analyser;

      // 2. Request user microphone
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = micStream;

      // Initialize mic audio capture context (16kHz standard sampleRate for Gemini PCM input)
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;

      const micSource = inputCtx.createMediaStreamSource(micStream);
      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      processorNodeRef.current = processor;

      // Capture mic PCM audio blocks in real-time
      processor.onaudioprocess = (e) => {
        // Prevent sending audio if muted
        if (isMuted) {
          setUserVolume(0);
          return;
        }

        const inputChannel = e.inputBuffer.getChannelData(0);

        // 1. Calculate user loudness for avatar feedback
        let sum = 0;
        for (let i = 0; i < inputChannel.length; i++) {
          sum += inputChannel[i] * inputChannel[i];
        }
        const rms = Math.sqrt(sum / inputChannel.length);
        setUserVolume(Math.min(1, rms * 4)); // Amplify slightly for interactive visualization

        // 2. Encode to 16-bit PCM and send
        const pcm16 = float32ToPcm16(inputChannel);
        const base64Audio = arrayBufferToBase64(pcm16);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ audio: base64Audio }));
        }
      };

      micSource.connect(processor);
      processor.connect(inputCtx.destination);

      // 3. Connect WebSocket to full-stack proxy
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/api/ws/live`;
      console.log("Connecting WebSocket to", wsUrl);

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        try {
          const token = await getAccessToken();
          if (token) {
            console.log("Sending Google Drive access token to Chika WebSocket");
            ws.send(JSON.stringify({ type: "setDriveToken", token }));
          }
        } catch (err) {
          console.error("Error setting drive token on WS open:", err);
        }
      };

      ws.onmessage = async (event) => {
        try {
          const msg: WsMessage = JSON.parse(event.data);

          if (msg.type === "status") {
            if (msg.status) {
              setChikaState(msg.status);
            }
          } else if (msg.type === "memoriesUpdated" && msg.memories) {
            setMemories(msg.memories);
          } else if (msg.type === "error") {
            setErrorMessage(msg.message || "An unknown session error occurred.");
            disconnectChika();
          } else if (msg.type === "interrupted") {
            // Immediately stop scheduled audio playback
            scheduledSourcesRef.current.forEach((src) => {
              try {
                src.stop();
              } catch (e) {}
            });
            scheduledSourcesRef.current = [];
            nextStartTimeRef.current = 0;
            setChikaVolume(0);
            setChikaState("listening");
          } else if (msg.type === "audio" && msg.audio) {
            setChikaState("speaking");

            // Convert raw PCM block back to float
            const float32Data = base64ToFloat32(msg.audio);

            // Create AudioBuffer
            const audioBuffer = playCtx.createBuffer(1, float32Data.length, 24000);
            audioBuffer.getChannelData(0).set(float32Data);

            // Create BufferSource
            const source = playCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(analyser);

            const now = playCtx.currentTime;
            if (nextStartTimeRef.current < now) {
              nextStartTimeRef.current = now;
            }

            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;

            // Track reference to support interruption stops
            scheduledSourcesRef.current.push(source);

            // Clean up old source nodes from our tracking array once they finish playing
            source.onended = () => {
              scheduledSourcesRef.current = scheduledSourcesRef.current.filter((s) => s !== source);
              if (scheduledSourcesRef.current.length === 0) {
                setChikaState("listening");
                setChikaVolume(0);
              }
            };
          } else if (msg.type === "toolCall" && msg.name) {
            const { name, args, result } = msg;

            // Process browser action execution
            try {
              if (name === "openWebsite") {
                window.open(args.url, "_blank");
              } else if (name === "openYouTube") {
                window.open(
                  `https://www.youtube.com/results?search_query=${encodeURIComponent(args.searchQuery)}`,
                  "_blank"
                );
              } else if (name === "openGoogleMaps") {
                window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(args.location)}`, "_blank");
              } else if (name === "copyToClipboard") {
                await navigator.clipboard.writeText(args.text);
              } else if (name === "launchApplication") {
                const appUrls: Record<string, string> = {
                  spotify: "https://open.spotify.com",
                  discord: "https://discord.com",
                  slack: "https://slack.com",
                  gmail: "https://mail.google.com",
                  github: "https://github.com",
                };
                const url =
                  appUrls[args.appName.toLowerCase()] ||
                  `https://www.google.com/search?q=${encodeURIComponent(args.appName)}`;
                window.open(url, "_blank");
              }
            } catch (err) {
              console.error("Failed to run browser-side action for tool:", name, err);
            }

            // Append to screen logs
            const actionInfo: RecentAction = {
              id: Math.random().toString(36).substring(2, 9),
              timestamp: new Date().toLocaleTimeString(),
              type: name,
              detail: getActionDetail(name, args, result),
            };
            setRecentActions((prev) => [actionInfo, ...prev].slice(0, 5));
          }
        } catch (err) {
          console.error("Error processing websocket payload:", err);
        }
      };

      ws.onclose = () => {
        disconnectChika();
      };

      ws.onerror = (e) => {
        console.error("WS client error:", e);
        setErrorMessage("Could not connect to voice proxy server.");
        disconnectChika();
      };
    } catch (err: any) {
      console.error("Mic/WS init failed:", err);
      setErrorMessage(`Setup Failed: ${err.message || "Please allow mic access"}`);
      setChikaState("disconnected");
    }
  };

  // Lightweight volume tracker for Chika's speaking volume
  useEffect(() => {
    let animationFrameId: number;
    const analyser = chikaAnalyserRef.current;
    
    const updateVolume = () => {
      if (analyser && chikaState === "speaking") {
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);
        
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        setChikaVolume(avg / 128); // normalize roughly
      } else {
        setChikaVolume(0);
      }
      
      animationFrameId = requestAnimationFrame(updateVolume);
    };

    updateVolume();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [chikaState]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      disconnectChika();
    };
  }, [disconnectChika]);

  // Handle suggested prompt clicks (speak simulated block)
  const handlePromptClick = (text: string) => {
    if (chikaState === "disconnected") {
      connectChika().then(() => {
        // Wait a brief delay for WS to establish then alert user
        setTimeout(() => {
          alert(`Chika is ready! Ask her directly by saying: "${text}"`);
        }, 800);
      });
    } else {
      alert(`Go ahead and speak out loud: "${text}"! Chika will hear you instantly.`);
    }
  };

  // Trigger Chika to read and analyze a specific Google Drive file
  const handleAskChikaAboutFile = async (fileName: string, fileId: string) => {
    setIsDriveOpen(false);
    const textPrompt = `Read and summarize my Google Drive file named "${fileName}" (file ID: ${fileId}) and tell me what it's about!`;

    if (chikaState === "disconnected") {
      await connectChika();
      // Wait a bit for connection and token handshake to complete
      setTimeout(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "textInput", text: textPrompt }));
        }
      }, 1500);
    } else {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "textInput", text: textPrompt }));
      }
    }
  };

  // Manually add memory
  const handleAddMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim()) return;

    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: newKey.trim(),
          value: newValue.trim(),
          category: newCategory,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Reload memories list
        const updated = await fetch("/api/memories").then((r) => r.json());
        if (Array.isArray(updated)) {
          setMemories(updated);
        }
        setNewKey("");
        setNewValue("");
        setIsAddingMemory(false);
      }
    } catch (err) {
      console.error("Error adding memory manually:", err);
    }
  };

  // Manually delete memory
  const handleDeleteMemory = async (key: string) => {
    try {
      const res = await fetch(`/api/memories/${encodeURIComponent(key)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setMemories((prev) => prev.filter((m) => m.key !== key));
      }
    } catch (err) {
      console.error("Error deleting memory:", err);
    }
  };

  // Download memories.json
  const downloadMemories = async () => {
    try {
      const response = await fetch("/api/memories/download");
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "memories.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading memories from API, using fallback:", err);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(memories, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "memories.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-[#030308] text-white flex flex-col font-sans relative overflow-hidden"
      id="main-applet-root"
    >
      {/* Living Hologram Cybernetic Background */}
      <Background />

      {/* Modern Header Navigation */}
      <header className="w-full h-16 px-6 flex items-center justify-between border-b border-white/10 bg-white/5 backdrop-blur-2xl relative z-30">
        <div className="flex items-center space-x-3">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF2D78] shadow-[0_0_10px_#FF2D78] animate-pulse" />
          <span className="text-xs font-semibold tracking-[0.25em] uppercase text-white/90">Chika Hologram v3.5</span>
        </div>

        {/* Floating HUD navigation buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setIsPromptsOpen(true);
              setIsMemoriesOpen(false);
              setIsLogsOpen(false);
            }}
            className="p-2 px-3.5 rounded-xl hover:bg-white/10 border border-white/5 bg-white/[0.02] text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center space-x-2 cursor-pointer"
            title="Interactive suggested commands guide"
          >
            <Compass className="w-3.5 h-3.5 text-[#FF2D78]" />
            <span className="hidden sm:inline">Commands</span>
          </button>

          <button
            onClick={() => {
              setIsMemoriesOpen(true);
              setIsPromptsOpen(false);
              setIsLogsOpen(false);
            }}
            className="p-2 px-3.5 rounded-xl hover:bg-white/10 border border-white/5 bg-white/[0.02] text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center space-x-2 cursor-pointer"
            title="View and edit Chika's Long-Term Memories"
          >
            <Brain className="w-3.5 h-3.5 text-[#FF2D78]" />
            <span className="hidden sm:inline">Memory Bank</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#FF2D78]/20 text-[#FF2D78] font-mono font-bold">
              {memories.length}
            </span>
          </button>

          <button
            onClick={() => {
              setIsLogsOpen(true);
              setIsPromptsOpen(false);
              setIsMemoriesOpen(false);
            }}
            className="p-2 px-3.5 rounded-xl hover:bg-white/10 border border-white/5 bg-white/[0.02] text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center space-x-2 cursor-pointer"
            title="View browser-side actions called by Chika"
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Actions</span>
            {recentActions.length > 0 && (
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 font-mono font-bold">
                {recentActions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setIsDriveOpen(true);
              setIsPromptsOpen(false);
              setIsMemoriesOpen(false);
              setIsLogsOpen(false);
            }}
            className="p-2 px-3.5 rounded-xl hover:bg-white/10 border border-white/5 bg-white/[0.02] text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center space-x-2 cursor-pointer bg-gradient-to-r hover:from-cyan-500/10 hover:to-blue-500/10"
            title="Access your Google Drive files"
          >
            <Cloud className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Google Drive</span>
          </button>

          <div className="w-[1px] h-5 bg-white/10 mx-1" />

          <button
            onClick={() => setIsHelpOpen(!isHelpOpen)}
            className="p-2 rounded-xl hover:bg-white/10 border border-white/5 bg-white/[0.02] transition-all text-slate-400 hover:text-white cursor-pointer"
            title="About Chika"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Companion Layout */}
      <main className="flex-1 w-full max-w-4xl mx-auto p-4 md:p-6 flex flex-col items-center justify-center space-y-6 relative z-10" id="companion-main-layout">
        
        {/* Main Voice Display Area */}
        <div className="flex-1 w-full flex flex-col items-center justify-center relative min-h-[380px]" id="companion-voice-display-area">
          <ChikaAvatar 
            state={chikaState} 
            userVolume={userVolume} 
            chikaVolume={chikaVolume} 
            analyser={chikaAnalyserRef.current}
            username={username} 
          />

          {/* Error banners floating over display */}
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 right-4 p-3.5 rounded-2xl bg-red-950/70 border border-red-500/30 text-xs text-red-200 flex items-center space-x-2 backdrop-blur-md z-30 max-w-md mx-auto"
              >
                <span className="font-semibold">⚠️ Connection Issue:</span>
                <span className="flex-1">{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Unified Action Call & Connection Deck - Positioned slightly higher for view-port safety */}
        <div className="w-full max-w-sm bg-[#04060f]/40 border border-white/5 rounded-[28px] p-4 flex flex-col items-center space-y-3 relative z-20 backdrop-blur-md animate-fadeIn mt-2 shadow-[0_15px_35px_rgba(0,0,0,0.5)]" id="companion-mic-deck">
          <div className="flex items-center justify-center space-x-6 w-full">
            {/* If connected, show secondary Hang up button on the left */}
            {isConnected && (
              <button
                onClick={disconnectChika}
                className="p-3 rounded-full bg-red-950/30 border border-red-500/20 hover:border-red-500/50 text-red-400 hover:text-white transition-all cursor-pointer shadow-lg"
                title="Hang Up Chika"
              >
                <PhoneOff className="w-4.5 h-4.5" />
              </button>
            )}

            {/* Central Glowing Mic Control */}
            <MicButton
              state={avatarVisualState}
              isMuted={isMuted}
              onClick={isConnected ? () => setIsMuted(!isMuted) : connectChika}
              disabled={chikaState === "connecting"}
            />

            {/* If connected, show secondary Mute status indicator/button on the right */}
            {isConnected && (
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`p-3 rounded-full border transition-all cursor-pointer shadow-lg ${
                  isMuted
                    ? "bg-red-950/30 border-red-500/30 text-red-400"
                    : "bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                }`}
                title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
              >
                {isMuted ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
              </button>
            )}
          </div>

          {/* Hint subtitle */}
          <span className="text-white/40 text-[10px] font-mono text-center select-none leading-relaxed px-2">
            {isConnected
              ? isMuted
                ? "Microphone muted. Tap the mic icon to talk with Chika."
                : "Chika can hear you. Start speaking naturally!"
              : "Tap the glowing core to establish low-latency live audio link."}
          </span>
        </div>
      </main>

      {/* 1. SLIDE-OUT INTERACTIVE PROMPTS DRAWER */}
      <AnimatePresence>
        {isPromptsOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto"
              onClick={() => setIsPromptsOpen(false)}
            />
            
            {/* Drawer body */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 190 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-[#04060f]/95 border-l border-white/10 p-6 shadow-2xl flex flex-col backdrop-blur-2xl pointer-events-auto h-full"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <Compass className="w-5 h-5 text-[#FF2D78]" />
                  <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-200">Interactive Prompts</h2>
                </div>
                <button
                  onClick={() => setIsPromptsOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
                Chika responds to voice commands dynamically. Tap a prompt below to see how it works:
              </p>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {suggestedPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      handlePromptClick(prompt.phrase);
                      setIsPromptsOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-white/15 transition-all group flex items-start space-x-3 text-xs cursor-pointer"
                  >
                    <span className="mt-0.5 p-1.5 rounded-lg bg-[#FF2D78]/10 text-[#FF2D78] border border-[#FF2D78]/20 group-hover:scale-105 transition-transform">
                      {prompt.icon}
                    </span>
                    <div>
                      <div className="font-semibold text-slate-200 group-hover:text-white">{prompt.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 italic">"{prompt.phrase}"</div>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. SLIDE-OUT MEMORY BANK DRAWER */}
      <AnimatePresence>
        {isMemoriesOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto"
              onClick={() => setIsMemoriesOpen(false)}
            />
            
            {/* Drawer body */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 190 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-[#04060f]/95 border-l border-white/10 p-6 shadow-2xl flex flex-col backdrop-blur-2xl pointer-events-auto h-full"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <Brain className="w-5 h-5 text-[#FF2D78]" />
                  <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-200">Memory Bank</h2>
                </div>
                <button
                  onClick={() => setIsMemoriesOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 flex flex-col space-y-4 h-full overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-widest uppercase text-slate-500">
                    Long-Term Facts ({memories.length})
                  </span>
                  
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={downloadMemories}
                      className="p-1 px-2.5 rounded-lg bg-slate-900/50 hover:bg-slate-800 text-slate-300 border border-white/10 text-[10px] font-semibold flex items-center space-x-1 transition-all cursor-pointer"
                      title="Download memories.json"
                    >
                      <Download className="w-2.5 h-2.5" />
                      <span>Export</span>
                    </button>

                    <button
                      onClick={() => setIsAddingMemory(!isAddingMemory)}
                      className="p-1 px-2.5 rounded-lg bg-[#FF2D78]/10 hover:bg-[#FF2D78]/25 text-[#FF2D78] border border-[#FF2D78]/20 text-[10px] font-semibold flex items-center space-x-1 transition-all cursor-pointer"
                    >
                      {isAddingMemory ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                      <span>{isAddingMemory ? "Cancel" : "Add Fact"}</span>
                    </button>
                  </div>
                </div>

                {/* Form to manually append memory */}
                <AnimatePresence>
                  {isAddingMemory && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleAddMemory}
                      className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5 overflow-hidden"
                    >
                      <div>
                        <label className="block text-[9px] text-slate-400 font-mono mb-1 uppercase">Memory Key (Snake Case)</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. favorite_color"
                          value={newKey}
                          onChange={(e) => setNewKey(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                          className="w-full text-xs bg-slate-950/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#FF2D78]/50"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] text-slate-400 font-mono mb-1 uppercase">Specific Value</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Lavender purple"
                          value={newValue}
                          onChange={(e) => setNewValue(e.target.value)}
                          className="w-full text-xs bg-slate-950/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#FF2D78]/50"
                        />
                      </div>

                      <div className="flex space-x-2">
                        <div className="flex-1">
                          <label className="block text-[9px] text-slate-400 font-mono mb-1 uppercase">Category</label>
                          <select
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            className="w-full text-xs bg-slate-950 border border-white/15 rounded-xl px-2 py-1.5 text-white focus:outline-none focus:border-[#FF2D78]/50"
                          >
                            <option value="Preferences">Preferences</option>
                            <option value="Hobbies">Hobbies</option>
                            <option value="Projects">Projects</option>
                            <option value="Life Events">Life Events</option>
                            <option value="Dislikes">Dislikes</option>
                            <option value="General">General</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="self-end py-1.5 px-4 bg-gradient-to-r from-[#FF2D78] to-[#D4145A] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-all cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Categories filtering bar */}
                <div className="flex items-center space-x-1 overflow-x-auto pb-1.5 border-b border-white/5 scrollbar-none">
                  {["All", "Preferences", "Hobbies", "Projects", "Life Events", "Dislikes"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[9px] font-medium border whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategoryFilter === cat
                          ? "bg-white/10 text-white border-white/20"
                          : "bg-transparent text-slate-500 border-transparent hover:text-slate-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Stored Memories List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {memories.filter(m => selectedCategoryFilter === "All" || m.category === selectedCategoryFilter).length === 0 ? (
                    <div className="h-44 border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-4">
                      <Brain className="w-7 h-7 text-[#FF2D78]/30 mb-2 animate-pulse" />
                      <div className="text-xs text-slate-400 font-semibold">No memories found</div>
                      <p className="text-[10px] text-slate-500 leading-relaxed max-w-[150px] mt-1 font-mono">
                        Tell Chika "Remember my name is..." or save one manually above!
                      </p>
                    </div>
                  ) : (
                    memories
                      .filter(m => selectedCategoryFilter === "All" || m.category === selectedCategoryFilter)
                      .map((memory) => (
                        <div
                          key={memory.key}
                          className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col space-y-1 relative group hover:bg-white/[0.04] transition-all"
                        >
                          {/* Trash Delete button */}
                          <button
                            onClick={() => handleDeleteMemory(memory.key)}
                            className="absolute top-2.5 right-2.5 p-1 rounded-lg hover:bg-red-500/15 hover:text-red-400 text-slate-600 transition-all cursor-pointer"
                            title={`Erase memory: ${memory.key}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-[9px] text-slate-400 font-semibold bg-white/5 px-1.5 py-0.5 rounded">
                              {memory.category}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-slate-200 mt-1 flex items-center space-x-1">
                            <span className="text-slate-400 font-mono font-medium text-[11px] select-all">
                              {memory.key}
                            </span>
                          </div>

                          <div className="text-[#FF2D78] font-sans text-xs leading-relaxed font-semibold pr-6 break-words">
                            {memory.value}
                          </div>

                          <span className="text-[8px] text-slate-600 font-mono">
                            Added: {new Date(memory.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                      ))
                  )}
                </div>
                
                <div className="text-[10px] text-slate-500 leading-relaxed text-center italic select-none">
                  Chika persists these memories to personalize your voice sessions.
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. SLIDE-OUT ACTIONS LOG DRAWER */}
      <AnimatePresence>
        {isLogsOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
            {/* Backdrop blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto"
              onClick={() => setIsLogsOpen(false)}
            />
            
            {/* Drawer body */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 190 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-[#04060f]/95 border-l border-white/10 p-6 shadow-2xl flex flex-col backdrop-blur-2xl pointer-events-auto h-full"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-200">Actions Log</h2>
                </div>
                <button
                  onClick={() => setIsLogsOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 flex flex-col space-y-3 h-full overflow-hidden">
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Real-time feed of visual tool functions called by Chika on your browser screen:
                </p>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {recentActions.length === 0 ? (
                    <div className="h-44 border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-4">
                      <Sparkles className="w-7 h-7 text-cyan-500/40 mb-2 animate-pulse" />
                      <div className="text-xs text-slate-400 font-semibold">No screen actions triggered yet</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-1 leading-relaxed max-w-[180px]">
                        Say "Open Spotify" or "Search the Web" to execute browser automation!
                      </div>
                    </div>
                  ) : (
                    recentActions.map((action) => (
                      <div
                        key={action.id}
                        className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-xs flex flex-col space-y-1.5 animate-fadeIn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] text-[#2DE1FF] font-bold bg-[#2DE1FF]/10 px-1.5 py-0.5 rounded border border-[#2DE1FF]/20 uppercase">
                            {action.type}
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono">{action.timestamp}</span>
                        </div>
                        <div className="text-slate-300 leading-relaxed font-sans text-[11px] break-words">
                          {action.detail}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <GoogleDrivePortal
        isOpen={isDriveOpen}
        onClose={() => setIsDriveOpen(false)}
        onAskChikaAboutFile={handleAskChikaAboutFile}
      />

      {/* Slide-out Help Overlay Panel */}
      <AnimatePresence>
        {isHelpOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50"
            onClick={() => setIsHelpOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="glass-card max-w-lg w-full p-6 rounded-3xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold mb-3 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-[#FF2D78]" />
                <span>About Chika Hologram Companion</span>
              </h3>
              
              <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans">
                <p>
                  Chika is a high-fidelity emotional intelligence companion built using the modern **Gemini 2.0 Live API** and **Web Audio API**. This app establishes a bidirectional voice stream bypassing standard text buffers.
                </p>

                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                  <h4 className="font-semibold text-slate-200">How it works:</h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-400 pl-1">
                    <li>Your browser downsamples microphone input to 16kHz raw PCM.</li>
                    <li>Audio chunks are streamed to the backend and over the Live WebSocket session.</li>
                    <li>Chika evaluates instructions and fires real-time function triggers.</li>
                    <li>Chika streams expressive 24kHz female voice outputs.</li>
                    <li>Browser schedules precise overlapping audio buffers for glitch-free playback.</li>
                  </ul>
                </div>

                <div className="p-3 bg-[#FF2D78]/10 border border-[#FF2D78]/20 rounded-xl space-y-1">
                  <h4 className="font-semibold text-[#FF2D78]">Interrupting Chika:</h4>
                  <p className="text-white/80 text-[11px]">
                    Speak over Chika! The moment your voice is detected, Chika will halt her playback instantly, providing a fully natural, responsive verbal conversation.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsHelpOpen(false)}
                className="mt-6 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-all text-xs cursor-pointer"
              >
                Got it, let's chat!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Footer Info */}
      <div className="w-full text-center py-4 text-[9px] uppercase tracking-[0.3em] text-white/20 pointer-events-none select-none relative z-20">
        Ultra-Low Latency Secure Holographic Environment
      </div>
    </div>
  );
}

// Suggested prompt declarations
const suggestedPrompts = [
  {
    title: "Open Website",
    phrase: "Open google.com",
    icon: <Globe className="w-3.5 h-3.5" />,
  },
  {
    title: "Web Search",
    phrase: "Search who won the last Superbowl",
    icon: <Search className="w-3.5 h-3.5" />,
  },
  {
    title: "Search YouTube",
    phrase: "Open lofi beats on YouTube",
    icon: <Youtube className="w-3.5 h-3.5" />,
  },
  {
    title: "Google Maps Location",
    phrase: "Open maps for Paris, France",
    icon: <MapPin className="w-3.5 h-3.5" />,
  },
  {
    title: "Copy Text",
    phrase: "Copy Chika's intro script to my clipboard",
    icon: <Clipboard className="w-3.5 h-3.5" />,
  },
  {
    title: "Get Time",
    phrase: "What time is it right now?",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  {
    title: "Get Weather",
    phrase: "How is the weather in London?",
    icon: <CloudSun className="w-3.5 h-3.5" />,
  },
  {
    title: "Launch App",
    phrase: "Launch Spotify application",
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
];
