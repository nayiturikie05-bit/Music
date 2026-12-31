import { SongProduction } from "../types";

export async function renderAlbumCoverPng(
  song: SongProduction,
  options: {
    showTitle: boolean;
    accentColor: string;
    artistLine: string;
  }
): Promise<Blob | null> {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#0D0E11";
  ctx.fillRect(0, 0, size, size);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = song.coverImage;
    });
    const ratio = Math.max(size / img.width, size / img.height);
    const drawW = img.width * ratio;
    const drawH = img.height * ratio;
    ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
  } catch {
    // Graceful gradient fallback if image fails to load
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#1C1917");
    grad.addColorStop(0.5, "#3D2B18");
    grad.addColorStop(1, "#0D0E11");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Contrast scrim for sleeve typography
  const scrim = ctx.createLinearGradient(0, size * 0.42, 0, size);
  scrim.addColorStop(0, "rgba(13,14,17,0)");
  scrim.addColorStop(0.55, "rgba(13,14,17,0.62)");
  scrim.addColorStop(1, "rgba(13,14,17,0.92)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, size, size);

  if (options.showTitle) {
    // Subtle hairline accent rule
    ctx.fillStyle = options.accentColor || "#D4943A";
    ctx.fillRect(72, size - 252, 64, 4);

    // Kicker metadata
    ctx.font = "500 22px 'DM Sans', sans-serif";
    ctx.fillStyle = "rgba(242,240,236,0.78)";
    ctx.fillText(`${song.genre}  ·  ${song.language}  ·  ${song.bpm} BPM`, 72, size - 208);

    // Song title
    ctx.font = "700 68px 'Outfit', sans-serif";
    ctx.fillStyle = "#F2F0EC";
    const title = song.title.length > 26 ? `${song.title.slice(0, 26)}…` : song.title;
    ctx.fillText(title, 72, size - 130);

    // Artist & brand footer
    ctx.font = "500 24px 'DM Sans', sans-serif";
    ctx.fillStyle = "rgba(242,240,236,0.7)";
    ctx.fillText(options.artistLine || "MUSICGENIUS AI", 72, size - 78);
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

export function formatLyricsAsText(song: SongProduction): string {
  const lines: string[] = [
    song.title.toUpperCase(),
    song.subtitle,
    `${song.genre} | ${song.language} | ${song.vocalType} | ${song.bpm} BPM | ${song.musicalKey}`,
    `Chords: ${song.chords.map((c) => c.symbol).join(" - ")}`,
    `Created with MUSICGENIUS AI — Your Ideas. Your Music. Your World.`,
    "",
  ];

  if (song.lyrics.length === 0) {
    lines.push("[Instrumental Arrangement]");
  } else {
    for (const section of song.lyrics) {
      lines.push(`[${section.label}]`);
      for (const l of section.lines) lines.push(l);
      if (section.deliveryNote) lines.push(`(${section.deliveryNote})`);
      lines.push("");
    }
  }

  if (song.pronunciationGuide) {
    lines.push("--- Pronunciation & Rhythm Guide ---");
    lines.push(song.pronunciationGuide);
    lines.push("");
  }

  if (song.arrangementNotes.length > 0) {
    lines.push("--- Arrangement Notes ---");
    song.arrangementNotes.forEach((n) => lines.push(`- ${n}`));
    lines.push("");
  }

  return lines.join("\n");
}
