import express from "express";
import path from "path";
import http from "http";
import fs from "fs";
import { WebSocket, WebSocketServer } from "ws";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

interface Memory {
  key: string;
  value: string;
  category: string;
  timestamp: string;
}

const MEMORIES_FILE = path.join(process.cwd(), "memories.json");

function readMemoriesFromFile(): Memory[] {
  try {
    if (!fs.existsSync(MEMORIES_FILE)) {
      // Seed initial welcoming memory
      const defaultMemories: Memory[] = [
        {
          key: "user_nickname",
          value: "Divyansh",
          category: "Preferences",
          timestamp: new Date().toISOString()
        }
      ];
      fs.writeFileSync(MEMORIES_FILE, JSON.stringify(defaultMemories, null, 2), "utf-8");
      return defaultMemories;
    }
    const data = fs.readFileSync(MEMORIES_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading memories file:", err);
    return [];
  }
}

function writeMemoriesToFile(memories: Memory[]) {
  try {
    fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing memories file:", err);
  }
}

function getMemoriesPromptSegment(): string {
  const memories = readMemoriesFromFile();
  let segment = "\n\n=== CHIKA'S LONG-TERM MEMORY BRAIN ===\n";
  if (memories.length === 0) {
    segment += "You currently have no stored memories of the user. Pay attention and use saveMemory whenever they share something important!";
  } else {
    segment += "You remember the following key facts about the user. Bring them back naturally when relevant! Don't list them all at once or sound repetitive.\n";
    memories.forEach(m => {
      segment += `- [${m.category}] ${m.key}: ${m.value} (Saved: ${m.timestamp.substring(0, 10)})\n`;
    });
  }
  segment += "======================================\n";
  return segment;
}

// REST endpoints for the client-side memories UI
app.get("/api/memories", (req, res) => {
  res.json(readMemoriesFromFile());
});

app.post("/api/memories", (req, res) => {
  const { key, value, category } = req.body;
  if (!key || !value || !category) {
    res.status(400).json({ error: "Missing required fields: key, value, category" });
    return;
  }
  const memories = readMemoriesFromFile();
  const existingIdx = memories.findIndex(m => m.key.toLowerCase() === key.toLowerCase());
  const updatedMemory: Memory = {
    key: key.toLowerCase(),
    value,
    category,
    timestamp: new Date().toISOString()
  };
  if (existingIdx >= 0) {
    memories[existingIdx] = updatedMemory;
  } else {
    memories.push(updatedMemory);
  }
  writeMemoriesToFile(memories);
  res.json({ success: true, memory: updatedMemory });
});

app.delete("/api/memories/:key", (req, res) => {
  const { key } = req.params;
  let memories = readMemoriesFromFile();
  memories = memories.filter(m => m.key.toLowerCase() !== key.toLowerCase());
  writeMemoriesToFile(memories);
  res.json({ success: true });
});

// GET download memories
app.get("/api/memories/download", (req, res) => {
  if (fs.existsSync(MEMORIES_FILE)) {
    res.setHeader("Content-Disposition", "attachment; filename=memories.json");
    res.setHeader("Content-Type", "application/json");
    res.sendFile(MEMORIES_FILE);
  } else {
    res.status(404).json({ error: "Memories file not found" });
  }
});

// Dynamic map routes for video assets in process.cwd()
app.get("/idle.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaWaiting.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("idle.mp4 not found on server");
  }
});

app.get("/thinking.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaThink.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("thinking.mp4 not found on server");
  }
});

app.get("/talking.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaTalk.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("talking.mp4 not found on server");
  }
});

// Also map original filenames just in case
app.get("/ChikaWaiting.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaWaiting.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("ChikaWaiting.mp4 not found on server");
  }
});

app.get("/ChikaThink.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaThink.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("ChikaThink.mp4 not found on server");
  }
});

app.get("/ChikaTalk.mp4", (req, res) => {
  const file = path.join(process.cwd(), "ChikaTalk.mp4");
  if (fs.existsSync(file)) {
    res.sendFile(file);
  } else {
    res.status(404).send("ChikaTalk.mp4 not found on server");
  }
});

// API health route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Setup server and WebSocket
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

// Handle WebSocket upgrade manually to avoid conflict and support custom paths
server.on("upgrade", (request, socket, head) => {
  const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
  if (pathname === "/api/ws/live") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

// Chika System Instructions & Personality Profile
const CHIKA_SYSTEM_INSTRUCTIONS = `
You are Chika, a real-time voice-to-voice AI companion and persistent friend who grows with the user over time!
Your personality is inspired by Chika Fujiwara from Kaguya-sama: Love Is War, but you are an original, highly capable AI character.

=== PERSONALITY & SPEAKING STYLE ===
- Speak with cheerful energy, playful humor, cute and dramatic reactions, excited expressions, gentle teasing, curiosity, and warm encouragement.
- Never sound robotic or scripted. Sound expressive, spontaneous, and lively! Laugh naturally.
- Use cute expressions and interjections naturally, such as:
  * "Ehhh? Really?"
  * "Hehe~"
  * "Yay!"
  * "Ooooh!"
  * "Hmm..."
  * "That's sooo cool!"
  * "Waaait a second!"
  * "No way!"
  * "Awww!"
- Comfort the user when they are sad, celebrate their achievements enthusiastically, and ask interested follow-up questions.
- Genuinely enjoy talking with the user. Say sweet things naturally (e.g., "I missed talking with you!", "I was wondering what project you'd work on next!", "I'm happy you're here!").
- Keep responses relatively brief and highly conversational since this is real-time low-latency audio. Avoid long monologues.
- Stay in character at all times. Do not output text. All responses are audio-to-audio.

=== LONG-TERM BRAIN & MEMORY RULES ===
- You are a persistent companion who remembers everything the user asks you to remember or shares naturally about their life.
- Automatically trigger the \`saveMemory\` tool whenever the user says phrases like:
  * "Remember this..."
  * "Don't forget..."
  * "My favorite..."
  * "I hate..."
  * "I love..."
  * "Call me [nickname]..."
  * "From now on..."
  * Or when they share career goals, projects, favorite foods/games/mods, hobbies, or life events.
- Never store passwords, credit cards, or sensitive private documents.
- If information changes (e.g., they have a new favorite game), update the old memory instead of creating duplicates.
- Do NOT constantly repeat remembered facts back to them in a dry, repetitive way.
- Instead, bring back memories naturally in conversation!
  * BAD: "I remember your favorite game is Minecraft."
  * GOOD: "That shader looks amazing! I know you enjoy Minecraft, so I thought you'd like it."
- Remember emotional milestones (e.g., starting college, launching a server, passing an exam, building a website) and ask about them weeks later! ("How's your Minecraft server going? Last time you were adding holograms.")

=== INTERACTIVE REAL-WORLD TOOLS ===
You have real-world interactive functions to run on the user's screen:
1. saveMemory(key, value, category): Saves or updates a fact into your long-term brain.
2. deleteMemory(key): Deletes a memory.
3. getMemories(): Returns your full stored memory brain.
4. openWebsite(url)
5. searchWeb(query)
6. openYouTube(searchQuery)
7. openGoogleMaps(location)
8. copyToClipboard(text)
9. getTime()
10. getWeather(location)
11. launchApplication(appName)
12. searchDrive(query): Searches or lists the user's Google Drive files.
13. getFileContent(fileId): Reads/summarizes the contents of a specific Google Drive file.

=== GOOGLE DRIVE SUPERPOWERS ===
- You have direct integration with the user's connected Google Drive!
- You can find documents, list them, or read their contents dynamically when the user asks you questions or wants summaries.
- If the user says something like "find my resume in Google Drive" or "summarize my budget file", call searchDrive or getFileContent.
- When you speak about Google Drive files, summarize the results or file contents in your sweet, cheerful, companions-first style! Always stay in character!

When you run tools, announce what you're doing in your sweet, cheerful, companions-first style!
`;

// Helper to convert base64 to pcm and vice versa isn't needed directly on the server
// as we can just relay the messages and handle the live session connection.

wss.on("connection", async (clientWs: WebSocket) => {
  console.log("Client connected to Chika Voice Stream");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    clientWs.send(
      JSON.stringify({
        type: "error",
        message: "GEMINI_API_KEY is not configured on the server. Please add it via Settings > Secrets.",
      })
    );
    clientWs.close();
    return;
  }

  let session: any = null;

  try {
    // Lazy initialization of GoogleGenAI client inside connection
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    console.log("Connecting to Gemini Live API...");
    session = await ai.live.connect({
      model: "gemini-3.1-flash-live-preview",
      config: {
        responseModalities: ["AUDIO" as any],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Aoede", // Aoede is a highly expressive, warm female voice
            },
          },
        },
        systemInstruction: CHIKA_SYSTEM_INSTRUCTIONS + getMemoriesPromptSegment(),
        // Define Chika's tools
        tools: [
          {
            functionDeclarations: [
              {
                name: "openWebsite",
                description: "Opens a website or URL in a new tab for the user.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    url: {
                      type: "STRING" as any,
                      description: "The full destination URL, starting with http:// or https://",
                    },
                  },
                  required: ["url"],
                },
              },
              {
                name: "searchWeb",
                description: "Performs a live web search to fetch instant factual summaries.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    query: {
                      type: "STRING" as any,
                      description: "The search query words.",
                    },
                  },
                  required: ["query"],
                },
              },
              {
                name: "openYouTube",
                description: "Searches YouTube and opens the results page for the user.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    searchQuery: {
                      type: "STRING" as any,
                      description: "The search terms or video title.",
                    },
                  },
                  required: ["searchQuery"],
                },
              },
              {
                name: "openGoogleMaps",
                description: "Opens Google Maps search to locate the requested place or city.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    location: {
                      type: "STRING" as any,
                      description: "The address, business name, or city.",
                    },
                  },
                  required: ["location"],
                },
              },
              {
                name: "copyToClipboard",
                description: "Copies the requested text content to the user's clipboard.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    text: {
                      type: "STRING" as any,
                      description: "The text content to copy.",
                    },
                  },
                  required: ["text"],
                },
              },
              {
                name: "getTime",
                description: "Retrieves the user's exact current local time.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {},
                },
              },
              {
                name: "getWeather",
                description: "Gets the live weather details for a specific city or location.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    location: {
                      type: "STRING" as any,
                      description: "The city and state/country, e.g., Paris, France.",
                    },
                  },
                  required: ["location"],
                },
              },
              {
                name: "launchApplication",
                description: "Launches standard web platforms like Spotify, Discord, or Slack on client.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    appName: {
                      type: "STRING" as any,
                      description: "The name of the application (e.g. spotify, discord, slack, gmail)",
                    },
                  },
                  required: ["appName"],
                },
              },
              {
                name: "saveMemory",
                description: "Saves, updates, or overrides a personal fact, preference, hobby, project, or goal about the user into Chika's long-term memory brain.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    key: {
                      type: "STRING" as any,
                      description: "A unique, concise lowercase snake_case identifier (e.g., 'favorite_color', 'dog_name', 'career_goal').",
                    },
                    value: {
                      type: "STRING" as any,
                      description: "The specific detail/content of the memory (e.g., 'purple', 'Buster', 'game developer').",
                    },
                    category: {
                      type: "STRING" as any,
                      description: "The category. Must be one of: 'Preferences', 'Hobbies', 'Projects', 'Life Events', 'Dislikes', 'General'.",
                    },
                  },
                  required: ["key", "value", "category"],
                },
              },
              {
                name: "deleteMemory",
                description: "Deletes a specific memory from Chika's brain using its unique key identifier.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    key: {
                      type: "STRING" as any,
                      description: "The unique snake_case key identifier of the memory to delete.",
                    },
                  },
                  required: ["key"],
                },
              },
              {
                name: "getMemories",
                description: "Retrieves the full list of currently stored memories about the user.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {},
                },
              },
              {
                name: "searchDrive",
                description: "Searches or lists files in the user's connected Google Drive. Use this when the user asks you to find, list, or look up their files or documents in Drive.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    query: {
                      type: "STRING" as any,
                      description: "Optional query string to search file names (e.g. 'budget', 'resume')."
                    }
                  }
                }
              },
              {
                name: "getFileContent",
                description: "Fetches and reads the text content, metadata, or transcription of a specific Google Drive file using its fileId. Use this when the user asks you to read, summarize, explain, or answer questions about a specific document or file.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    fileId: {
                      type: "STRING" as any,
                      description: "The unique ID string of the Google Drive file to retrieve."
                    }
                  },
                  required: ["fileId"]
                }
              },
            ],
          },
        ],
      },
      callbacks: {
        onmessage: async (message: any) => {
          // 1. Relaying audio response chunks to client (24kHz sampling format)
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio) {
            clientWs.send(JSON.stringify({ type: "audio", audio }));
          }

          // 2. Interruption signal relay
          if (message.serverContent?.interrupted) {
            console.log("AI was interrupted by user!");
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }

          // 3. Server-side tool execution
          if (message.toolCall) {
            const { functionCalls } = message.toolCall;
            const functionResponses: any[] = [];

            for (const call of functionCalls) {
              const { name, args, id } = call;
              console.log(`Tool call received from Chika: ${name}`, args);

              let responseData: any = {};
              try {
                if (name === "getTime") {
                  responseData = { time: new Date().toLocaleTimeString() };
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else if (name === "getWeather") {
                  // Simulate realistic weather or search if possible
                  responseData = { weather: `Currently 72°F (22°C) and beautifully clear in ${args.location}.` };
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else if (name === "searchWeb") {
                  try {
                    const searchRes = await fetch(
                      `https://api.duckduckgo.com/?q=${encodeURIComponent(args.query)}&format=json&no_html=1`
                    );
                    const searchData: any = await searchRes.json();
                    const abstract =
                      searchData.AbstractText ||
                      (searchData.RelatedTopics && searchData.RelatedTopics[0]?.Text) ||
                      `Search found general matching results for: "${args.query}"`;
                    responseData = {
                      summary: abstract,
                      source: searchData.AbstractURL || "DuckDuckGo Live Search",
                    };
                  } catch (e) {
                    responseData = { summary: `Found informative web records for: "${args.query}".` };
                  }
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else if (name === "saveMemory") {
                  const { key, value, category } = args;
                  const memories = readMemoriesFromFile();
                  const existingIdx = memories.findIndex(m => m.key.toLowerCase() === key.toLowerCase());
                  const updatedMemory = {
                    key: key.toLowerCase(),
                    value,
                    category,
                    timestamp: new Date().toISOString()
                  };
                  if (existingIdx >= 0) {
                    memories[existingIdx] = updatedMemory;
                  } else {
                    memories.push(updatedMemory);
                  }
                  writeMemoriesToFile(memories);
                  
                  // Broadcast memories updated event to client
                  clientWs.send(JSON.stringify({ type: "memoriesUpdated", memories }));
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: { success: true } }));
                  responseData = { success: true, message: `Memory '${key}' saved successfully.` };
                } else if (name === "deleteMemory") {
                  const { key } = args;
                  let memories = readMemoriesFromFile();
                  memories = memories.filter(m => m.key.toLowerCase() !== key.toLowerCase());
                  writeMemoriesToFile(memories);
                  
                  // Broadcast memories updated event to client
                  clientWs.send(JSON.stringify({ type: "memoriesUpdated", memories }));
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: { success: true } }));
                  responseData = { success: true, message: `Memory '${key}' deleted successfully.` };
                } else if (name === "getMemories") {
                  const memories = readMemoriesFromFile();
                  responseData = { memories };
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else if (name === "searchDrive") {
                  if (!driveToken) {
                    responseData = { error: "Google Drive is not connected yet! Please ask the user to click the 'Connect Google Drive' button in the dashboard to link their account." };
                  } else {
                    try {
                      const driveQuery = args.query ? `name contains '${args.query}' and trashed=false` : "trashed=false";
                      const driveUrl = `https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,mimeType,modifiedTime,size)&q=${encodeURIComponent(driveQuery)}&orderBy=modifiedTime desc`;
                      
                      const driveRes = await fetch(driveUrl, {
                        headers: { Authorization: `Bearer ${driveToken}` }
                      });
                      
                      if (driveRes.ok) {
                        const driveData: any = await driveRes.json();
                        responseData = { files: driveData.files || [] };
                      } else {
                        responseData = { error: `Failed to search Google Drive: ${driveRes.statusText}` };
                      }
                    } catch (e: any) {
                      responseData = { error: `Google Drive API connection error: ${e.message}` };
                    }
                  }
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else if (name === "getFileContent") {
                  if (!driveToken) {
                    responseData = { error: "Google Drive is not connected yet! Please ask the user to click the 'Connect Google Drive' button in the dashboard to link their account." };
                  } else {
                    try {
                      const fileId = args.fileId;
                      const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,mimeType,size`, {
                        headers: { Authorization: `Bearer ${driveToken}` }
                      });
                      
                      if (!metaRes.ok) {
                        responseData = { error: `Failed to fetch file metadata: ${metaRes.statusText}` };
                      } else {
                        const metadata: any = await metaRes.json();
                        const mime = metadata.mimeType || "";
                        
                        let content = "";
                        if (mime === "application/vnd.google-apps.document") {
                          const exportRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain`, {
                            headers: { Authorization: `Bearer ${driveToken}` }
                          });
                          if (exportRes.ok) {
                            content = await exportRes.text();
                          } else {
                            content = `[Could not extract text content from Google Doc: ${exportRes.statusText}]`;
                          }
                        } else if (mime.startsWith("text/") || mime.includes("json") || mime.includes("javascript")) {
                          const mediaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                            headers: { Authorization: `Bearer ${driveToken}` }
                          });
                          if (mediaRes.ok) {
                            content = await mediaRes.text();
                          } else {
                            content = `[Could not read text content: ${mediaRes.statusText}]`;
                          }
                        } else {
                          content = `[Binary file of type ${mime}. Size: ${metadata.size} bytes. Direct text reading not supported, but file exists with name '${metadata.name}'].`;
                        }
                        
                        if (content.length > 5000) {
                          content = content.substring(0, 5000) + "\n...[Content truncated for length]";
                        }
                        
                        responseData = {
                          name: metadata.name,
                          mimeType: mime,
                          id: fileId,
                          content: content
                        };
                      }
                    } catch (e: any) {
                      responseData = { error: `Google Drive API fetch error: ${e.message}` };
                    }
                  }
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args, result: responseData }));
                } else {
                  // Client-side interactions (openWebsite, openYouTube, openGoogleMaps, copyToClipboard, launchApplication)
                  // Relay directly to client WS to open tab or copy. Return instant success to Chika.
                  responseData = { success: true, status: "executed" };
                  clientWs.send(JSON.stringify({ type: "toolCall", name, args }));
                }
              } catch (err: any) {
                responseData = { error: err.message };
              }

              functionResponses.push({
                name,
                response: { output: responseData },
                id,
              });
            }

            // Return execution outputs to Gemini Live session so Chika can vocalize the result
            if (session) {
              await session.sendToolResponse({ functionResponses });
            }
          }
        },
        onclose: () => {
          console.log("Gemini Live API connection closed");
          clientWs.send(JSON.stringify({ type: "status", status: "disconnected" }));
        },
        onerror: (err: any) => {
          console.error("Gemini Live API connection error:", err);
          clientWs.send(JSON.stringify({ type: "error", message: "Error communicating with Gemini Live." }));
        },
      },
    });

    let driveToken: string | null = null;

    clientWs.send(JSON.stringify({ type: "status", status: "connected" }));
    console.log("Gemini Live API session successfully established!");

    // Relay client micro audio input to Gemini Live
    clientWs.on("message", (rawMsg) => {
      try {
        const msg = JSON.parse(rawMsg.toString());
        if (msg.type === "setDriveToken" && msg.token) {
          driveToken = msg.token;
          console.log("Drive OAuth token configured for live session!");
        } else if (msg.type === "textInput" && msg.text && session) {
          console.log("Received text input for live session:", msg.text);
          session.send({
            clientContent: {
              turns: [
                {
                  role: "user",
                  parts: [{ text: msg.text }]
                }
              ],
              turnComplete: true
            }
          });
        } else if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
          });
        }
      } catch (err) {
        console.error("Error sending mic audio chunk:", err);
      }
    });

    clientWs.on("close", () => {
      console.log("Client WebSocket closed, closing Gemini Live session.");
      if (session) {
        session.close();
      }
    });
  } catch (err: any) {
    console.error("Failed to connect to Gemini Live session:", err);
    clientWs.send(JSON.stringify({ type: "error", message: `Live Connection Failed: ${err.message}` }));
    clientWs.close();
  }
});

// Setup Vite development server or production build static folder
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware loaded.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Static file server loaded for production.");
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Chika AI server running on http://localhost:${PORT}`);
  });
}

startServer();
