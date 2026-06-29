export type ChikaState = "disconnected" | "connecting" | "connected" | "listening" | "speaking";

export interface Memory {
  key: string;
  value: string;
  category: string;
  timestamp: string;
}

export interface ToolCallPayload {
  name: string;
  args: Record<string, any>;
  result?: any;
}

export interface WsMessage {
  type: "status" | "audio" | "interrupted" | "toolCall" | "error" | "memoriesUpdated";
  status?: ChikaState;
  audio?: string; // base64 encoded PCM data
  name?: string;  // name of function/tool
  args?: Record<string, any>; // arguments of tool
  result?: any;   // result of tool
  message?: string; // error or status message
  memories?: Memory[];
}

export interface RecentAction {
  id: string;
  timestamp: string;
  type: string;
  detail: string;
}
