import { useEffect, useRef, useState } from "react";
import { CreateView } from "./components/CreateView";
import { LibraryView } from "./components/LibraryView";
import { LyricsView } from "./components/LyricsView";
import { PlansView } from "./components/PlansView";
import { PlayerBar } from "./components/PlayerBar";
import { StudioView } from "./components/StudioView";
import { TopBar } from "./components/TopBar";
import { INITIAL_LIBRARY_SONGS } from "./data/catalog";
import {
  DEFAULT_FX,
  DEFAULT_MIXER,
  renderSongToWavBlob,
  slugifyFilename,
  StudioAudioEngine,
  triggerDownload,
} from "./lib/audioEngine";
import { formatLyricsAsText } from "./lib/coverCanvas";
import { MasterFxState, MixerMap, NavSection, SongProduction, StemId } from "./types";

const STORAGE_SONGS_KEY = "musicgenius_library_v1";
const STORAGE_PLAN_KEY = "musicgenius_plan_v1";

function loadSongsFromStorage(): SongProduction[] {
  try {
    const raw = localStorage.getItem(STORAGE_SONGS_KEY);
    if (!raw) return INITIAL_LIBRARY_SONGS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to curated seed tracks
  }
  return INITIAL_LIBRARY_SONGS;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>("create");
  const [songs, setSongs] = useState<SongProduction[]>(() => loadSongsFromStorage());
  const [activeSongId, setActiveSongId] = useState<string>(() => loadSongsFromStorage()[0]?.id ?? "");
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    () => localStorage.getItem(STORAGE_PLAN_KEY) || "free"
  );

  const [mixer, setMixer] = useState<MixerMap>(DEFAULT_MIXER);
  const [fx, setFx] = useState<MasterFxState>(DEFAULT_FX);
  const [masterVolume, setMasterVolume] = useState(0.82);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const engineRef = useRef<StudioAudioEngine | null>(null);

  const activeSong = songs.find((s) => s.id === activeSongId) ?? songs[0] ?? null;

  useEffect(() => {
    const engine = new StudioAudioEngine();
    engine.setStepListener((step) => setCurrentStep(step));
    engineRef.current = engine;
    return () => {
      engine.stop();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SONGS_KEY, JSON.stringify(songs));
    } catch {
      // Ignore storage quota issues
    }
  }, [songs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAN_KEY, selectedPlanId);
    } catch {
      // Ignore storage quota issues
    }
  }, [selectedPlanId]);

  useEffect(() => {
    if (activeSong && engineRef.current) {
      engineRef.current.updateState(activeSong, mixer, fx, masterVolume);
    }
  }, [activeSong, mixer, fx, masterVolume]);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleTogglePlay = async (targetSong?: SongProduction) => {
    const engine = engineRef.current;
    if (!engine) return;
    const songToPlay = targetSong ?? activeSong;
    if (!songToPlay) return;

    if (targetSong && targetSong.id !== activeSongId) {
      setActiveSongId(targetSong.id);
      setCurrentStep(0);
      await engine.start(songToPlay, mixer, fx, masterVolume, 0);
      setIsPlaying(true);
      return;
    }

    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      await engine.start(songToPlay, mixer, fx, masterVolume, currentStep);
      setIsPlaying(true);
    }
  };

  const handleSeek = (step: number) => {
    setCurrentStep(step);
    engineRef.current?.seek(step);
  };

  const handleSongCreated = (song: SongProduction) => {
    setSongs((prev) => [song, ...prev]);
    setActiveSongId(song.id);
    setCurrentStep(0);
    showToast(`Saved "${song.title}" to your library.`);
  };

  const handleUpdateSong = (updated: SongProduction) => {
    setSongs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDuplicateSong = (song: SongProduction) => {
    const copy: SongProduction = {
      ...song,
      id: `song-${Date.now()}`,
      title: `${song.title} (Remix)`,
      createdAt: new Date().toISOString(),
      isExample: false,
    };
    setSongs((prev) => [copy, ...prev]);
    setActiveSongId(copy.id);
    showToast(`Created remix copy "${copy.title}".`);
  };

  const handleDeleteSong = (songId: string) => {
    setSongs((prev) => {
      const next = prev.filter((s) => s.id !== songId);
      if (activeSongId === songId) {
        engineRef.current?.stop();
        setIsPlaying(false);
        setActiveSongId(next[0]?.id ?? "");
      }
      return next;
    });
    showToast("Track removed from local library.");
  };

  const handleOpenStudio = (song: SongProduction) => {
    setActiveSongId(song.id);
    setActiveSection("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportWav = async (song: SongProduction, isolateStem?: StemId) => {
    setIsExporting(true);
    try {
      const wavBlob = await renderSongToWavBlob(song, mixer, fx, 8, isolateStem);
      const suffix = isolateStem ? `-${isolateStem}-stem` : "-mix";
      triggerDownload(wavBlob, `${slugifyFilename(song.title)}${suffix}.wav`);
      showToast(`Exported ${isolateStem ? `${isolateStem} stem` : "full arrangement"} WAV.`);
    } catch {
      showToast("Unable to export WAV in this browser.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportLyrics = (song: SongProduction) => {
    const text = formatLyricsAsText(song);
    triggerDownload(new Blob([text], { type: "text/plain;charset=utf-8" }), `${slugifyFilename(song.title)}-lyrics.txt`);
    showToast(`Exported lyrics for "${song.title}".`);
  };

  const handleMixerChange = (stemId: StemId, patch: Partial<MixerMap[StemId]>) => {
    setMixer((prev) => ({
      ...prev,
      [stemId]: { ...prev[stemId], ...patch },
    }));
  };

  const handleFxChange = (patch: Partial<MasterFxState>) => {
    setFx((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="min-h-screen bg-[#0D0E11] text-[#F2F0EC] flex flex-col">
      <TopBar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onNewSong={() => {
          setActiveSection("create");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {notice && (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 rounded-lg border border-[#D4943A]/50 bg-[#1B1E25] px-4 py-2.5 text-xs font-medium text-[#F2F0EC] shadow-lg"
        >
          {notice}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-10 pt-8 pb-28">
        {activeSection === "create" && (
          <CreateView
            activeSong={activeSong}
            isPlaying={isPlaying}
            analyser={engineRef.current?.analyser ?? null}
            isExporting={isExporting}
            onSongCreated={handleSongCreated}
            onPlaySong={handleTogglePlay}
            onOpenStudio={handleOpenStudio}
            onExportWav={handleExportWav}
            onExportLyrics={handleExportLyrics}
          />
        )}

        {activeSection === "lyrics" && <LyricsView />}

        {activeSection === "studio" && activeSong && (
          <StudioView
            song={activeSong}
            isPlaying={isPlaying}
            currentStep={currentStep}
            mixer={mixer}
            fx={fx}
            analyser={engineRef.current?.analyser ?? null}
            isExporting={isExporting}
            onTogglePlay={() => handleTogglePlay()}
            onUpdateSong={handleUpdateSong}
            onMixerChange={handleMixerChange}
            onFxChange={handleFxChange}
            onResetFx={() => setFx(DEFAULT_FX)}
            onExportWav={handleExportWav}
          />
        )}

        {activeSection === "studio" && !activeSong && (
          <div className="rounded-2xl border border-[#262A34] bg-[#14161B] p-12 text-center space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#F2F0EC]">No track loaded</h2>
            <p className="text-sm text-[#9B9A96]">Create or select a song from your Library to open the multitrack studio.</p>
            <button
              type="button"
              onClick={() => setActiveSection("create")}
              className="rounded-lg bg-[#D4943A] px-4 py-2 text-sm font-semibold text-[#0D0E11]"
            >
              Go to Create
            </button>
          </div>
        )}

        {activeSection === "library" && (
          <LibraryView
            songs={songs}
            activeSong={activeSong}
            isPlaying={isPlaying}
            isExporting={isExporting}
            onPlaySong={handleTogglePlay}
            onOpenStudio={handleOpenStudio}
            onDuplicateSong={handleDuplicateSong}
            onDeleteSong={handleDeleteSong}
            onUpdateSong={handleUpdateSong}
            onExportWav={handleExportWav}
          />
        )}

        {activeSection === "plans" && (
          <PlansView
            selectedPlanId={selectedPlanId}
            onSelectPlan={(planId) => {
              setSelectedPlanId(planId);
              showToast(`Workspace set to ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan.`);
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#262A34] bg-[#0D0E11] pb-20">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 lg:px-10 py-6 text-xs text-[#9B9A96]">
          <span>MUSICGENIUS AI — Your Ideas. Your Music. Your World.</span>
          <span>Project founded by Nayituriki Emmanuel</span>
        </div>
      </footer>

      <PlayerBar
        song={activeSong}
        isPlaying={isPlaying}
        currentStep={currentStep}
        masterVolume={masterVolume}
        isExporting={isExporting}
        onTogglePlay={() => handleTogglePlay()}
        onSeek={handleSeek}
        onVolumeChange={setMasterVolume}
        onOpenStudio={() => {
          if (activeSong) handleOpenStudio(activeSong);
        }}
        onExportWav={() => {
          if (activeSong) handleExportWav(activeSong);
        }}
      />
    </div>
  );
}
