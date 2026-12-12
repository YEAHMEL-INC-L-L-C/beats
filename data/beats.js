/*
  BEAT CATALOG
  - One entry per beat. Order here = order in the store.
  - preview: a 30-60s TAGGED MP3 you export from FL Studio (never the full WAV).
    Put the file in assets/audio/ and write its path here.
  - buy: paste the Payhip (or other checkout) link for each license tier.
    Any tier left "" shows an "Ask about this" email button instead.
  - Only list beats you fully own (no uncleared samples).
  Starter list = the per-beat folders found in Drive > BEATS on 2026-12-11.
  BPM/key marked null are unknown: fill them in or leave null to hide.
*/
window.LICENSES = [
  {
    id: "mp3",
    name: "MP3 Lease",
    price: 25,
    includes: ["Untagged MP3", "Non-exclusive", "Up to 50,000 streams", "1 music video", "Credit: prod. YeahMel"]
  },
  {
    id: "wav",
    name: "WAV Lease",
    price: 45,
    includes: ["Untagged WAV + MP3", "Non-exclusive", "Up to 250,000 streams", "2 music videos", "Credit: prod. YeahMel"]
  },
  {
    id: "trackout",
    name: "Trackout Lease",
    price: 99,
    includes: ["WAV + MP3 + trackout stems", "Non-exclusive", "Up to 1,000,000 streams", "Unlimited music videos", "Credit: prod. YeahMel"]
  },
  {
    id: "exclusive",
    name: "Exclusive",
    price: null, // null = "Make an offer" (handled by email)
    includes: ["Full ownership terms negotiated 1:1", "Beat removed from the store", "Stems + project consult"]
  }
];

window.BEATS = [
  { id: "ereoigo",         title: "EREOIGO",            bpm: 160,  key: "C# minor", tags: ["dark", "trap"],        preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "send-help",       title: "SEND HELP",          bpm: null, key: null,       tags: ["trap"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "dashboard",       title: "DASHBOARD",          bpm: 140,  key: null,       tags: ["hard"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "been-knew",       title: "BEEN KNEW",          bpm: null, key: null,       tags: ["melodic"],             preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "dodge-this",      title: "DODGE THIS",         bpm: null, key: null,       tags: ["hard"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "stamina",         title: "STAMINA",            bpm: null, key: null,       tags: ["energy"],              preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "mayne",           title: "MAYNE",              bpm: null, key: null,       tags: ["bounce"],              preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "second-wind",     title: "SECOND WIND",        bpm: null, key: null,       tags: ["melodic"],             preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "road-to-riches",  title: "ROAD TO THE RICHES", bpm: null, key: null,       tags: ["motivational"],        preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "motion-sickness", title: "MOTION SICKNESS",    bpm: null, key: null,       tags: ["dark"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "symetric",        title: "SYMETRIC",           bpm: null, key: null,       tags: ["experimental"],        preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "what-you-say",    title: "WHAT YOU SAY",       bpm: null, key: null,       tags: ["r&b"],                 preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "by-six",          title: "BY SIX",             bpm: null, key: null,       tags: ["trap"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } }
];
