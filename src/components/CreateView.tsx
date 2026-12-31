import { useState } from "react";
import {
  Download,
  FileText,
  Loader2,
  Pause,
  Play,
  Sliders,
  Volume2,
} from "lucide-react";
import {
  COVER_IMAGES,
  CREATION_MODES,
  HERO_IMAGE,
  MUSIC_STYLES,
  QUICK_PROMPTS,
  VOCAL_TYPES,
  WORLD_LANGUAGES,
} from "../data/catalog";
import { CreationMode, SongProduction, VocalType } from "../types";
import { WaveformCanvas } from "./WaveformCanvas";

interface CreateViewProps {
  activeSong: SongProduction | null;
  isPlaying: boolean;
  analyser: AnalyserNode | null;
  isExporting: boolean;
  onSongCreated: (song: SongProduction) => void;
  onPlaySong: (song: SongProduction) => void;
  onOpenStudio: (song: SongProduction) => void;
  onExportWav: (song: SongProduction) => void;
  onExportLyrics: (song: SongProduction) => void;
}

export function CreateView({
  activeSong,
  isPlaying,
  analyser,
  isExporting,
  onSongCreated,
  onPlaySong,
  onOpenStudio,
  onExportWav,
  onExportLyrics,
}: CreateViewProps) {
  const [prompt, setPrompt] = useState(
    "Create a powerful military hip-hop song in Kinyarwanda about hope, courage, unity and Rwanda."
  );
  const [genre, setGenre] = useState("Hip-hop");
  const [language, setLanguage] = useState("Kinyarwanda");
  const [vocalType, setVocalType] = useState<VocalType>("Male vocals");
  const [creationMode, setCreationMode] = useState<CreationMode>("Full song");

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultSong, setResultSong] = useState<SongProduction | null>(activeSong);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsVoice, setTtsVoice] = useState("Charon");

  const pickCoverForGenre = (g: string): string => {
    const low = g.toLowerCase();
    if (low.includes("gospel") || low.includes("choir")) return COVER_IMAGES[2].src;
    if (low.includes("orchestral") || low.includes("classical") || low.includes("military")) {
      return COVER_IMAGES[3].src;
    }
    if (low.includes("afrobeat") || low.includes("amapiano") || low.includes("african") || low.includes("jazz")) {
      return COVER_IMAGES[1].src;
    }
    return COVER_IMAGES[0].src;
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Describe the song you want to create first.");
      return;
    }
    setError(null);
    setTtsAudioUrl(null);
    setTtsError(null);
    setIsGenerating(true);

    try {
      const response = await fetch("/api/songs/compose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, genre, language, vocalType, creationMode }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to compose song blueprint.");
      }

      const newSong: SongProduction = {
        id: `song-${Date.now()}`,
        title: data.title,
        subtitle: data.subtitle,
        prompt: prompt.trim(),
        genre,
        language,
        vocalType,
        creationMode,
        mood: data.mood,
        bpm: data.bpm,
        musicalKey: data.musicalKey,
        scale: data.scale,
        timeSignature: data.timeSignature,
        durationEstimate: data.durationEstimate,
        chords: data.chords,
        drumPattern: data.drumPattern,
        bassLine: data.bassLine,
        leadPattern: data.leadPattern,
        lyrics: data.lyrics,
        pronunciationGuide: data.pronunciationGuide,
        vocalDirection: data.vocalDirection,
        arrangementNotes: data.arrangementNotes,
        mixingNotes: data.mixingNotes,
        coverImage: pickCoverForGenre(genre),
        createdAt: new Date().toISOString(),
      };

      setResultSong(newSong);
      onSongCreated(newSong);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compose song.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReciteLyrics = async (song: SongProduction) => {
    const excerpt = song.lyrics
      .slice(0, 2)
      .map((s) => s.lines.join("\n"))
      .join("\n\n");
    if (!excerpt.trim()) {
      setTtsError("This track is instrumental and has no lyrics to recite.");
      return;
    }

    setTtsError(null);
    setTtsLoading(true);
    try {
      const langObj = WORLD_LANGUAGES.find((l) => l.name === song.language);
      const response = await fetch("/api/audio/recite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: excerpt,
          voice: ttsVoice,
          languageCode: langObj?.ttsCode || undefined,
          style: `Expressive spoken-word performance for a ${song.mood} ${song.genre} song in ${song.language}`,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({ error: "TTS recital failed." }));
        throw new Error(errBody.error || "TTS recital failed.");
      }

      const wavBlob = await response.blob();
      if (ttsAudioUrl) URL.revokeObjectURL(ttsAudioUrl);
      setTtsAudioUrl(URL.createObjectURL(wavBlob));
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : "Could not generate spoken recital.");
    } finally {
      setTtsLoading(false);
    }
  };

  const displaySong = resultSong ?? activeSong;
  const isThisPlaying = Boolean(displaySong && activeSong?.id === displaySong.id && isPlaying);

  return (
    <div className="space-y-10">
      {/* Studio Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#262A34] bg-[#14161B]">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10 lg:col-span-6 space-y-4">
            <div className="text-xs font-medium text-[#D4943A] tracking-wide">
              Global AI Music Creation Studio · Founded by Nayituriki Emmanuel
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.08] tracking-tight text-[#F2F0EC] [text-wrap:balance]">
              Your ideas. Your music. Your world.
            </h1>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#9B9A96]">
              Describe a song in Kinyarwanda, English, French, Swahili, or any world language.
              Generate original lyrics, chord progressions, cultural pronunciation coaching,
              and a playable multitrack arrangement you can edit and export as WAV.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#9B9A96]">
              <span>16 global styles</span>
              <span aria-hidden="true">·</span>
              <span>12+ world languages</span>
              <span aria-hidden="true">·</span>
              <span>5-stem Web Audio studio</span>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:min-h-[280px] lg:col-span-6 overflow-hidden">
            <img
              src={HERO_IMAGE}
              alt="MUSICGENIUS AI recording studio console with brass condenser microphone"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14161B] via-[#14161B]/30 to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Main Song Creator Workspace */}
      <section className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Song Prompt & Preferences */}
        <div className="lg:col-span-5 rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#F2F0EC]">Create your next song</h2>
            <p className="text-sm text-[#9B9A96]">
              One sentence sets the story, rhythm, key, language, and arrangement.
            </p>
          </div>

          {/* Prompt textarea */}
          <div className="space-y-2">
            <label htmlFor="song-prompt" className="block text-sm font-medium text-[#F2F0EC]">
              Describe your song
            </label>
            <textarea
              id="song-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Create an inspirational Afrobeat song about unity and hope in Kinyarwanda."
              className="w-full rounded-xl border border-[#262A34] bg-[#0D0E11] px-4 py-3 text-sm leading-relaxed text-[#F2F0EC] placeholder:text-[#6B6C72] focus:border-[#D4943A] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {QUICK_PROMPTS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    setGenre(preset.genre);
                    setLanguage(preset.language);
                    setVocalType(preset.vocalType);
                  }}
                  className="rounded-md border border-[#262A34] bg-[#1B1E25] px-2.5 py-1 text-xs font-medium text-[#C5C4C0] whitespace-nowrap transition-colors hover:border-[#D4943A]/60 hover:text-[#F2F0EC]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Genre & Language selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="song-genre" className="block text-sm font-medium text-[#F2F0EC]">
                Music genre
              </label>
              <select
                id="song-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2.5 text-sm text-[#F2F0EC] focus:border-[#D4943A] focus:outline-none"
              >
                {MUSIC_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="song-language" className="block text-sm font-medium text-[#F2F0EC]">
                Song language
              </label>
              <select
                id="song-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2.5 text-sm text-[#F2F0EC] focus:border-[#D4943A] focus:outline-none"
              >
                {WORLD_LANGUAGES.map((lang) => (
                  <option key={lang.name} value={lang.name}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Vocal type */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#F2F0EC]">Vocal type</span>
            <div className="flex flex-wrap gap-1.5">
              {VOCAL_TYPES.map((vt) => {
                const selected = vocalType === vt;
                return (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => setVocalType(vt)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected
                        ? "bg-[#D4943A] text-[#0D0E11]"
                        : "border border-[#262A34] bg-[#1B1E25] text-[#C5C4C0] hover:text-[#F2F0EC]"
                    }`}
                  >
                    {vt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Creation mode */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#F2F0EC]">Creation mode</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0D0E11] p-1 border border-[#262A34]">
              {CREATION_MODES.map((mode) => {
                const selected = creationMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCreationMode(mode)}
                    className={`rounded-md py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected ? "bg-[#1B1E25] text-[#F2F0EC]" : "text-[#9B9A96] hover:text-[#F2F0EC]"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-[#DC4C4C]/40 bg-[#DC4C4C]/10 px-4 py-3 text-sm text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4943A] px-5 py-3 text-sm font-semibold text-[#0D0E11] transition-colors hover:bg-[#E2A852] disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Composing lyrics & arrangement…
              </>
            ) : (
              "Compose song & arrangement"
            )}
          </button>

          <p className="text-xs leading-relaxed text-[#9B9A96]">
            Engine transparency: Gemini writes original lyrics, chords, rhythm grids, and production direction.
            Audio playback and WAV export use the built-in Web Audio synthesizer, with optional spoken-word
            TTS lyric recital. Sung AI vocals require connecting a licensed singing model.
          </p>
        </div>

        {/* Right: Active / Generated Song Production Preview */}
        <div className="lg:col-span-7 space-y-6">
          {displaySong ? (
            <article className="rounded-2xl border border-[#262A34] bg-[#14161B] overflow-hidden">
              {/* Top track header */}
              <div className="p-6 flex flex-col sm:flex-row gap-5 border-b border-[#262A34]">
                <div className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-xl bg-[#1B1E25]">
                  <img
                    src={displaySong.coverImage}
                    alt={displaySong.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-col justify-between min-w-0 flex-1 space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9B9A96]">
                      <span>{displaySong.isExample ? "Example production" : "Generated blueprint"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{displaySong.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span>{displaySong.language}</span>
                      <span aria-hidden="true">·</span>
                      <span>{displaySong.vocalType}</span>
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-bold text-[#F2F0EC] truncate">
                      {displaySong.title}
                    </h3>
                    <p className="text-sm text-[#9B9A96]">{displaySong.subtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlaySong(displaySong)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D4943A] px-4 py-2 text-xs font-semibold text-[#0D0E11] whitespace-nowrap hover:bg-[#E2A852]"
                    >
                      {isThisPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {isThisPlaying ? "Pause arrangement" : "Play arrangement"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenStudio(displaySong)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3.5 py-2 text-xs font-medium text-[#F2F0EC] whitespace-nowrap hover:border-[#3D4352]"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      Open Studio
                    </button>

                    <button
                      type="button"
                      onClick={() => onExportWav(displaySong)}
                      disabled={isExporting}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3.5 py-2 text-xs font-medium text-[#F2F0EC] whitespace-nowrap hover:border-[#D4943A] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {isExporting ? "Rendering…" : "Export WAV"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onExportLyrics(displaySong)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3.5 py-2 text-xs font-medium text-[#F2F0EC] whitespace-nowrap hover:border-[#3D4352]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Lyrics TXT
                    </button>
                  </div>
                </div>
              </div>

              {/* Musical specs strip + live waveform */}
              <div className="px-6 py-4 border-b border-[#262A34] space-y-3 bg-[#101216]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-[#9B9A96]">Tempo</div>
                    <div className="font-mono font-semibold tabular-nums text-[#F2F0EC]">{displaySong.bpm} BPM</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#9B9A96]">Key & scale</div>
                    <div className="font-semibold text-[#F2F0EC]">{displaySong.musicalKey}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#9B9A96]">Progression</div>
                    <div className="font-mono font-medium text-[#D4943A] truncate">
                      {displaySong.chords.map((c) => c.symbol).join(" – ")}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#9B9A96]">Mood</div>
                    <div className="font-medium text-[#F2F0EC] truncate">{displaySong.mood}</div>
                  </div>
                </div>

                <WaveformCanvas analyser={analyser} isPlaying={isThisPlaying} height={64} barCount={56} />
              </div>

              {/* Spoken lyric recital bar (TTS) */}
              {displaySong.lyrics.length > 0 && (
                <div className="px-6 py-4 border-b border-[#262A34] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium text-[#F2F0EC]">Spoken lyric recital preview</div>
                    <div className="text-xs text-[#9B9A96]">
                      Hear phrasing and diction read aloud via Gemini TTS (spoken recital, not sung vocals).
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={ttsVoice}
                      onChange={(e) => setTtsVoice(e.target.value)}
                      aria-label="Recital voice"
                      className="rounded-lg border border-[#262A34] bg-[#0D0E11] px-2.5 py-1.5 text-xs text-[#F2F0EC]"
                    >
                      <option value="Charon">Charon (Deep)</option>
                      <option value="Kore">Kore (Warm)</option>
                      <option value="Puck">Puck (Crisp)</option>
                      <option value="Fenrir">Fenrir (Strong)</option>
                      <option value="Zephyr">Zephyr (Bright)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleReciteLyrics(displaySong)}
                      disabled={ttsLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] whitespace-nowrap hover:border-[#D4943A] disabled:opacity-50"
                    >
                      {ttsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />}
                      {ttsLoading ? "Preparing…" : "Recite"}
                    </button>
                  </div>
                </div>
              )}

              {ttsError && (
                <div className="px-6 py-3 text-xs text-[#FCA5A5] bg-[#DC4C4C]/10 border-b border-[#262A34]">
                  {ttsError}
                </div>
              )}

              {ttsAudioUrl && (
                <div className="px-6 py-3 border-b border-[#262A34] bg-[#101216]">
                  <audio controls src={ttsAudioUrl} className="w-full h-9" />
                </div>
              )}

              {/* Lyrics & production direction */}
              <div className="p-6 grid gap-6 md:grid-cols-12">
                <div className="md:col-span-7 space-y-5">
                  <h4 className="font-display text-base font-semibold text-[#F2F0EC]">Lyrics sheet</h4>
                  {displaySong.lyrics.length === 0 ? (
                    <p className="text-sm text-[#9B9A96]">
                      This production is configured as an instrumental arrangement. Open the Multitrack Studio
                      to edit the 16-step rhythm grid, adjust bass/keys/brass stems, and export WAV audio.
                    </p>
                  ) : (
                    <div className="space-y-4 max-h-[380px] overflow-y-auto pr-2">
                      {displaySong.lyrics.map((section, idx) => (
                        <div key={`${section.label}-${idx}`} className="space-y-1">
                          <div className="text-xs font-semibold text-[#D4943A]">{section.label}</div>
                          {section.lines.map((line, lineIdx) => (
                            <p key={lineIdx} className="text-sm leading-relaxed text-[#F2F0EC]">
                              {line}
                            </p>
                          ))}
                          {section.deliveryNote && (
                            <p className="text-xs italic text-[#9B9A96] pt-0.5">{section.deliveryNote}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="md:col-span-5 space-y-5 md:border-l md:border-[#262A34] md:pl-6">
                  {displaySong.pronunciationGuide && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#F2F0EC]">Language & rhythm coaching</h4>
                      <p className="text-xs leading-relaxed text-[#9B9A96]">{displaySong.pronunciationGuide}</p>
                    </div>
                  )}

                  {displaySong.vocalDirection && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#F2F0EC]">Vocal direction</h4>
                      <p className="text-xs leading-relaxed text-[#9B9A96]">{displaySong.vocalDirection}</p>
                    </div>
                  )}

                  {displaySong.arrangementNotes.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#F2F0EC]">Arrangement & mix</h4>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-[#9B9A96]">
                        {displaySong.arrangementNotes.map((note, idx) => (
                          <li key={idx}>• {note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="rounded-2xl border border-[#262A34] bg-[#14161B] p-12 text-center space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#F2F0EC]">Ready to compose</h3>
              <p className="text-sm text-[#9B9A96]">
                Enter a song idea on the left and press Compose song & arrangement to create your track blueprint.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
