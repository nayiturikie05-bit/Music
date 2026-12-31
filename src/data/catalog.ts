import { PricingTier, SongProduction, VocalType, CreationMode } from "../types";

export const HERO_IMAGE = "/src/assets/images/hero_studio_console_1798668722473.jpg";

export const COVER_IMAGES = [
  {
    id: "rwanda",
    label: "Misty Hills Dawn",
    src: "/src/assets/images/cover_kinyarwanda_anthem_1798668722153.jpg",
  },
  {
    id: "afrobeat",
    label: "Drum & Brass",
    src: "/src/assets/images/cover_afrobeat_nights_1798668723440.jpg",
  },
  {
    id: "gospel",
    label: "Sanctuary Grand",
    src: "/src/assets/images/cover_gospel_choir_1798668724111.jpg",
  },
  {
    id: "orchestral",
    label: "Horn & Timpani",
    src: "/src/assets/images/cover_orchestral_military_1798668724495.jpg",
  },
];

export const MUSIC_STYLES = [
  "Afrobeat",
  "Hip-hop",
  "Military Orchestral",
  "Gospel",
  "Choir",
  "Amapiano",
  "Rap",
  "Traditional African",
  "Country",
  "Jazz",
  "Classical",
  "Rock",
  "Pop",
  "Electronic",
  "R&B",
  "World Music",
];

export const WORLD_LANGUAGES = [
  { name: "Kinyarwanda", ttsCode: "" },
  { name: "English", ttsCode: "en-US" },
  { name: "French", ttsCode: "fr-FR" },
  { name: "Swahili", ttsCode: "" },
  { name: "Arabic", ttsCode: "ar-XA" },
  { name: "Hebrew", ttsCode: "" },
  { name: "German", ttsCode: "de-DE" },
  { name: "Spanish", ttsCode: "es-ES" },
  { name: "Portuguese", ttsCode: "pt-BR" },
  { name: "Zulu", ttsCode: "" },
  { name: "Chinese", ttsCode: "cmn-CN" },
  { name: "Japanese", ttsCode: "ja-JP" },
];

export const VOCAL_TYPES: VocalType[] = [
  "Male vocals",
  "Female vocals",
  "Duet",
  "Choir",
  "Instrumental only",
];

export const CREATION_MODES: CreationMode[] = [
  "Full song",
  "Instrumental",
  "Lyrics",
];

export const QUICK_PROMPTS = [
  {
    label: "Kinyarwanda anthem",
    genre: "Hip-hop",
    language: "Kinyarwanda",
    vocalType: "Male vocals" as VocalType,
    prompt: "Create a powerful military hip-hop song in Kinyarwanda about hope, courage, unity and Rwanda.",
  },
  {
    label: "Afrobeat unity groove",
    genre: "Afrobeat",
    language: "Kinyarwanda",
    vocalType: "Duet" as VocalType,
    prompt: "Create an inspirational Afrobeat song about unity, sunrise over the hills, and building the future together in Kinyarwanda.",
  },
  {
    label: "Swahili gospel choir",
    genre: "Gospel",
    language: "Swahili",
    vocalType: "Choir" as VocalType,
    prompt: "Compose an uplifting Swahili gospel choir anthem about gratitude, peace, and steady faith with warm grand piano and full harmonies.",
  },
  {
    label: "French midnight jazz",
    genre: "Jazz",
    language: "French",
    vocalType: "Female vocals" as VocalType,
    prompt: "Write a tender late-night acoustic jazz ballad in French about city lights, memory, and returning home.",
  },
];

export const INITIAL_LIBRARY_SONGS: SongProduction[] = [
  {
    id: "seed-rwanda-courage",
    title: "Umutima w'Ubutwari",
    subtitle: "Heart of Courage — Military Hip-Hop Anthem",
    prompt: "Create a powerful military hip-hop song in Kinyarwanda about hope, courage, unity and Rwanda.",
    genre: "Hip-hop",
    language: "Kinyarwanda",
    vocalType: "Male vocals",
    creationMode: "Full song",
    mood: "Heroic & Resolute",
    bpm: 94,
    musicalKey: "D minor",
    scale: "minor",
    timeSignature: "4/4",
    durationEstimate: "3:42",
    chords: [
      { symbol: "Dm", rootMidi: 50, quality: "min" },
      { symbol: "Bb", rootMidi: 58, quality: "maj" },
      { symbol: "C", rootMidi: 60, quality: "maj" },
      { symbol: "A7", rootMidi: 57, quality: "dom7" },
    ],
    drumPattern: {
      kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      perc: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    },
    bassLine: [0, -1, -1, 0, -1, -1, 7, -1, 0, -1, -1, 3, -1, 5, -1, -1],
    leadPattern: [0, -1, -1, 2, 4, -1, 3, -1, 2, -1, 0, -1, 4, -1, 2, -1],
    lyrics: [
      {
        label: "Intro",
        lines: [
          "Imisozi igihumbi iraririmba,",
          "Tugendane ubumwe, tugendane icyizere.",
        ],
        deliveryNote: "Low cinematic timpani swell with steady spoken entrance.",
      },
      {
        label: "Verse 1",
        lines: [
          "Mu gitondo kare izuba rirashe,",
          "Umutima w'ubutwari urabyutse rwose.",
          "Duhagaze bwuma twunze ubumwe bwacu,",
          "Twubaka ejo heza h'u Rwanda rwacu.",
        ],
        deliveryNote: "Crisp marching cadence locked tight to the snare.",
      },
      {
        label: "Chorus",
        lines: [
          "Tubane mu mahoro, dukomere mu ntego,",
          "U Rwanda rutekanye ni rwo rumuri rwacu!",
          "Nta cyaduhungabanya turi hamwe rwose,",
          "Icyizere cy'ejo kiyobora intambwe zacu!",
        ],
        deliveryNote: "Wide octave backing vocal reinforcement with brass hits.",
      },
      {
        label: "Bridge",
        lines: [
          "Ingoma zivuge, amajwi ahuze,",
          "Urugendo ni rumwe, intsinzi iri imbere.",
        ],
        deliveryNote: "Drop bass for 4 bars, spotlight marching percussion and horn swell.",
      },
    ],
    pronunciationGuide:
      "Kinyarwanda vowels are pure and consistent: 'a' as in father, 'e' as in bed, 'i' as in see, 'o' as in more, 'u' as in flute. Keep syllable rhythm crisp and even across each bar, emphasizing the penultimate syllable slightly.",
    vocalDirection:
      "Commanding baritone lead with grounded chest resonance; bring in warm call-and-response group shouts on the chorus downbeats.",
    arrangementNotes: [
      "Open with 4-bar marching timpani and brass drone in D minor.",
      "Introduce snappy boom-bap snare ghost notes on step 16 to propel the verse forward.",
      "Layer low octave French horn chords underneath the chorus for stately weight.",
      "Strip the drums halfway through the bridge before a full-ensemble finale.",
    ],
    mixingNotes: [
      "High-pass non-bass stems around 110 Hz so the kick and sub-bass remain tight.",
      "Sidechain the ensemble pad gently (-3 dB) to the kick for rhythmic clarity.",
      "Add subtle 1.6s hall reverb on brass and snares to place the performance in a wide courtyard.",
    ],
    coverImage: COVER_IMAGES[0].src,
    createdAt: "2026-12-28T09:00:00Z",
    isExample: true,
  },
  {
    id: "seed-afrobeat-sunrise",
    title: "Umucyo wa Kigali",
    subtitle: "Light of Morning — Inspirational Afrobeat",
    prompt: "Create an inspirational Afrobeat song about unity and hope in Kinyarwanda.",
    genre: "Afrobeat",
    language: "Kinyarwanda",
    vocalType: "Duet",
    creationMode: "Full song",
    mood: "Joyful & Uplifting",
    bpm: 112,
    musicalKey: "G major",
    scale: "major",
    timeSignature: "4/4",
    durationEstimate: "3:18",
    chords: [
      { symbol: "Gmaj7", rootMidi: 55, quality: "maj7" },
      { symbol: "Em7", rootMidi: 52, quality: "min7" },
      { symbol: "Cmaj7", rootMidi: 48, quality: "maj7" },
      { symbol: "D", rootMidi: 50, quality: "maj" },
    ],
    drumPattern: {
      kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      snare: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
      hat: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
      perc: [0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0],
    },
    bassLine: [0, -1, 0, -1, -1, 7, -1, 5, 0, -1, -1, 4, -1, 7, -1, -1],
    leadPattern: [0, 2, -1, 4, -1, 2, 5, -1, 4, -1, 2, -1, 0, -1, 4, -1],
    lyrics: [
      {
        label: "Verse 1",
        lines: [
          "Umucyo w'umuseke ukubitse ku mpinga,",
          "Twese dufatanye urugendo ruroroshye.",
          "Inseko z'abana zitunga umujyi wacu,",
          "Urukundo n'amahoro bihora mu nzu zacu.",
        ],
        deliveryNote: "Light melodic bounce over rimshots and plucked keys.",
      },
      {
        label: "Chorus",
        lines: [
          "Twishime, turirimbe, turi umwe!",
          "Umucyo wa Kigali uraka kuri twese.",
          "Duterane inkunga, ejo ni heza,",
          "Mu njyana y'ibyishimo twubake isi nshya!",
        ],
        deliveryNote: "Warm male/female duet trading harmony thirds.",
      },
    ],
    pronunciationGuide:
      "Smooth legato phrasing across the 3-3-2 Afrobeat syncopation. Glide naturally between vowel pairs without hard glottal stops.",
    vocalDirection:
      "Bright, smiling duet tones. Verse 1 solo lead, Chorus layered in thirds with handclap ambience.",
    arrangementNotes: [
      "Lock the rimshot and shaker pattern together to establish the swinging Afrobeat pocket.",
      "Let the Rhodes chord voicings ring offbeat on beats 2 and 4.",
      "Introduce short bright horn stabs responding after each chorus vocal phrase.",
    ],
    mixingNotes: [
      "Carve a gentle dip around 300 Hz in the keys to make space for warm duet vocals.",
      "Pan percussion shakers slightly left/right for wide sunlit stereo movement.",
    ],
    coverImage: COVER_IMAGES[1].src,
    createdAt: "2026-12-27T14:20:00Z",
    isExample: true,
  },
  {
    id: "seed-gospel-sanctuary",
    title: "Neema ya Asubuhi",
    subtitle: "Morning Grace — Swahili Gospel Choir",
    prompt: "Compose an uplifting Swahili gospel choir anthem about gratitude and peace.",
    genre: "Gospel",
    language: "Swahili",
    vocalType: "Choir",
    creationMode: "Full song",
    mood: "Reverent & Soaring",
    bpm: 78,
    musicalKey: "Eb major",
    scale: "major",
    timeSignature: "4/4",
    durationEstimate: "4:06",
    chords: [
      { symbol: "Ebmaj7", rootMidi: 51, quality: "maj7" },
      { symbol: "Abmaj7", rootMidi: 56, quality: "maj7" },
      { symbol: "Cm7", rootMidi: 48, quality: "min7" },
      { symbol: "Bb7", rootMidi: 58, quality: "dom7" },
    ],
    drumPattern: {
      kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      perc: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    },
    bassLine: [0, -1, -1, -1, 0, -1, 7, -1, 0, -1, 5, -1, 7, -1, -1, -1],
    leadPattern: [4, -1, 2, -1, 0, -1, 2, 4, 5, -1, 4, -1, 2, -1, 0, -1],
    lyrics: [
      {
        label: "Verse 1",
        lines: [
          "Asubuhi njema imefika kwa neema,",
          "Amani yako inajaza mioyo yetu.",
          "Tunaimba sifa kwa sauti ya pamoja,",
          "Asante kwa mwanga unaotuongoza.",
        ],
        deliveryNote: "Solo grand piano accompaniment with gentle soprano opening.",
      },
      {
        label: "Chorus",
        lines: [
          "Neema, neema ya asubuhi,",
          "Inatuinua juu, inatupa tumaini.",
          "Kwa moyo wa shukrani tunakushukuru,",
          "Wimbo wetu ni wa amani milele.",
        ],
        deliveryNote: "Full SATB choir enters with rich open voicings.",
      },
    ],
    pronunciationGuide:
      "Swahili is phonetic: every vowel is pronounced cleanly (a=ah, e=eh, i=ee, o=oh, u=oo). Stress rests consistently on the second-to-last syllable.",
    vocalDirection:
      "Lush four-part choir harmonies swelling dynamically from whisper-soft verses to a soaring, resonant chorus.",
    arrangementNotes: [
      "Begin with grand piano arpeggios and warm organ swell.",
      "Add restrained snare and warm bass on the second verse to build emotional momentum.",
      "Modulate up one half-step for the final repeating chorus if extending the arrangement.",
    ],
    mixingNotes: [
      "Capture wide stereo choir depth with gentle 2.4s cathedral tail reverb.",
      "Roll off harsh 3.5 kHz resonances on ensemble swells for warmth.",
    ],
    coverImage: COVER_IMAGES[2].src,
    createdAt: "2026-12-26T18:10:00Z",
    isExample: true,
  },
  {
    id: "seed-orchestral-march",
    title: "Brass & Horizon",
    subtitle: "Ceremonial Military Orchestral Suite",
    prompt: "Create a dramatic orchestral military instrumental with French horns, timpani, and strings.",
    genre: "Military Orchestral",
    language: "English",
    vocalType: "Instrumental only",
    creationMode: "Instrumental",
    mood: "Majestic & Cinematic",
    bpm: 104,
    musicalKey: "C minor",
    scale: "minor",
    timeSignature: "4/4",
    durationEstimate: "2:56",
    chords: [
      { symbol: "Cm", rootMidi: 48, quality: "min" },
      { symbol: "Ab", rootMidi: 56, quality: "maj" },
      { symbol: "Fm", rootMidi: 53, quality: "min" },
      { symbol: "G7", rootMidi: 55, quality: "dom7" },
    ],
    drumPattern: {
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0],
      hat: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      perc: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    },
    bassLine: [0, -1, 0, -1, 0, -1, 7, -1, 0, -1, 0, -1, 7, 5, 3, -1],
    leadPattern: [0, -1, 4, -1, 3, -1, 2, -1, 5, -1, 4, -1, 2, -1, 0, -1],
    lyrics: [],
    pronunciationGuide: "Pure instrumental arrangement — no spoken or sung lyrics required.",
    vocalDirection: "Instrumental only. Optionally introduce wordless choir pads on bars 17–24.",
    arrangementNotes: [
      "Establish a crisp marching snare pulse beneath low timpani accents.",
      "Double the main horn motif an octave apart in the ensemble stem for cinematic breadth.",
      "Build dynamic contrast using mute/solo toggles on the lead and bass stems.",
    ],
    mixingNotes: [
      "Keep low-end brass and timpani centered below 140 Hz.",
      "Give the master bus gentle 2:1 glue compression and avoid over-limiting transients.",
    ],
    coverImage: COVER_IMAGES[3].src,
    createdAt: "2026-12-25T11:45:00Z",
    isExample: true,
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    audience: "For exploring songwriting ideas",
    monthlyPrice: "$0",
    annualPrice: "$0",
    generationsLimit: "10 AI blueprints / month",
    audioExports: "Web Audio WAV previews",
    commercialRights: "Personal & non-commercial only",
    highlights: [
      "Multilingual AI lyrics writer & translator",
      "5-stem Web Audio arrangement studio",
      "Spoken lyric recital preview (TTS)",
      "Local browser library & album cover PNG",
    ],
  },
  {
    id: "creator",
    name: "Creator",
    audience: "For solo artists & content creators",
    monthlyPrice: "$14",
    annualPrice: "$11",
    generationsLimit: "100 song productions / month",
    audioExports: "WAV & MP3 mixes + individual stems",
    commercialRights: "Social media & indie release license",
    highlights: [
      "Priority generation queue",
      "Extended song sections & remix blueprints",
      "Custom lyric video storyboards",
      "Attribution-free personal releases",
    ],
  },
  {
    id: "professional",
    name: "Professional",
    audience: "For producers, churches & filmmakers",
    monthlyPrice: "$34",
    annualPrice: "$27",
    generationsLimit: "400 song productions / month",
    audioExports: "Lossless 24-bit WAV + separated stems",
    commercialRights: "Full commercial licensing & client sync",
    highlights: [
      "Commercial release clearance certificate",
      "Multitrack vocal recording & master EQ export",
      "Choir & orchestral arrangement presets",
      "Priority licensed vocal engine integration",
    ],
  },
  {
    id: "studio",
    name: "Studio",
    audience: "For music schools & creative teams",
    monthlyPrice: "$79",
    annualPrice: "$63",
    generationsLimit: "1,500 song productions / month",
    audioExports: "Unlimited stems & batch archival export",
    commercialRights: "Multi-seat commercial license",
    highlights: [
      "Shared team workspaces (up to 10 seats)",
      "Brand & catalog rights tracking",
      "Dedicated project version history",
      "Onboarding support for ensembles & labs",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    audience: "For broadcasters & global platforms",
    monthlyPrice: "Custom",
    annualPrice: "Custom",
    generationsLimit: "High-volume SLA allocation",
    audioExports: "API-delivered lossless stems",
    commercialRights: "Custom indemnity & enterprise contract",
    highlights: [
      "Dedicated API & SSO integrations",
      "Custom voice consent governance",
      "Regional cloud storage & data residency",
      "24/7 engineering solutions architect",
    ],
  },
];

export const PLATFORM_ARCHITECTURE = [
  { layer: "Web Studio", stack: "React / Next.js · TypeScript · Tailwind CSS" },
  { layer: "Mobile App", stack: "Flutter (planned cross-platform roadmap)" },
  { layer: "Backend Services", stack: "Express API · Python / FastAPI roadmap" },
  { layer: "AI Songwriting & Recital", stack: "Gemini Helium & Gemini 3.8 TTS" },
  { layer: "Audio Engine", stack: "Web Audio API multitrack synth & WAV renderer" },
  { layer: "Persistence & Storage", stack: "Local library now · PostgreSQL / Blob Storage roadmap" },
  { layer: "Security & Licensing", stack: "OAuth · Explicit voice consent · Copyright ledger" },
];
