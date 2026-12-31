import { useRef, useState } from "react";
import {
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import { MasterFxState, MixerMap, RemixAdvice, SongProduction, StemId } from "../types";
import { WaveformCanvas } from "./WaveformCanvas";

interface StudioViewProps {
  song: SongProduction;
  isPlaying: boolean;
  currentStep: number;
  mixer: MixerMap;
  fx: MasterFxState;
  analyser: AnalyserNode | null;
  isExporting: boolean;
  onTogglePlay: () => void;
  onUpdateSong: (updated: SongProduction) => void;
  onMixerChange: (stemId: StemId, patch: Partial<MixerMap[StemId]>) => void;
  onFxChange: (patch: Partial<MasterFxState>) => void;
  onResetFx: () => void;
  onExportWav: (song: SongProduction, isolateStem?: StemId) => void;
}

const STEM_META: { id: StemId; label: string; role: string }[] = [
  { id: "drums", label: "Drums & Percussion", role: "Kick, snare, hat, groove" },
  { id: "bass", label: "Bass", role: "Sub & harmonic root motion" },
  { id: "keys", label: "Keys & Chords", role: "Voiced chord progression" },
  { id: "ensemble", label: "Choir & Brass Pad", role: "Warm sustained harmony" },
  { id: "lead", label: "Melody Lead", role: "Scale-locked motif" },
];

const DRUM_ROWS: { key: keyof SongProduction["drumPattern"]; label: string }[] = [
  { key: "kick", label: "Kick" },
  { key: "snare", label: "Snare" },
  { key: "hat", label: "Hi-Hat" },
  { key: "perc", label: "Perc" },
];

export function StudioView({
  song,
  isPlaying,
  currentStep,
  mixer,
  fx,
  analyser,
  isExporting,
  onTogglePlay,
  onUpdateSong,
  onMixerChange,
  onFxChange,
  onResetFx,
  onExportWav,
}: StudioViewProps) {
  const [adviceGoal, setAdviceGoal] = useState("Suggest a powerful bridge extension, key modulation, and clean mix balance.");
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<RemixAdvice | null>(null);

  // Microphone vocal take recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [vocalTakeUrl, setVocalTakeUrl] = useState<string | null>(null);

  const localStep = currentStep % 16;

  const toggleDrumStep = (row: keyof SongProduction["drumPattern"], index: number) => {
    const nextRow = [...song.drumPattern[row]];
    nextRow[index] = nextRow[index] ? 0 : 1;
    onUpdateSong({
      ...song,
      drumPattern: {
        ...song.drumPattern,
        [row]: nextRow,
      },
    });
  };

  const toggleBassStep = (index: number) => {
    const nextBass = [...song.bassLine];
    nextBass[index] = nextBass[index] >= 0 ? -1 : index % 8 === 0 ? 0 : index % 4 === 2 ? 7 : 5;
    onUpdateSong({ ...song, bassLine: nextBass });
  };

  const handleStartRecording = async () => {
    setRecordingError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (vocalTakeUrl) URL.revokeObjectURL(vocalTakeUrl);
        setVocalTakeUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setRecordingError("Microphone permission denied or unavailable on this device.");
    }
  };

  const handleStopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleGetAdvice = async () => {
    setAdviceError(null);
    setAdviceLoading(true);
    try {
      const response = await fetch("/api/studio/remix-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: song.title,
          genre: song.genre,
          language: song.language,
          bpm: song.bpm,
          musicalKey: song.musicalKey,
          mood: song.mood,
          chords: song.chords.map((c) => c.symbol),
          userGoal: adviceGoal,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to fetch producer advice.");
      setAdvice(data);
    } catch (err) {
      setAdviceError(err instanceof Error ? err.message : "Producer advice failed.");
    } finally {
      setAdviceLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & transport */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#9B9A96]">
            {song.genre} · {song.language} · {song.musicalKey} ·{" "}
            <span className="font-mono text-[#D4943A]">{song.chords.map((c) => c.symbol).join(" – ")}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F2F0EC]">{song.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4943A] px-4 py-2 text-sm font-semibold text-[#0D0E11] whitespace-nowrap hover:bg-[#E2A852]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPlaying ? "Pause" : "Play loop"}
          </button>

          <button
            type="button"
            onClick={() => onExportWav(song)}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-4 py-2 text-sm font-medium text-[#F2F0EC] whitespace-nowrap hover:border-[#D4943A] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isExporting ? "Rendering…" : "Export mix WAV"}
          </button>
        </div>
      </div>

      {/* Live visualizer & Master controls */}
      <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-5">
        <WaveformCanvas analyser={analyser} isPlaying={isPlaying} height={84} barCount={72} />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6 border-t border-[#262A34] pt-5">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">Tempo</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">{song.bpm} BPM</span>
            </div>
            <input
              type="range"
              min={60}
              max={180}
              value={song.bpm}
              onChange={(e) => onUpdateSong({ ...song, bpm: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">Pitch shift</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">
                {fx.pitchShift > 0 ? `+${fx.pitchShift}` : fx.pitchShift} st
              </span>
            </div>
            <input
              type="range"
              min={-6}
              max={6}
              step={1}
              value={fx.pitchShift}
              onChange={(e) => onFxChange({ pitchShift: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">Low EQ</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">{fx.eqLow} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={fx.eqLow}
              onChange={(e) => onFxChange({ eqLow: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">Mid EQ</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">{fx.eqMid} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={fx.eqMid}
              onChange={(e) => onFxChange({ eqMid: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">High EQ</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">{fx.eqHigh} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={fx.eqHigh}
              onChange={(e) => onFxChange({ eqHigh: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#9B9A96]">Reverb</span>
              <span className="font-mono tabular-nums text-[#F2F0EC]">{Math.round(fx.reverb * 100)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={fx.reverb}
                onChange={(e) => onFxChange({ reverb: Number(e.target.value) })}
                className="studio-slider w-full"
              />
              <button
                type="button"
                onClick={onResetFx}
                title="Reset FX"
                aria-label="Reset master EQ and reverb"
                className="text-[#9B9A96] hover:text-[#F2F0EC]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Multitrack Step Sequencer */}
      <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">16-step beat & bass sequencer</h2>
            <p className="text-xs text-[#9B9A96]">Click any pad to reprogram the groove live while playing.</p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#9B9A96]">
            Step {localStep + 1} / 16
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[660px] space-y-2.5">
            {DRUM_ROWS.map((row) => (
              <div key={row.key} className="grid grid-cols-[90px_repeat(16,minmax(0,1fr))] gap-1.5 items-center">
                <span className="text-xs font-medium text-[#C5C4C0]">{row.label}</span>
                {song.drumPattern[row.key].map((val, idx) => {
                  const isCurrent = isPlaying && localStep === idx;
                  const isBarStart = idx % 4 === 0;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDrumStep(row.key, idx)}
                      aria-label={`${row.label} step ${idx + 1} ${val ? "on" : "off"}`}
                      className={`h-8 rounded-md border transition-colors ${
                        val
                          ? isCurrent
                            ? "border-[#F2F0EC] bg-[#E2A852]"
                            : "border-[#D4943A] bg-[#D4943A]/85"
                          : isCurrent
                            ? "border-[#D4943A]/70 bg-[#262A34]"
                            : isBarStart
                              ? "border-[#353B48] bg-[#1B1E25] hover:border-[#4A5263]"
                              : "border-[#262A34] bg-[#0D0E11] hover:border-[#3D4352]"
                      }`}
                    />
                  );
                })}
              </div>
            ))}

            {/* Bass row */}
            <div className="grid grid-cols-[90px_repeat(16,minmax(0,1fr))] gap-1.5 items-center pt-1">
              <span className="text-xs font-medium text-[#C5C4C0]">Bassline</span>
              {song.bassLine.map((val, idx) => {
                const active = val >= 0;
                const isCurrent = isPlaying && localStep === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleBassStep(idx)}
                    aria-label={`Bass step ${idx + 1} ${active ? "on" : "off"}`}
                    className={`h-8 rounded-md border font-mono text-[10px] tabular-nums transition-colors ${
                      active
                        ? isCurrent
                          ? "border-[#F2F0EC] bg-[#3FA36C] text-[#0D0E11] font-semibold"
                          : "border-[#3FA36C]/80 bg-[#3FA36C]/70 text-[#0D0E11] font-semibold"
                        : isCurrent
                          ? "border-[#3FA36C]/70 bg-[#262A34] text-transparent"
                          : "border-[#262A34] bg-[#0D0E11] text-transparent hover:border-[#3D4352]"
                    }`}
                  >
                    {active ? `+${val}` : ""}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Stem Mixer & Vocal Recording */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">Stem mixer & separation export</h2>
            <p className="text-xs text-[#9B9A96]">
              Balance levels, mute or solo instruments, and export individual stems as 16-bit WAV.
            </p>
          </div>

          <div className="divide-y divide-[#262A34]">
            {STEM_META.map((stem) => {
              const state = mixer[stem.id];
              return (
                <div key={stem.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="min-w-[160px]">
                    <div className="text-sm font-medium text-[#F2F0EC]">{stem.label}</div>
                    <div className="text-xs text-[#9B9A96]">{stem.role}</div>
                  </div>

                  <div className="flex items-center gap-3 flex-1 max-w-xs">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={state.volume}
                      onChange={(e) => onMixerChange(stem.id, { volume: Number(e.target.value) })}
                      aria-label={`${stem.label} volume`}
                      className="studio-slider w-full"
                    />
                    <span className="font-mono text-xs tabular-nums text-[#9B9A96] w-9 text-right">
                      {Math.round(state.volume * 100)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMixerChange(stem.id, { muted: !state.muted })}
                      aria-label={`Mute ${stem.label}`}
                      className={`h-8 w-8 rounded-md text-xs font-semibold transition-colors ${
                        state.muted
                          ? "bg-[#DC4C4C] text-[#F2F0EC]"
                          : "border border-[#262A34] bg-[#1B1E25] text-[#C5C4C0] hover:text-[#F2F0EC]"
                      }`}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      onClick={() => onMixerChange(stem.id, { solo: !state.solo })}
                      aria-label={`Solo ${stem.label}`}
                      className={`h-8 w-8 rounded-md text-xs font-semibold transition-colors ${
                        state.solo
                          ? "bg-[#D4943A] text-[#0D0E11]"
                          : "border border-[#262A34] bg-[#1B1E25] text-[#C5C4C0] hover:text-[#F2F0EC]"
                      }`}
                    >
                      S
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportWav(song, stem.id)}
                      disabled={isExporting}
                      title={`Export ${stem.label} stem WAV`}
                      className="h-8 rounded-md border border-[#262A34] bg-[#1B1E25] px-2.5 text-xs font-medium text-[#C5C4C0] hover:border-[#D4943A] hover:text-[#F2F0EC] disabled:opacity-50"
                    >
                      WAV
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right column: Vocal Recording + AI Producer Advisor */}
        <div className="lg:col-span-5 space-y-6">
          {/* Vocal Recorder */}
          <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">Vocal recording booth</h2>
              <p className="text-xs text-[#9B9A96]">
                Record your own live singing or voice-over guide alongside the studio loop.
                Voice models always require explicit owner consent.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#262A34] bg-[#1B1E25] px-4 py-2 text-xs font-semibold text-[#F2F0EC] hover:border-[#DC4C4C]"
                >
                  <Mic className="h-3.5 w-3.5 text-[#DC4C4C]" />
                  Record vocal take
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#DC4C4C] px-4 py-2 text-xs font-semibold text-[#F2F0EC]"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop recording
                </button>
              )}

              {vocalTakeUrl && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(vocalTakeUrl);
                    setVocalTakeUrl(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] px-3 py-2 text-xs text-[#9B9A96] hover:text-[#F2F0EC]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear take
                </button>
              )}
            </div>

            {recordingError && <p className="text-xs text-[#FCA5A5]">{recordingError}</p>}
            {vocalTakeUrl && <audio controls src={vocalTakeUrl} className="w-full h-9" />}
          </section>

          {/* AI Producer Mix & Remix Advisor */}
          <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">AI Producer advisor</h2>
              <p className="text-xs text-[#9B9A96]">
                Get mix balance, modulation, and song extension plans tailored to this track.
              </p>
            </div>

            <textarea
              rows={2}
              value={adviceGoal}
              onChange={(e) => setAdviceGoal(e.target.value)}
              className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-xs text-[#F2F0EC] focus:border-[#D4943A] focus:outline-none"
            />

            <button
              type="button"
              onClick={handleGetAdvice}
              disabled={adviceLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4943A] px-4 py-2 text-xs font-semibold text-[#0D0E11] hover:bg-[#E2A852] disabled:opacity-60"
            >
              {adviceLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {adviceLoading ? "Analyzing arrangement…" : "Get mix & extension plan"}
            </button>

            {adviceError && <p className="text-xs text-[#FCA5A5]">{adviceError}</p>}

            {advice && (
              <div className="space-y-3 border-t border-[#262A34] pt-4 text-xs">
                <p className="leading-relaxed text-[#F2F0EC]">{advice.summary}</p>
                <div>
                  <div className="font-semibold text-[#D4943A] mb-1">Key modulation</div>
                  <p className="text-[#9B9A96]">{advice.modulationTip}</p>
                </div>
                <div>
                  <div className="font-semibold text-[#D4943A] mb-1">Stem balance</div>
                  <ul className="space-y-1 text-[#9B9A96]">
                    {advice.stemBalanceTips.map((t, i) => (
                      <li key={i}>• {t}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[#D4943A] mb-1">Song extension ideas</div>
                  <ul className="space-y-1 text-[#9B9A96]">
                    {advice.extensionIdeas.map((t, i) => (
                      <li key={i}>• {t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
