import React, { useState, useEffect, useRef } from "react";
import { 
  X, Cloud, LogOut, RefreshCw, Trash2, ExternalLink, 
  Sparkles, Upload, FileText, FileImage, FileCode, File, 
  CheckCircle, AlertCircle, Loader2, HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  initAuth, googleSignIn, logout, getAccessToken 
} from "../utils/firebaseAuth";
import { User } from "firebase/auth";

interface GoogleDrivePortalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskChikaAboutFile: (fileName: string, fileId: string) => void;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: string;
  webViewLink?: string;
}

export const GoogleDrivePortal: React.FC<GoogleDrivePortalProps> = ({ 
  isOpen, 
  onClose,
  onAskChikaAboutFile
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize and check current user session
  useEffect(() => {
    const unsubscribe = initAuth(
      async (firebaseUser, token) => {
        setUser(firebaseUser);
        setAccessToken(token);
        fetchFiles(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setFiles([]);
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const fetchFiles = async (token: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch list of files, including name, id, mimeType, webViewLink, size, and modifiedTime
      const response = await fetch(
        "https://www.googleapis.com/drive/v3/files?pageSize=30&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&q=trashed=false&orderBy=modifiedTime desc",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load files: ${response.statusText}`);
      }

      const data = await response.json();
      setFiles(data.files || []);
    } catch (err: any) {
      console.error("Error fetching Google Drive files:", err);
      setError(err.message || "Failed to load Google Drive files");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        fetchFiles(result.accessToken);
      }
    } catch (err: any) {
      console.error("Sign-in failed:", err);
      setError("Failed to sign in with Google Drive scopes.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      setFiles([]);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    // Explicit user confirmation for destructive action (Guidelines constraint)
    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}" from your Google Drive? This action will move the file to trash.`
    );
    
    if (!confirmed) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete file: ${response.statusText}`);
      }

      // Success, remove from list
      setFiles(prev => prev.filter(f => f.id !== fileId));
    } catch (err: any) {
      console.error("Error deleting file:", err);
      setError(err.message || "Failed to delete file");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!accessToken) return;
    setIsUploading(true);
    setError(null);
    setUploadProgress(`Uploading ${file.name}...`);

    try {
      const metadata = {
        name: file.name,
        mimeType: file.type
      };

      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
      form.append("file", file);

      const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        body: form
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const newFile = await response.json();
      setFiles(prev => [newFile, ...prev]);
      setUploadProgress("Upload successful!");
      setTimeout(() => setUploadProgress(null), 3000);
    } catch (err: any) {
      console.error("Upload error:", err);
      setError(err.message || "Upload failed");
      setUploadProgress(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = () => {
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  // Select suitable icon depending on MIME type
  const getFileIcon = (mimeType: string) => {
    if (mimeType.includes("image")) return <FileImage className="w-5 h-5 text-emerald-400" />;
    if (mimeType.includes("text") || mimeType.includes("document") || mimeType.includes("pdf")) {
      return <FileText className="w-5 h-5 text-blue-400" />;
    }
    if (mimeType.includes("javascript") || mimeType.includes("typescript") || mimeType.includes("json") || mimeType.includes("html")) {
      return <FileCode className="w-5 h-5 text-amber-400" />;
    }
    return <File className="w-5 h-5 text-slate-400" />;
  };

  // Convert bytes to clean format
  const formatBytes = (bytesStr?: string) => {
    if (!bytesStr) return "N/A";
    const bytes = parseInt(bytesStr, 10);
    if (isNaN(bytes)) return "N/A";
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const filteredFiles = files.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#020512]/95 border border-cyan-500/20 rounded-[32px] w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden relative shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_0_40px_rgba(45,225,255,0.05)]"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Cloud className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-semibold tracking-wide text-white">Google Drive Portal</h2>
                <p className="text-xs text-slate-400">Connect and share documents directly with Chika</p>
              </div>
            </div>
            
            <button 
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-red-950/40 border border-red-500/20 text-xs text-red-200 flex items-center space-x-2.5">
              <AlertCircle className="w-4.5 h-4.5 text-red-400 shrink-0" />
              <span className="flex-1">{error}</span>
            </div>
          )}

          {/* Main Body */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col space-y-6">
            {!user ? (
              // Unauthorized State
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-6 max-w-md mx-auto">
                <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                  <Cloud className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">Connect Google Drive</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Link your Google account to give Chika permission to view, list, and read documents from your Drive so she can answer questions or summarize them for you.
                  </p>
                </div>

                <button 
                  onClick={handleLogin}
                  disabled={isLoading}
                  className="gsi-material-button w-full cursor-pointer hover:shadow-[0_0_20px_rgba(66,133,244,0.15)] transition-all"
                  id="gsi-connect-btn"
                >
                  <div className="gsi-material-button-state"></div>
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block" }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                        <path fill="none" d="M0 0h48v48H0z"></path>
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents font-sans font-medium">Connect with Google</span>
                  </div>
                </button>
              </div>
            ) : (
              // Connected State
              <div className="flex-1 flex flex-col space-y-6 overflow-hidden">
                {/* User Info Bar */}
                <div className="flex flex-col sm:flex-row items-center sm:justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 gap-4">
                  <div className="flex items-center space-x-3">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="User Avatar" referrerPolicy="no-referrer" className="w-10 h-10 rounded-full border border-cyan-500/30" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold font-mono">
                        {user.displayName?.charAt(0) || "U"}
                      </div>
                    )}
                    <div className="text-center sm:text-left">
                      <div className="text-xs font-semibold text-white">{user.displayName || "Google Drive User"}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{user.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => fetchFiles(accessToken!)}
                      disabled={isLoading}
                      className="p-2 rounded-xl bg-white/[0.02] hover:bg-white/10 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                      title="Refresh Files List"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="p-2 px-3.5 rounded-xl bg-red-950/20 hover:bg-red-950/40 border border-red-500/10 hover:border-red-500/30 text-red-400 hover:text-white transition-all text-xs font-semibold flex items-center space-x-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>

                {/* Drag-and-Drop / Browse File Section */}
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={triggerFileSelect}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center flex flex-col items-center justify-center transition-all cursor-pointer relative overflow-hidden ${
                    isDragActive 
                      ? "border-cyan-400 bg-cyan-500/5 shadow-[0_0_20px_rgba(6,182,212,0.1)]" 
                      : "border-white/10 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/25"
                  }`}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {isUploading ? (
                    <div className="space-y-2">
                      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                      <span className="text-xs text-cyan-300 font-mono">{uploadProgress}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5 pointer-events-none">
                      <Upload className="w-6 h-6 text-slate-400 mx-auto group-hover:text-cyan-400 transition-colors" />
                      <div>
                        <span className="text-xs font-semibold text-slate-200">Drag & drop files here</span>
                        <span className="text-xs text-slate-400"> or click to choose from system</span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono">Any text, image, doc, or sheet up to 10MB</p>
                    </div>
                  )}
                </div>

                {/* File List Header / Search */}
                <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-3 pt-2">
                  <div className="text-xs font-bold tracking-widest uppercase text-slate-500 font-mono">
                    My Files ({filteredFiles.length})
                  </div>
                  <input 
                    type="text" 
                    placeholder="Search file name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full sm:w-64 bg-slate-950/60 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-all font-sans"
                  />
                </div>

                {/* Files Container */}
                <div className="flex-1 overflow-y-auto pr-1 min-h-[220px] scrollbar-none space-y-2">
                  {isLoading && files.length === 0 ? (
                    <div className="py-16 text-center flex flex-col items-center justify-center space-y-2">
                      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                      <span className="text-xs text-slate-400 font-mono">Scanning grid files...</span>
                    </div>
                  ) : filteredFiles.length === 0 ? (
                    <div className="py-16 border border-dashed border-white/5 rounded-2xl text-center p-6 flex flex-col items-center justify-center text-slate-500">
                      <Cloud className="w-8 h-8 opacity-20 mb-2" />
                      <span className="text-xs font-semibold">No documents found</span>
                      <p className="text-[10px] mt-1">Upload a document above or clear your filter query.</p>
                    </div>
                  ) : (
                    filteredFiles.map((file) => (
                      <div 
                        key={file.id}
                        className="p-3.5 rounded-xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between transition-all group gap-4"
                      >
                        <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5 group-hover:bg-white/5 group-hover:border-cyan-500/20 transition-all shrink-0">
                            {getFileIcon(file.mimeType)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-200 group-hover:text-white truncate" title={file.name}>
                              {file.name}
                            </div>
                            <div className="flex items-center space-x-2.5 mt-1 text-[10px] text-slate-500 font-mono">
                              <span>{formatBytes(file.size)}</span>
                              <span>•</span>
                              <span>{new Date(file.modifiedTime).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive HUD Trigger Buttons */}
                        <div className="flex items-center space-x-2 shrink-0">
                          {/* Summarize button */}
                          <button
                            onClick={() => onAskChikaAboutFile(file.name, file.id)}
                            className="p-1.5 px-3 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/25 border border-cyan-500/25 hover:border-cyan-500/50 text-cyan-400 hover:text-white text-[10px] font-bold tracking-wide uppercase transition-all flex items-center space-x-1 cursor-pointer"
                            title="Let Chika read and speak about this document"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Ask Chika</span>
                          </button>

                          {/* Link Button */}
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-white/[0.02] hover:bg-white/10 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                              title="Open File in New Tab"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDeleteFile(file.id, file.name)}
                            className="p-1.5 rounded-lg bg-red-950/10 hover:bg-red-950/40 border border-red-500/10 hover:border-red-500/30 text-red-400 hover:text-white transition-all cursor-pointer"
                            title="Delete File"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer Portal Tips */}
          <div className="p-4 px-6 border-t border-white/10 bg-white/[0.01] flex items-center justify-between text-[10px] text-slate-500 font-mono">
            <span className="flex items-center space-x-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-cyan-500/50" />
              <span>GCP Secure Node Stable</span>
            </span>
            <span className="text-right">
              Chika Google API Bridge v1.2
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
