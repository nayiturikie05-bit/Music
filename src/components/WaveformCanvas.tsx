import { useEffect, useRef } from "react";

interface WaveformCanvasProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  height?: number;
  barCount?: number;
  accentColor?: string;
}

export function WaveformCanvas({
  analyser,
  isPlaying,
  height = 84,
  barCount = 48,
  accentColor = "#D4943A",
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const freqData = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);

    const draw = (time: number) => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, height);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
      }

      const gap = 3;
      const totalGap = gap * (barCount - 1);
      const barW = Math.max(2, (rect.width - totalGap) / barCount);

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.08;
        if (analyser && isPlaying) {
          const binIdx = Math.min(freqData.length - 1, Math.floor((i / barCount) * freqData.length * 0.72));
          ratio = Math.max(0.08, freqData[binIdx] / 255);
        } else {
          // Subtle quiet resting contour
          const phase = i * 0.28 + time * 0.0008;
          ratio = 0.1 + 0.07 * Math.sin(phase) * Math.sin(i * 0.12 + 0.6);
        }

        const barH = Math.max(4, ratio * (height - 10));
        const x = i * (barW + gap);
        const y = (height - barH) / 2;

        ctx.fillStyle = isPlaying ? accentColor : "rgba(155,154,150,0.28)";
        ctx.globalAlpha = isPlaying ? 0.45 + ratio * 0.55 : 0.7;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [analyser, isPlaying, height, barCount, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-label="Audio spectrum visualizer"
    />
  );
}
