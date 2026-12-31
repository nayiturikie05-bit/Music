import { Download, Pause, Play, Sliders, Volume2, VolumeX } from "lucide-react";
import { SongProduction } from "../types";

interface PlayerBarProps {
  song: SongProduction | null;
  isPlaying: boolean;
  currentStep: number;
  masterVolume: number;
  isExporting: boolean;
  onTogglePlay: () => void;
  onSeek: (step: number) => void;
  onVolumeChange: (vol: number) => void;
  onOpenStudio: () => void;
  onExportWav: () => void;
}

export function PlayerBar({
  song,
  isPlaying,
  currentStep,
  masterVolume,
  isExporting,
  onTogglePlay,
  onSeek,
  onVolumeChange,
  onOpenStudio,
  onExportWav,
}: PlayerBarProps) {
  if (!song) return null;

  const barIndex = Math.floor(currentStep / 16) % Math.max(1, song.chords.length);
  const currentChord = song.chords[barIndex]?.symbol ?? song.musicalKey;
  const barNumber = Math.floor(currentStep / 16) + 1;
  const beatNumber = Math.floor((currentStep % 16) / 4) + 1;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#262A34] bg-[#14161B]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Track info */}
        <div className="flex min-w-0 items-center gap-3 flex-1">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-[#1B1E25]">
            <img
              src={song.coverImage}
              alt={song.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#F2F0EC]">{song.title}</div>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#9B9A96] truncate">
              <span>{song.genre}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{song.bpm} BPM</span>
              <span aria-hidden="true">·</span>
              <span>{currentChord}</span>
            </div>
          </div>
        </div>

        {/* Transport & step progress */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause arrangement preview" : "Play arrangement preview"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4943A] text-[#0D0E11] transition-colors hover:bg-[#E2A852] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
          </button>

          <div className="hidden md:flex items-center gap-3 w-56 lg:w-72">
            <span className="font-mono text-xs tabular-nums text-[#9B9A96] whitespace-nowrap shrink-0">
              {barNumber}.{beatNumber}
            </span>
            <input
              type="range"
              min={0}
              max={63}
              value={currentStep}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek bar position"
              className="studio-slider w-full"
            />
            <span className="font-mono text-xs tabular-nums text-[#9B9A96] whitespace-nowrap shrink-0">
              4.4
            </span>
          </div>
        </div>

        {/* Volume & actions */}
        <div className="flex items-center justify-end gap-2 sm:gap-3 flex-1">
          <div className="hidden lg:flex items-center gap-2 w-28">
            <button
              type="button"
              onClick={() => onVolumeChange(masterVolume > 0.01 ? 0 : 0.8)}
              aria-label={masterVolume > 0.01 ? "Mute output" : "Unmute output"}
              className="text-[#9B9A96] hover:text-[#F2F0EC]"
            >
              {masterVolume > 0.01 ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={masterVolume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Master volume"
              className="studio-slider w-full"
            />
          </div>

          <button
            type="button"
            onClick={onOpenStudio}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] whitespace-nowrap shrink-0 hover:border-[#3D4352]"
          >
            <Sliders className="h-3.5 w-3.5" />
            Studio
          </button>

          <button
            type="button"
            onClick={onExportWav}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] whitespace-nowrap shrink-0 hover:border-[#D4943A] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isExporting ? "Rendering…" : "WAV"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
