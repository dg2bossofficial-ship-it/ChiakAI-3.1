// Video asset path mapping
export const VIDEO_PATHS = {
  idle: "/idle.mp4",
  thinking: "/thinking.mp4",
  talking: "/talking.mp4"
};

// Simple utility to preload a video element to ensure instant switching without black frames
export function preloadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.src = url;
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    
    const onCanPlayThrough = () => {
      video.removeEventListener("canplaythrough", onCanPlayThrough);
      video.removeEventListener("error", onError);
      resolve(video);
    };

    const onError = (e: ErrorEvent) => {
      video.removeEventListener("canplaythrough", onCanPlayThrough);
      video.removeEventListener("error", onError);
      reject(e);
    };

    video.addEventListener("canplaythrough", onCanPlayThrough);
    video.addEventListener("error", onError as any);
    
    // Trigger load
    video.load();
  });
}
