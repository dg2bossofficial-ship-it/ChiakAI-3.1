import { useState, useEffect, useRef } from "react";

interface UseAudioVisualizerProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
}

export function useAudioVisualizer({ analyser, isActive }: UseAudioVisualizerProps) {
  const [volume, setVolume] = useState(0);
  const [freqData, setFreqData] = useState<number[]>([]);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!analyser || !isActive) {
      setVolume(0);
      setFreqData([]);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const update = () => {
      analyser.getByteFrequencyData(dataArray);

      // Compute average volume
      let sum = 0;
      const numBins = 16; // Map down to 16 clean equalizer bands for easy rendering
      const step = Math.floor(bufferLength / numBins) || 1;
      const bands: number[] = [];

      for (let i = 0; i < numBins; i++) {
        let bandSum = 0;
        const start = i * step;
        for (let j = 0; j < step; j++) {
          if (start + j < bufferLength) {
            bandSum += dataArray[start + j];
          }
        }
        bands.push(bandSum / step / 255); // Normalize to 0-1
        sum += dataArray[i];
      }

      const avgVolume = sum / bufferLength / 255;
      setVolume(avgVolume);
      setFreqData(bands);

      animationRef.current = requestAnimationFrame(update);
    };

    update();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [analyser, isActive]);

  return { volume, freqData };
}
