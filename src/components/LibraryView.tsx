import { useMemo, useState } from "react";
import {
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Pause,
  Play,
  Search,
  Sliders,
  Trash2,
} from "lucide-react";
import { COVER_IMAGES } from "../data/catalog";
import { renderAlbumCoverPng } from "../lib/coverCanvas";
import { slugifyFilename, triggerDownload } from "../lib/audioEngine";
import { SongProduction } from "../types";

interface LibraryViewProps {
  songs: SongProduction[];
  activeSong: SongProduction | null;
  isPlaying: boolean;
  isExporting: boolean;
  onPlaySong: (song: SongProduction) => void;
  onOpenStudio: (song: SongProduction) => void;
  onDuplicateSong: (song: SongProduction) => void;
  onDeleteSong: (songId: string) => void;
  onUpdateSong: (song: SongProduction) => void;
  onExportWav: (song: SongProduction) => void;
}

export function LibraryView({
  songs,
  activeSong,
  isPlaying,
  isExporting,
  onPlaySong,
  onOpenStudio,
  onDuplicateSong,
  onDeleteSong,
  onUpdateSong,
  onExportWav,
}: LibraryViewProps) {
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState("All");
  const [selectedId, setSelectedId] = useState<string | null>(activeSong?.id ?? songs[0]?.id ?? null);

  // Album cover customizer
  const [showCoverTitle, setShowCoverTitle] = useState(true);
  const [artistLine, setArtistLine] = useState("MUSICGENIUS AI");
  const [accentColor, setAccentColor] = useState("#D4943A");
  const [coverDownloading, setCoverDownloading] = useState(false);

  // Storyboard state
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  const genres = useMemo(() => {
    const unique = new Set(songs.map((s) => s.genre));
    return ["All", ...Array.from(unique)];
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return songs.filter((s) => {
      const matchesGenre = genreFilter === "All" || s.genre === genreFilter;
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q) ||
        s.mood.toLowerCase().includes(q);
      return matchesGenre && matchesQuery;
    });
  }, [songs, search, genreFilter]);

  const selectedSong = songs.find((s) => s.id === selectedId) ?? filteredSongs[0] ?? null;

  const handleDownloadCover = async () => {
    if (!selectedSong) return;
    setCoverDownloading(true);
    try {
      const blob = await renderAlbumCoverPng(selectedSong, {
        showTitle: showCoverTitle,
        accentColor,
        artistLine,
      });
      if (blob) triggerDownload(blob, `${slugifyFilename(selectedSong.title)}-cover.png`);
    } finally {
      setCoverDownloading(false);
    }
  };

  const handleGenerateStoryboard = async () => {
    if (!selectedSong) return;
    setStoryError(null);
    setStoryLoading(true);
    try {
      const lyricsPreview = selectedSong.lyrics
        .slice(0, 3)
        .map((s) => `[${s.label}] ${s.lines.join(" / ")}`)
        .join("\n");
      const response = await fetch("/api/visuals/storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selectedSong.title,
          genre: selectedSong.genre,
          language: selectedSong.language,
          mood: selectedSong.mood,
          durationEstimate: selectedSong.durationEstimate,
          lyricsPreview,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create storyboard.");
      onUpdateSong({
        ...selectedSong,
        storyboard: data.scenes,
        promoCaption: data.promoCaption,
      });
    } catch (err) {
      setStoryError(err instanceof Error ? err.message : "Storyboard generation failed.");
    } finally {
      setStoryLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#F2F0EC]">Library & Music Visuals</h1>
          <p className="text-sm text-[#9B9A96]">
            {songs.length} saved productions in local browser storage · Design album covers & video storyboards.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9B9A96]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, genre, language…"
            className="w-full rounded-lg border border-[#262A34] bg-[#14161B] py-2 pl-9 pr-3 text-sm text-[#F2F0EC] placeholder:text-[#6B6C72] focus:border-[#D4943A] focus:outline-none"
          />
        </div>
      </div>

      {/* Genre filter bar */}
      <div className="flex flex-wrap gap-1.5">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenreFilter(g)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              genreFilter === g
                ? "bg-[#D4943A] text-[#0D0E11]"
                : "border border-[#262A34] bg-[#14161B] text-[#C5C4C0] hover:text-[#F2F0EC]"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Track List & Cover/Video Designer Split */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Tracks grid */}
        <div className="lg:col-span-7 space-y-3">
          {filteredSongs.length === 0 ? (
            <div className="rounded-2xl border border-[#262A34] bg-[#14161B] p-10 text-center space-y-2">
              <div className="font-display text-base font-semibold text-[#F2F0EC]">No tracks match your filter</div>
              <p className="text-sm text-[#9B9A96]">Try clearing your search or composing a new song in Create.</p>
            </div>
          ) : (
            filteredSongs.map((song) => {
              const isSelected = selectedSong?.id === song.id;
              const isThisPlaying = activeSong?.id === song.id && isPlaying;
              return (
                <article
                  key={song.id}
                  onClick={() => setSelectedId(song.id)}
                  className={`flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[#D4943A]/70 bg-[#1B1E25]"
                      : "border-[#262A34] bg-[#14161B] hover:border-[#3D4352]"
                  }`}
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#0D0E11]">
                    <img
                      src={song.coverImage}
                      alt={song.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#9B9A96]">
                      <span>{song.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span>{song.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{song.bpm} BPM</span>
                      <span aria-hidden="true">·</span>
                      <span>{song.musicalKey}</span>
                    </div>
                    <h3 className="truncate font-display text-base font-semibold text-[#F2F0EC]">
                      {song.title}
                    </h3>
                    <p className="truncate text-xs text-[#9B9A96]">{song.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onPlaySong(song)}
                      aria-label={isThisPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4943A] text-[#0D0E11] hover:bg-[#E2A852]"
                    >
                      {isThisPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(song)}
                      title="Open in Studio"
                      aria-label={`Open ${song.title} in Studio`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262A34] bg-[#0D0E11] text-[#C5C4C0] hover:text-[#F2F0EC]"
                    >
                      <Sliders className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportWav(song)}
                      disabled={isExporting}
                      title="Export WAV"
                      aria-label={`Export ${song.title} as WAV`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262A34] bg-[#0D0E11] text-[#C5C4C0] hover:border-[#D4943A] disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateSong(song)}
                      title="Duplicate / Remix"
                      aria-label={`Duplicate ${song.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262A34] bg-[#0D0E11] text-[#C5C4C0] hover:text-[#F2F0EC]"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSong(song.id)}
                      title="Delete track"
                      aria-label={`Delete ${song.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262A34] bg-[#0D0E11] text-[#9B9A96] hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Right: Album Cover Creator & Music Video Storyboard */}
        <div className="lg:col-span-5 space-y-6">
          {selectedSong && (
            <>
              <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-[#D4943A]" />
                    <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">Album cover studio</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadCover}
                    disabled={coverDownloading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4943A] px-3 py-1.5 text-xs font-semibold text-[#0D0E11] hover:bg-[#E2A852] disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {coverDownloading ? "Exporting…" : "PNG 1024px"}
                  </button>
                </div>

                {/* Live Cover Preview */}
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#0D0E11]">
                  <img
                    src={selectedSong.coverImage}
                    alt={`${selectedSong.title} cover preview`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#0D0E11]/92 via-[#0D0E11]/45 to-transparent"
                    aria-hidden="true"
                  />
                  {showCoverTitle && (
                    <div className="absolute inset-x-0 bottom-0 p-5 space-y-1">
                      <div className="h-0.5 w-10 mb-2" style={{ backgroundColor: accentColor }} />
                      <div className="text-[11px] text-[#F2F0EC]/75">
                        {selectedSong.genre} · {selectedSong.language} · {selectedSong.bpm} BPM
                      </div>
                      <div className="font-display text-2xl font-bold text-[#F2F0EC] leading-tight">
                        {selectedSong.title}
                      </div>
                      <div className="text-xs text-[#F2F0EC]/70">{artistLine}</div>
                    </div>
                  )}
                </div>

                {/* Artwork selector & styling */}
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    {COVER_IMAGES.map((cover) => (
                      <button
                        key={cover.id}
                        type="button"
                        onClick={() => onUpdateSong({ ...selectedSong, coverImage: cover.src })}
                        title={cover.label}
                        className={`aspect-square overflow-hidden rounded-lg border-2 transition-colors ${
                          selectedSong.coverImage === cover.src ? "border-[#D4943A]" : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={cover.src} alt={cover.label} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={artistLine}
                      onChange={(e) => setArtistLine(e.target.value)}
                      placeholder="Artist / Label line"
                      className="rounded-lg border border-[#262A34] bg-[#0D0E11] px-3 py-1.5 text-xs text-[#F2F0EC]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-[#C5C4C0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showCoverTitle}
                          onChange={(e) => setShowCoverTitle(e.target.checked)}
                          className="accent-[#D4943A]"
                        />
                        Title overlay
                      </label>
                      <input
                        type="color"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        aria-label="Cover accent color"
                        className="h-7 w-7 rounded border border-[#262A34] bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* AI Music Video Storyboard */}
              <section className="rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-[#D4943A]" />
                    <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">Music video storyboard</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateStoryboard}
                    disabled={storyLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#262A34] bg-[#1B1E25] px-3 py-1.5 text-xs font-medium text-[#F2F0EC] hover:border-[#D4943A] disabled:opacity-50"
                  >
                    {storyLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {selectedSong.storyboard ? "Regenerate" : "Create scenes"}
                  </button>
                </div>

                {storyError && <p className="text-xs text-[#FCA5A5]">{storyError}</p>}

                {selectedSong.storyboard && selectedSong.storyboard.length > 0 ? (
                  <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                    {selectedSong.storyboard.map((scene) => (
                      <div key={scene.sceneNumber} className="border-t border-[#262A34] pt-3 first:border-t-0 first:pt-0 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#D4943A]">
                            Scene {scene.sceneNumber} · {scene.section}
                          </span>
                          <span className="font-mono tabular-nums text-[#9B9A96]">{scene.timecode}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#F2F0EC]">{scene.visualDescription}</p>
                        <div className="text-[11px] text-[#9B9A96]">
                          {scene.cameraMovement} · {scene.lightingPalette}
                        </div>
                      </div>
                    ))}
                    {selectedSong.promoCaption && (
                      <div className="border-t border-[#262A34] pt-3 text-xs text-[#9B9A96]">
                        <span className="font-semibold text-[#F2F0EC]">Social promo caption: </span>
                        {selectedSong.promoCaption}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#9B9A96]">
                    Generate a 6-scene director&apos;s treatment synced to {selectedSong.title}&apos;s lyrics,
                    tempo, and cultural atmosphere.
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
