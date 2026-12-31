import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: "2mb" }));

// Shared server-side Gemini client (gemini-helium — default text/structuring model)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

// Dedicated v1beta client for TTS spoken-word lyric recital (gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

function extractApiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; code?: number; message?: string };
  const raw = e?.message || "Unexpected server error.";
  const status =
    typeof e?.status === "number" && e.status >= 400 && e.status < 600
      ? e.status
      : raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED")
        ? 403
        : raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")
          ? 429
          : 500;
  return { status, message: raw };
}

function clampInt(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function normalizeStepArray(arr: unknown, length: number, min: number, max: number, fallback: number[]): number[] {
  if (!Array.isArray(arr) || arr.length === 0) return fallback;
  const out: number[] = [];
  for (let i = 0; i < length; i++) {
    const val = Number(arr[i % arr.length]);
    if (!Number.isFinite(val)) out.push(fallback[i % fallback.length]);
    else out.push(Math.max(min, Math.min(max, Math.round(val))));
  }
  return out;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    engines: {
      songwriting: "gemini-helium",
      recitalTts: "gemini-3.8-flash-lite-tts",
      audioPlayback: "web-audio-api",
    },
  });
});

// Compose complete original Song Blueprint (lyrics + chords + 16-step groove + production notes)
app.post("/api/songs/compose", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(403).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
    }

    const { prompt, genre, language, vocalType, creationMode } = req.body ?? {};
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Please describe your song before generating." });
    }

    const safePrompt = prompt.trim().slice(0, 1200);
    const safeGenre = String(genre || "Afrobeat").slice(0, 80);
    const safeLanguage = String(language || "English").slice(0, 60);
    const safeVocalType = String(vocalType || "Male vocals").slice(0, 40);
    const safeMode = String(creationMode || "Full song").slice(0, 40);

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction:
        "You are a world-class multilingual songwriter, music theorist, and record producer for MUSICGENIUS AI. " +
        "Compose authentic, culturally grounded original music blueprints. " +
        "Never copy or imitate copyrighted songs or living artists' voices. " +
        "Write natural, singable lyrics genuinely in the requested language (for Kinyarwanda, Swahili, French, Arabic, Hebrew, Zulu, Chinese, Japanese, Spanish, Portuguese, German, etc., write authentic idiomatic phrasing and provide practical English phonetic/rhythm guidance). " +
        "Design a playable 4-chord progression with accurate MIDI roots between 48 (C3) and 64 (E4) and genre-authentic 16-step drum, bass, and lead patterns.",
      input:
        `Create an original song blueprint.\n` +
        `Description: ${safePrompt}\n` +
        `Genre: ${safeGenre}\n` +
        `Language: ${safeLanguage}\n` +
        `Vocal Type: ${safeVocalType}\n` +
        `Creation Mode: ${safeMode}\n\n` +
        `Rules:\n` +
        `- Provide exactly 4 chords suitable for ${safeGenre}. rootMidi must be an integer 48..64.\n` +
        `- Each drumPattern array (kick, snare, hat, perc) must have exactly 16 integers (0 or 1).\n` +
        `- bassLine must have exactly 16 integers (-1 for rest, or semitone offset 0..12 above the active chord root).\n` +
        `- leadPattern must have exactly 16 integers (-1 for rest, or scale degree 0..7).\n` +
        `- If Creation Mode is "Instrumental", keep lyrics empty array and focus deeply on arrangementNotes and mixingNotes.\n` +
        `- Otherwise provide rich sections: Intro, Verse 1, Chorus, Verse 2, Bridge, Chorus, Outro with 3 to 6 singable lines per main section.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            subtitle: { type: "string" },
            mood: { type: "string" },
            bpm: { type: "integer" },
            musicalKey: { type: "string" },
            scale: { type: "string", enum: ["major", "minor", "pentatonic", "dorian", "phrygian"] },
            timeSignature: { type: "string" },
            durationEstimate: { type: "string" },
            chords: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  symbol: { type: "string" },
                  rootMidi: { type: "integer" },
                  quality: { type: "string", enum: ["maj", "min", "maj7", "min7", "dom7", "sus4"] },
                },
                required: ["symbol", "rootMidi", "quality"],
              },
            },
            drumPattern: {
              type: "object",
              properties: {
                kick: { type: "array", items: { type: "integer" } },
                snare: { type: "array", items: { type: "integer" } },
                hat: { type: "array", items: { type: "integer" } },
                perc: { type: "array", items: { type: "integer" } },
              },
              required: ["kick", "snare", "hat", "perc"],
            },
            bassLine: { type: "array", items: { type: "integer" } },
            leadPattern: { type: "array", items: { type: "integer" } },
            lyrics: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  lines: { type: "array", items: { type: "string" } },
                  deliveryNote: { type: "string" },
                },
                required: ["label", "lines"],
              },
            },
            pronunciationGuide: { type: "string" },
            vocalDirection: { type: "string" },
            arrangementNotes: { type: "array", items: { type: "string" } },
            mixingNotes: { type: "array", items: { type: "string" } },
          },
          required: [
            "title",
            "subtitle",
            "mood",
            "bpm",
            "musicalKey",
            "scale",
            "timeSignature",
            "durationEstimate",
            "chords",
            "drumPattern",
            "bassLine",
            "leadPattern",
            "lyrics",
            "pronunciationGuide",
            "vocalDirection",
            "arrangementNotes",
            "mixingNotes",
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: "No song blueprint text was returned by Gemini." });
    }

    const parsed = JSON.parse(rawText);
    const validScales = ["major", "minor", "pentatonic", "dorian", "phrygian"];
    const validQualities = ["maj", "min", "maj7", "min7", "dom7", "sus4"];

    const chords = Array.isArray(parsed.chords) && parsed.chords.length >= 2
      ? parsed.chords.slice(0, 4).map((c: Record<string, unknown>) => ({
          symbol: String(c?.symbol || "Am").slice(0, 12),
          rootMidi: clampInt(c?.rootMidi, 45, 67, 57),
          quality: validQualities.includes(String(c?.quality)) ? String(c.quality) : "min",
        }))
      : [
          { symbol: "Am", rootMidi: 57, quality: "min" },
          { symbol: "F", rootMidi: 53, quality: "maj" },
          { symbol: "C", rootMidi: 60, quality: "maj" },
          { symbol: "G", rootMidi: 55, quality: "maj" },
        ];

    const normalized = {
      title: String(parsed.title || "Untitled Composition").slice(0, 120),
      subtitle: String(parsed.subtitle || `${safeGenre} production in ${safeLanguage}`).slice(0, 180),
      mood: String(parsed.mood || "Inspiring").slice(0, 60),
      bpm: clampInt(parsed.bpm, 60, 180, 108),
      musicalKey: String(parsed.musicalKey || "A minor").slice(0, 24),
      scale: validScales.includes(String(parsed.scale)) ? String(parsed.scale) : "minor",
      timeSignature: String(parsed.timeSignature || "4/4").slice(0, 12),
      durationEstimate: String(parsed.durationEstimate || "3:24").slice(0, 16),
      chords,
      drumPattern: {
        kick: normalizeStepArray(parsed.drumPattern?.kick, 16, 0, 1, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
        snare: normalizeStepArray(parsed.drumPattern?.snare, 16, 0, 1, [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]),
        hat: normalizeStepArray(parsed.drumPattern?.hat, 16, 0, 1, [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]),
        perc: normalizeStepArray(parsed.drumPattern?.perc, 16, 0, 1, [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0]),
      },
      bassLine: normalizeStepArray(parsed.bassLine, 16, -1, 12, [0, -1, -1, 0, -1, -1, 7, -1, 0, -1, -1, 5, -1, 7, -1, -1]),
      leadPattern: normalizeStepArray(parsed.leadPattern, 16, -1, 7, [0, -1, 2, -1, 4, -1, 2, -1, 5, -1, 4, -1, 2, -1, 0, -1]),
      lyrics:
        safeMode === "Instrumental"
          ? []
          : Array.isArray(parsed.lyrics)
            ? parsed.lyrics.map((s: Record<string, unknown>) => ({
                label: String(s?.label || "Verse").slice(0, 40),
                lines: Array.isArray(s?.lines) ? s.lines.map((l) => String(l).slice(0, 220)) : [],
                deliveryNote: s?.deliveryNote ? String(s.deliveryNote).slice(0, 200) : undefined,
              }))
            : [],
      pronunciationGuide: String(parsed.pronunciationGuide || "").slice(0, 1200),
      vocalDirection: String(parsed.vocalDirection || "").slice(0, 800),
      arrangementNotes: Array.isArray(parsed.arrangementNotes)
        ? parsed.arrangementNotes.slice(0, 8).map((n: unknown) => String(n).slice(0, 300))
        : [],
      mixingNotes: Array.isArray(parsed.mixingNotes)
        ? parsed.mixingNotes.slice(0, 8).map((n: unknown) => String(n).slice(0, 300))
        : [],
    };

    return res.json(normalized);
  } catch (err) {
    const { status, message } = extractApiError(err);
    return res.status(status).json({ error: message });
  }
});

// AI Lyrics Writer / Translator / Polisher
app.post("/api/lyrics/assist", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(403).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
    }

    const { action, content, sourceLanguage, targetLanguage, genre, mood, structure } = req.body ?? {};
    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ error: "Please enter a topic, prompt, or draft lyrics." });
    }

    const safeAction = ["write", "translate", "improve"].includes(action) ? action : "write";
    const taskPrompt =
      safeAction === "translate"
        ? `Translate the following original lyrics from ${sourceLanguage || "auto-detected language"} into ${targetLanguage || "English"}. Preserve rhythm, syllable flow, singability, emotional tone, and section tags like [Verse 1], [Chorus], [Bridge]. Provide brief pronunciation and meter notes for performing in ${targetLanguage || "English"}.`
        : safeAction === "improve"
          ? `Elevate and polish the following original lyrics for a ${genre || "contemporary"} song in ${targetLanguage || "English"} with a ${mood || "heartfelt"} mood. Strengthen imagery, rhyme scheme, rhythmic cadences, and emotional punch while honoring the author's original meaning.`
          : `Write complete original song lyrics in ${targetLanguage || "English"} for a ${genre || "Afrobeat"} song with a ${mood || "uplifting"} mood. Requested structure: ${structure || "Verse 1, Chorus, Verse 2, Bridge, Chorus, Outro"}. Topic / inspiration:`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction:
        "You are a master multilingual lyricist and poet for MUSICGENIUS AI. " +
        "Produce crisp, original, culturally authentic lyrics with zero clichés and clear bracketed section headings. " +
        "Always respect copyright and never copy existing commercial songs.",
      input: `${taskPrompt}\n\n${content.trim().slice(0, 4000)}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            lyricsText: { type: "string" },
            rhythmAndPronunciationNotes: { type: "string" },
            suggestedTempoBpm: { type: "integer" },
            keyChangesOrHooks: { type: "array", items: { type: "string" } },
          },
          required: ["title", "lyricsText", "rhythmAndPronunciationNotes", "suggestedTempoBpm", "keyChangesOrHooks"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: "No lyrics output returned by Gemini." });
    }
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const { status, message } = extractApiError(err);
    return res.status(status).json({ error: message });
  }
});

// Spoken-word Lyric Recital / Pronunciation Preview via gemini-3.8-flash-lite-tts (v1beta)
app.post("/api/audio/recite", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(403).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
    }

    const { text, style, voice, languageCode } = req.body ?? {};
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "No lyrics text provided for spoken recital." });
    }

    const allowedVoices = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];
    const selectedVoice = allowedVoices.includes(voice) ? voice : "Kore";
    const cleanText = text
      .replace(/\[[^\]]+\]/g, "")
      .trim()
      .slice(0, 1400);

    if (!cleanText) {
      return res.status(400).json({ error: "Please provide lyric lines to recite." });
    }

    const speechEntry: { voice: string; language?: string } = { voice: selectedVoice };
    if (typeof languageCode === "string" && /^[a-z]{2}-[A-Z]{2}$/.test(languageCode)) {
      speechEntry.language = languageCode;
    }

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: cleanText,
          annotations: [
            {
              type: "speech_metadata",
              style: String(style || "Expressive, rhythmic spoken-word artist reading song lyrics with clear diction").slice(0, 200),
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [speechEntry],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({ error: "No audio output was returned by the TTS engine." });
    }

    // Unary default returns a complete 24kHz mono 16-bit WAV file
    const wavBuffer = Buffer.from(audio.data, "base64");
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Length", String(wavBuffer.length));
    res.setHeader("Cache-Control", "no-store");
    return res.send(wavBuffer);
  } catch (err) {
    const { status, message } = extractApiError(err);
    return res.status(status).json({ error: message });
  }
});

// AI Music Producer Mix & Remix Advice
app.post("/api/studio/remix-advice", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(403).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
    }

    const { title, genre, language, bpm, musicalKey, mood, chords, userGoal } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction:
        "You are a senior mixing, mastering, and arrangement engineer advising inside a multitrack DAW studio. Give concise, actionable, studio-accurate guidance (EQ frequencies, compression ratios, harmonic modulations, arrangement transitions).",
      input:
        `Track: ${title || "Untitled"}\n` +
        `Genre: ${genre || "Afrobeat"} | Language: ${language || "English"} | BPM: ${bpm || 108} | Key: ${musicalKey || "A minor"} | Mood: ${mood || "Inspiring"}\n` +
        `Chord progression: ${Array.isArray(chords) ? chords.join(" - ") : "Am - F - C - G"}\n` +
        `Producer request: ${String(userGoal || "Give me a remix, bridge extension, and mastering balance plan.").slice(0, 600)}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            extensionIdeas: { type: "array", items: { type: "string" } },
            modulationTip: { type: "string" },
            stemBalanceTips: { type: "array", items: { type: "string" } },
            masteringChecklist: { type: "array", items: { type: "string" } },
          },
          required: ["summary", "extensionIdeas", "modulationTip", "stemBalanceTips", "masteringChecklist"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) return res.status(502).json({ error: "No producer advice returned." });
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const { status, message } = extractApiError(err);
    return res.status(status).json({ error: message });
  }
});

// AI Music Video & Lyric Video Storyboard Generator
app.post("/api/visuals/storyboard", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(403).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
    }

    const { title, genre, language, mood, durationEstimate, lyricsPreview } = req.body ?? {};
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction:
        "You are an award-winning music video director and visual creative lead. Design culturally respectful, cinematic, filmable music video and lyric-video storyboards tailored to the song's heritage, genre, and tempo.",
      input:
        `Create a 6-scene music video & lyric video storyboard.\n` +
        `Title: ${title || "Untitled"}\n` +
        `Genre: ${genre || "Afrobeat"} | Language: ${language || "English"} | Mood: ${mood || "Inspiring"} | Length: ${durationEstimate || "3:24"}\n` +
        `Lyrics excerpt:\n${String(lyricsPreview || "Instrumental piece").slice(0, 1400)}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            scenes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  sceneNumber: { type: "integer" },
                  timecode: { type: "string" },
                  section: { type: "string" },
                  visualDescription: { type: "string" },
                  cameraMovement: { type: "string" },
                  lightingPalette: { type: "string" },
                },
                required: [
                  "sceneNumber",
                  "timecode",
                  "section",
                  "visualDescription",
                  "cameraMovement",
                  "lightingPalette",
                ],
              },
            },
            promoCaption: { type: "string" },
          },
          required: ["scenes", "promoCaption"],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) return res.status(502).json({ error: "No storyboard returned." });
    return res.json(JSON.parse(rawText));
  } catch (err) {
    const { status, message } = extractApiError(err);
    return res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === "true" ? null : {},
      },
      appType: "spa",
    });

    // HMR is disabled in this environment; serve Vite's client API without opening a WebSocket
    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(`
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MUSICGENIUS AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start MUSICGENIUS AI server:", err);
  process.exit(1);
});
