import { useState } from "react";
import { Check, Copy, Download, Loader2, Volume2 } from "lucide-react";
import { MUSIC_STYLES, WORLD_LANGUAGES } from "../data/catalog";
import { triggerDownload, slugifyFilename } from "../lib/audioEngine";

type LyricsAction = "write" | "translate" | "improve";

interface LyricsResult {
  title: string;
  lyricsText: string;
  rhythmAndPronunciationNotes: string;
  suggestedTempoBpm: number;
  keyChangesOrHooks: string[];
}

export function LyricsView() {
  const [action, setAction] = useState<LyricsAction>("write");
  const [content, setContent] = useState(
    "A hopeful song celebrating perseverance, family unity, and bright mornings in East Africa."
  );
  const [sourceLanguage, setSourceLanguage] = useState("Kinyarwanda");
  const [targetLanguage, setTargetLanguage] = useState("Kinyarwanda");
  const [genre, setGenre] = useState("Afrobeat");
  const [mood, setMood] = useState("Inspiring");
  const [structure, setStructure] = useState("Verse 1, Chorus, Verse 2, Bridge, Chorus, Outro");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LyricsResult | null>(null);
  const [copied, setCopied] = useState(false);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsUrl, setTtsUrl] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!content.trim()) {
      setError("Enter a song idea or draft lyrics first.");
      return;
    }
    setError(null);
    setTtsUrl(null);
    setTtsError(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/lyrics/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          content,
          sourceLanguage,
          targetLanguage,
          genre,
          mood,
          structure,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to generate lyrics.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run lyrics studio.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(`${result.title}\n\n${result.lyricsText}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!result) return;
    const body = `${result.title}\nSuggested Tempo: ${result.suggestedTempoBpm} BPM\n\n${result.lyricsText}\n\n--- Rhythm & Pronunciation Notes ---\n${result.rhythmAndPronunciationNotes}\n`;
    triggerDownload(new Blob([body], { type: "text/plain;charset=utf-8" }), `${slugifyFilename(result.title)}-lyrics.txt`);
  };

  const handleRecite = async () => {
    if (!result?.lyricsText) return;
    setTtsError(null);
    setTtsLoading(true);
    try {
      const langObj = WORLD_LANGUAGES.find((l) => l.name === targetLanguage);
      const response = await fetch("/api/audio/recite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: result.lyricsText.slice(0, 1200),
          languageCode: langObj?.ttsCode || undefined,
          voice: "Kore",
          style: `Expressive lyricist reading ${targetLanguage} lyrics with natural cadence`,
        }),
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({ error: "Recital failed." }));
        throw new Error(errBody.error || "Recital failed.");
      }
      const blob = await response.blob();
      if (ttsUrl) URL.revokeObjectURL(ttsUrl);
      setTtsUrl(URL.createObjectURL(blob));
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : "Could not generate spoken recital.");
    } finally {
      setTtsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl font-bold text-[#F2F0EC]">AI Lyrics Writer & Translator</h1>
        <p className="text-sm text-[#9B9A96] max-w-2xl">
          Draft original verses, choruses, and bridges, translate lyrics across world languages while
          keeping syllable flow intact, or refine your own original poetry.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-5">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0D0E11] p-1 border border-[#262A34]">
            {[
              { id: "write" as const, label: "Write new" },
              { id: "translate" as const, label: "Translate" },
              { id: "improve" as const, label: "Improve" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAction(tab.id)}
                className={`rounded-md py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  action === tab.id ? "bg-[#1B1E25] text-[#F2F0EC]" : "text-[#9B9A96] hover:text-[#F2F0EC]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lyrics-input" className="block text-sm font-medium text-[#F2F0EC]">
              {action === "write"
                ? "Song theme or story"
                : action === "translate"
                  ? "Original lyrics to translate"
                  : "Your draft lyrics to refine"}
            </label>
            <textarea
              id="lyrics-input"
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                action === "write"
                  ? "Describe the emotion, message, and imagery..."
                  : "Paste your original lyrics here..."
              }
              className="w-full rounded-xl border border-[#262A34] bg-[#0D0E11] px-4 py-3 text-sm leading-relaxed text-[#F2F0EC] placeholder:text-[#6B6C72] focus:border-[#D4943A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {action === "translate" && (
              <div className="space-y-1.5">
                <label htmlFor="lyrics-source-lang" className="block text-sm font-medium text-[#F2F0EC]">
                  From language
                </label>
                <select
                  id="lyrics-source-lang"
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-sm text-[#F2F0EC]"
                >
                  {WORLD_LANGUAGES.map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="lyrics-target-lang" className="block text-sm font-medium text-[#F2F0EC]">
                {action === "translate" ? "Into language" : "Language"}
              </label>
              <select
                id="lyrics-target-lang"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-sm text-[#F2F0EC]"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            {action !== "translate" && (
              <div className="space-y-1.5">
                <label htmlFor="lyrics-genre" className="block text-sm font-medium text-[#F2F0EC]">
                  Genre
                </label>
                <select
                  id="lyrics-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-sm text-[#F2F0EC]"
                >
                  {MUSIC_STYLES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {action === "write" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="lyrics-mood" className="block text-sm font-medium text-[#F2F0EC]">
                  Mood
                </label>
                <input
                  id="lyrics-mood"
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-sm text-[#F2F0EC] focus:border-[#D4943A] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="lyrics-structure" className="block text-sm font-medium text-[#F2F0EC]">
                  Song structure
                </label>
                <input
                  id="lyrics-structure"
                  type="text"
                  value={structure}
                  onChange={(e) => setStructure(e.target.value)}
                  className="w-full rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-2 text-sm text-[#F2F0EC] focus:border-[#D4943A] focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#DC4C4C]/40 bg-[#DC4C4C]/10 px-4 py-3 text-sm text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4943A] px-5 py-3 text-sm font-semibold text-[#0D0E11] hover:bg-[#E2A852] disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLoading
              ? "Writing lyrics…"
              : action === "write"
                ? "Generate original lyrics"
                : action === "translate"
                  ? "Translate lyrics"
                  : "Improve draft lyrics"}
          </button>

          <p className="text-xs text-[#9B9A96]">
            Only submit original lyrics you own or have permission to adapt. Output avoids copying
            existing commercial recordings.
          </p>
        </div>

        {/* Output */}
        <div className="lg:col-span-7 rounded-2xl border border-[#262A34] bg-[#14161B] p-6 min-h-[420px]">
          {result ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#262A34] pb-4">
                <div>
                  <div className="text-xs text-[#9B9A96]">
                    {targetLanguage} · Suggested <span className="font-mono tabular-nums">{result.suggestedTempoBpm} BPM</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#F2F0EC] mt-0.5">{result.title}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRecite}
                    disabled={ttsLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] hover:border-[#D4943A] disabled:opacity-50"
                  >
                    {ttsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {ttsLoading ? "Preparing…" : "Recite"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] hover:border-[#3D4352]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#3FA36C]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] hover:border-[#D4943A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save TXT
                  </button>
                </div>
              </div>

              {ttsError && (
                <div className="rounded-lg border border-[#DC4C4C]/40 bg-[#DC4C4C]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {ttsError}
                </div>
              )}

              {ttsUrl && <audio controls src={ttsUrl} className="w-full h-9" />}

              <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-[#F2F0EC] max-h-[420px] overflow-y-auto pr-2">
                {result.lyricsText}
              </pre>

              <div className="border-t border-[#262A34] pt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#D4943A]">Rhythm & pronunciation guide</div>
                  <p className="text-xs leading-relaxed text-[#9B9A96]">{result.rhythmAndPronunciationNotes}</p>
                </div>
                {result.keyChangesOrHooks.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#D4943A]">Hooks & phrasing ideas</div>
                    <ul className="space-y-1 text-xs text-[#9B9A96]">
                      {result.keyChangesOrHooks.map((tip, i) => (
                        <li key={i}>• {tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#F2F0EC]">Your lyric sheet appears here</h3>
              <p className="max-w-sm text-sm text-[#9B9A96]">
                Choose write, translate, or improve on the left to craft singable multilingual lyrics
                with pronunciation coaching.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
