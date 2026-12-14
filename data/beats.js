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
  // Live on Payhip (2026-12-12). One Payhip product per beat; MP3 and WAV are variants on the same page.
  // Previews (2026-12-14): 45 s UNTAGGED cuts, Mel's interim call. Swap for tagged files with the same names when the tag is in.
  { id: "belikethat", title: "BELIKETHAT", bpm: 117, key: "B minor", tags: [], preview: "assets/audio/belikethat-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/wpI0E", wav: "https://shop.yeahmel.com/b/wpI0E", trackout: "" } },
  { id: "cashbuddy", title: "CASHBUDDY", bpm: 170, key: "F# minor", tags: ["trap"], preview: "assets/audio/cashbuddy-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/RXIkZ", wav: "https://shop.yeahmel.com/b/RXIkZ", trackout: "" } },
  { id: "ereoigo", title: "EREOIGO", bpm: 160, key: "C# minor", tags: ["dark", "trap"], preview: "assets/audio/ereoigo-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/Ij9fF", wav: "https://shop.yeahmel.com/b/Ij9fF", trackout: "" } },
  { id: "latenights", title: "LATENIGHTS", bpm: 172, key: "F minor", tags: [], preview: "assets/audio/latenights-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/kxf4o", wav: "https://shop.yeahmel.com/b/kxf4o", trackout: "" } },
  { id: "letsgo", title: "LETSGO", bpm: 172, key: "E minor", tags: ["hard"], preview: "assets/audio/letsgo-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/ihaJl", wav: "https://shop.yeahmel.com/b/ihaJl", trackout: "" } },
  { id: "oldways", title: "OLDWAYS", bpm: 162, key: "G minor", tags: [], preview: "assets/audio/oldways-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/Oke8v", wav: "https://shop.yeahmel.com/b/Oke8v", trackout: "" } },
  { id: "send-help", title: "SEND HELP", bpm: 135, key: "A minor", tags: ["trap"], preview: "assets/audio/send-help-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/rW8yq", wav: "https://shop.yeahmel.com/b/rW8yq", trackout: "" } },
  { id: "symetric", title: "SYMETRIC", bpm: 140, key: "A minor", tags: ["experimental"], preview: "assets/audio/symetric-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/xDtJ7", wav: "https://shop.yeahmel.com/b/xDtJ7", trackout: "" } },
  { id: "wellshit", title: "WELLSH*T", bpm: 140, key: "E major", tags: ["hard"], preview: "assets/audio/wellshit-preview.mp3", buy: { mp3: "https://shop.yeahmel.com/b/l6HO0", wav: "https://shop.yeahmel.com/b/l6HO0", trackout: "" } },
  // Not on Payhip yet (no buy links: shows "Ask about this license")
  { id: "dashboard",       title: "DASHBOARD",          bpm: 140,  key: null,       tags: ["hard"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "been-knew",       title: "BEEN KNEW",          bpm: null, key: null,       tags: ["melodic"],             preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "dodge-this",      title: "DODGE THIS",         bpm: null, key: null,       tags: ["hard"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "stamina",         title: "STAMINA",            bpm: null, key: null,       tags: ["energy"],              preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "mayne",           title: "MAYNE",              bpm: null, key: null,       tags: [],              preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "second-wind",     title: "SECOND WIND",        bpm: null, key: null,       tags: ["melodic"],             preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "road-to-riches",  title: "ROAD TO THE RICHES", bpm: null, key: null,       tags: ["motivational"],        preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "motion-sickness", title: "MOTION SICKNESS",    bpm: null, key: null,       tags: ["dark"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "what-you-say",    title: "WHAT YOU SAY",       bpm: null, key: null,       tags: ["r&b"],                 preview: "", buy: { mp3: "", wav: "", trackout: "" } },
  { id: "by-six",          title: "BY SIX",             bpm: null, key: null,       tags: ["trap"],                preview: "", buy: { mp3: "", wav: "", trackout: "" } }
];
