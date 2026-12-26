import { INCIDENTS, ITEMS, ROOM_META, STEPS, getCurrentStep } from './content';
import { localizedText } from './i18n';
import type { GameState, Lang, Loc } from './types';

export interface FallbackHint {
  stepId: string | null;
  text: Loc;
}

const ROOM_COMPLETE_HINT: Loc = {
  id: 'Semua tujuan di ruang ini sudah selesai. Dekati pintu, jawab pertanyaan pemahaman bila belum, lalu lanjutkan.',
  en: 'Every goal in this room is complete. Go to the door, answer the comprehension question if you have not yet, then continue.',
};

const VAULT_HINT: Loc = {
  id: 'Kamu sudah berada di Vault. Tidak ada teka-teki lagi — bawa prinsip keselamatan yang tadi kamu pelajari ke dunia nyata.',
  en: 'You are in the Vault. No more puzzles — carry the safety principles you practised into the real world.',
};

const NO_INCIDENT: Loc = { id: 'belum ada', en: 'none' };
const EMPTY_HAND: Loc = { id: 'tangan kosong', en: 'empty hand' };

interface KeywordFallback {
  id: string;
  re: RegExp;
  text: Loc;
}

const SIMPLIFY_RE =
  /\b(gak\s*paham|ga\s*paham|nggak\s*paham|tidak\s*paham|belum\s*paham|bingung|maksudnya|lebih\s+sederhana|bahasa\s+sederhana|don'?t\s+understand|not\s+clear|confused|simpler|explain\s+again|in\s+simple)\b/i;

const INCIDENT_RE =
  /\b(insiden|ledakan|meledak|kecelakaan|terbakar|melepuh|luka|tumpah|meluap|incident|explosion|explode|accident|burn|spill|boil\s*over|overflow)\b/i;

const NEXT_STEP_RE =
  /\b(langkah\s+berikutnya|apa\s+selanjutnya|harus\s+ngapain|harus\s+apa|next\s+step|what\s+should\s+i\s+do|what\s+now)\b/i;

const DANGER_RE =
  /\b(kenapa.*berbahaya|mengapa.*berbahaya|apa\s+bahaya|risiko|why\s+is.*dangerous|hazard|risk)\b/i;

const KEYWORD_FALLBACKS: KeywordFallback[] = [
  // ── Room 1: pH Lab ────────────────────────────────────────────────────────
  {
    id: 'cabbage-indicator',
    re: /\b(kubis|cabbage|antosianin|anthocyanin|indikator|indicator|warna\s+berubah|change\s+colou?r)\b/i,
    text: {
      id: 'Kubis ungu mengandung zat warna alami bernama antosianin yang bisa berubah warna saat bertemu cairan asam, netral, atau basa. Ibarat "sensor warna" alami di dapur—warnanya bergerak ke arah merah/pink saat asam, ungu saat netral, dan biru/hijau/kuning saat basa.\n\nMenurutmu, warna apa yang akan terlihat di gelas sampel jika limbah rumah tangga masih bersifat asam?',
      en: 'Purple cabbage contains a natural pigment called anthocyanin that shifts colour when it meets acidic, neutral, or basic liquids. Think of it as a kitchen-friendly colour sensor—turning pink/red in acid, purple when neutral, and blue/green/yellow in base.\n\nWhat colour would you expect in the sample beaker if the household waste is still acidic?',
    },
  },
  {
    id: 'neutralize-waste',
    re: /\b(netral|netralkan|dinetralkan|neutral|neutralis[ea]|neutraliz[ea]|dibuang|buang\s+limbah|limbah|waste|drain|deterjen|detergent|sungai|river|pipa|pipe)\b/i,
    text: {
      id: 'Limbah cair yang terlalu asam atau terlalu basa bisa mengikis pipa dan membahayakan ikan serta tumbuhan air begitu masuk ke selokan atau sungai. Menetralkannya ke rentang pH aman sekitar 6,5–7,5 itu seperti menyeimbangkan air panas dengan air dingin supaya tidak lagi melukai.\n\nDi meja limbah nanti, cairan mana yang perlu kamu cek warnanya lebih dulu sebelum menentukan aman atau belum untuk dibuang?',
      en: 'Liquid waste that is too acidic or too basic can corrode pipes and harm fish and water plants once it reaches drains or rivers. Neutralising it into the safe pH 6.5–7.5 range is like balancing hot and cold water so it no longer causes harm.\n\nAt the waste bench, what should you check first before deciding whether the sample is safe to drain?',
    },
  },
  {
    id: 'acid-base',
    re: /\b(asam\s*(?:[-\s]+|\s*(?:vs|versus|dan|atau)\s*)basa|beda\s+asam|acid\s*(?:[-\s]+|\s*(?:vs|versus|and|or)\s*)base|alkali|alkaline|sifat\s+asam|sifat\s+basa)\b/i,
    text: {
      id: 'Sederhananya, cairan asam (pH di bawah 7) itu seperti air jeruk nipis atau cuka—bisa terasa perih dan mengikis kerak atau logam. Sementara cairan basa (pH di atas 7) itu seperti air sabun atau pemutih—terasa licin di kulit dan tetap bisa membuat iritasi kalau terlalu kuat.\n\nKalau keduanya sama-sama bisa merusak bila terlalu pekat, angka sekitar berapa di skala pH yang menandakan cairan sudah seimbang?',
      en: 'Put simply, acidic liquids (pH below 7) are like lime juice or vinegar—they sting and can eat away scale or metal. Basic (alkaline) liquids (pH above 7) are like soapy water or bleach—they feel slippery and can still irritate skin if too strong.\n\nIf both extremes can cause harm when concentrated, which part of the pH scale marks a balanced liquid?',
    },
  },
  {
    id: 'ph-definition',
    re: /\b(ph|skala\s+ph|ph\s+scale|angka\s+ph)\b/i,
    text: {
      id: 'pH adalah ukuran sederhana (skala 0 sampai 14) untuk melihat apakah suatu cairan bersifat asam, netral, atau basa. Bayangkan seperti termometer, tapi bukan mengukur panas-dingin melainkan seberapa asam atau basanya sebuah larutan—air murni ada di tengah (pH 7).\n\nMenurutmu, cairan yang punya pH 3 atau pH 12 itu aman tidak kalau langsung dibuang ke saluran air tanpa dicek dulu?',
      en: 'pH is a simple scale from 0 to 14 that tells us whether a liquid is acidic, neutral, or basic. Think of it like a thermometer, except instead of measuring hot or cold it measures how acidic or basic a solution is—pure water sits right in the middle at pH 7.\n\nDo you think a liquid at pH 3 or pH 12 is safe to pour straight down the drain without checking first?',
    },
  },

  // ── Room 2: Soap Lab ──────────────────────────────────────────────────────
  {
    id: 'electric-overload',
    re: /\b(listrik|electric|breaker|sekring|overload|beban|stop\s*kontak|outlet|kabel|korslet|short\s*circuit|watt|ampere)\b/i,
    text: {
      id: 'Memasang terlalu banyak alat berdaya besar di satu jalur listrik membuat kabel cepat panas dan memicu pemutus arus (breaker) turun untuk mencegah kebakaran. Bayangkan di kamar kos kamu menyalakan setrika, teko listrik, dan hair dryer di satu terminal colokan bersamaan—bebannya melampaui batas aman.\n\nDi ruang ini, alat mana yang sebaiknya kamu periksa atau matikan lebih dulu sebelum menyalakan pemanas?',
      en: 'Plugging too many high-power appliances into one circuit overheats the wires and trips the breaker to prevent a fire. Imagine running an iron, kettle, and hair dryer off one power strip in a dorm room—the load crosses the safe limit.\n\nIn this room, which extra appliance should you inspect or unplug before turning on the heater?',
    },
  },
  {
    id: 'tare-function',
    re: /\b(tare|nolkan|zero\s*out|timbang|weigh|neraca|scale)\b/i,
    text: {
      id: 'Tombol TARE berfungsi mengembalikan angka timbangan ke nol setelah wadah diletakkan di atasnya. Ibarat menimbang tepung di mangkuk dapur: kita tentu mau tahu berat tepungnya saja, bukan berat tepung ditambah berat mangkuk—supaya takaran NaOH tidak kelebihan.\n\nMenurutmu, apa akibatnya bagi reaksi sabun kalau berat wadah ikut terhitung sebagai berat NaOH?',
      en: 'The TARE button resets the scale back to zero after you place the empty container on top. It is just like weighing flour in a kitchen bowl: you only want the flour’s weight, not the bowl’s—so you do not accidentally overdose the NaOH.\n\nWhat do you think would happen to the soap mixture if the container weight got counted as NaOH?',
    },
  },
  {
    id: 'naoh-safety',
    re: /\b(naoh|soda\s*api|lye|caustic|korosif|corrosive|eksoterm|eksotermis|exotherm|exothermic|air\s+ke\s+naoh|water\s+into\s+naoh)\b/i,
    text: {
      id: 'NaOH (soda api) bersifat korosif sehingga dapat melukai kulit dan mata, dan sifatnya eksotermis—artinya langsung melepas banyak panas saat dilarutkan dalam air. Karena itu NaOH selalu ditaburkan sedikit demi sedikit ke dalam air (bukan air ke tumpukan NaOH) agar tidak memercik panas seperti menyiram minyak panas dengan air.\n\nKalau begitu, perlengkapan pelindung apa yang wajib kamu pakai dulu sebelum mulai menimbang atau melarutkan NaOH?',
      en: 'NaOH (caustic soda) is corrosive—it can burn skin and eyes—and exothermic, meaning it releases intense heat the moment it dissolves in water. That is why NaOH is always added slowly into water (never water onto dry NaOH), so it does not boil up and splash.\n\nWith that hazard in mind, what protective gear should you put on before weighing or dissolving NaOH?',
    },
  },
  {
    id: 'oil-filtration',
    re: /\b(saring|filtrasi|filter|jelantah|used\s*oil|ampas|kotoran\s+minyak)\b/i,
    text: {
      id: 'Filtrasi minyak jelantah bertujuan memisahkan remah makanan, arang halus, dan kotoran sisa gorengan sebelum minyak diubah menjadi sabun. Sama seperti menyaring teh dengan saringan supaya ampasnya tidak ikut terminum, minyak yang bersih membuat reaksi sabun lebih merata dan aman.\n\nMenurutmu, kenapa minyak jelantah sebaiknya disaring perlahan pada suhu aman dan bukan saat masih mendidih?',
      en: 'Filtering used cooking oil removes food crumbs, charred specks, and debris before turning the oil into soap. Just like straining tea leaves so your drink stays clear, cleaner oil helps the soap reaction go smoothly and safely.\n\nWhy do you think you should filter used oil calmly at a safe temperature instead of while it is still scorching hot?',
    },
  },
  {
    id: 'heating-saponification',
    re: /\b(panas|dipanaskan|pemanasan|heat|heating|suhu|temp|temperature|saponifikasi|saponification|saponify|rebus|boil|aduk|stir|sabun|soap)\b/i,
    text: {
      id: 'Pemanasan lembut membantu partikel bahan bergerak lebih cepat sehingga proses reaksi atau ekstraksi warna berjalan efektif—seperti menyeduh teh yang jauh lebih cepat larut di air hangat dibanding air dingin. Pada saponifikasi (pembuatan sabun), suhu hangat terkendali di kisaran 45–60 °C membantu minyak dan larutan NaOH menyatu tanpa mendidih atau meluap.\n\nMenurutmu, apa risiko yang bisa terjadi kalau api atau suhu pemanas dinaikkan terlalu tinggi terus-menerus?',
      en: 'Gentle heating makes molecules move faster so mixing or extracting colour happens effectively—just like tea brews much quicker in warm water than in ice water. During saponification (soapmaking), steady warmth around 45–60 °C helps the oil and NaOH solution blend smoothly without boiling over.\n\nWhat risk could happen if the heat were cranked up way too high for too long?',
    },
  },

  // ── Room 3: Fume Hood Lab ─────────────────────────────────────────────────
  {
    id: 'fume-hood',
    re: /\b(lemari\s*asam|fume\s*hood|sash|ventilasi|ventilation|blower|kipas|exhaust|hisap|airflow|aliran\s+udara)\b/i,
    text: {
      id: 'Lemari asam (fume hood) bekerja seperti penyedot asap dapur versi laboratorium: ia menarik uap dan gas keluar ruangan agar tidak terhirup olehmu. Kaca depannya (sash) juga ikut menjaga arah aliran udara tetap kuat sekaligus menjadi perisai pelindung—meski begitu, lemari asam tetap tidak membuat pencampuran pemutih dan asam menjadi boleh.\n\nDi ruang ini, apa yang perlu kamu periksa pada kipas dan kaca depan lemari asam agar uap tidak keluar ke wajahmu?',
      en: 'A fume hood works like a laboratory-grade kitchen range hood: it pulls fumes and vapours away from your breathing zone and vents them safely out. Its sliding front glass (sash) both strengthens airflow and shields your face—though it still never makes mixing bleach and acid acceptable.\n\nIn this room, what should you check on the fan and the front sash so fumes stay out of your face?',
    },
  },
  {
    id: 'cleaner-mixing',
    re: /\b(pemutih|bleach|klorin|chlorine|naocl|hcl|amonia|ammonia|kloramin|chloramine|cuka|vinegar|campur\s+pembersih|mix\s+cleaner|pembersih\s+asam|acid(?:ic)?\s+cleaner|label|pembersih)\b/i,
    text: {
      id: 'Mencampur pemutih (NaOCl) dengan pembersih asam (HCl/cuka) bisa melepas gas klorin beracun, sedangkan mencampurnya dengan amonia menghasilkan gas kloramin yang juga sangat melukai saluran napas. Di kamar mandi rumah atau kos yang sempit, uapnya bisa membuat mata perih dan sesak napas dalam hitungan detik—jadi jangan pernah dicampur dan simpan terpisah.\n\nKalau menemukan dua botol pembersih dengan label yang berbeda, langkah paling aman apa yang harus kamu lakukan sebelum memakainya?',
      en: 'Mixing bleach (NaOCl) with acidic cleaners (HCl/vinegar) releases toxic chlorine gas, while mixing it with ammonia creates harsh chloramine gas that damages your lungs. In a small home or dorm bathroom, those fumes sting your eyes and cause coughing in seconds—so never mix them and always store them separately.\n\nIf you see two cleaning bottles with different labels, what is the safest rule to follow before using either one?',
    },
  },

  // ── Shared PPE ────────────────────────────────────────────────────────────
  {
    id: 'topic-ppe',
    re: /\b(jas\s*lab|lab\s*coat|sarung\s*tangan|gloves|apd|ppe|loker|locker|pelindung|protect|celemek|apron|baju)\b/i,
    text: {
      id: 'Alat pelindung diri seperti jas lab dan sarung tangan berperan sebagai penghalang pertama antara kulit atau bajumu dengan panas dan percikan cairan kimia. Sama seperti memakai celemek dan sarung tangan kain saat menggoreng supaya percikan minyak tidak langsung kena badan.\n\nMenurutmu, bagian tubuh mana yang paling rentan terkena percikan kalau seseorang bekerja tanpa perlindungan itu?',
      en: 'Personal protective equipment such as a lab coat and gloves acts as the first barrier between your skin or clothes and heat or chemical splashes. It works just like wearing an apron and oven mitts while frying so hot oil does not hit your skin directly.\n\nWhich parts of your body are most exposed to splashes if someone works without that protection?',
    },
  },
];

const ROOM_HAZARD_FALLBACK: Record<keyof typeof STEPS, Loc> = {
  room1: {
    id: 'Bahaya utama di ruang ini adalah percikan cairan panas saat merebus dan paparan limbah yang belum netral. Bekerja terburu-buru atau menyentuh panci panas tanpa perlindungan bisa melukai kulit.\n\nSeperti di dapur saat air mendidih terlalu kencang lalu meluap ke kompor, cairan panas mudah tumpah. Pastikan suhu tetap terkendali dan pH limbah dinetralkan dulu sebelum dibuang.\n\nMenurutmu, tanda sederhana apa yang menunjukkan proses pemanasan masih aman dan belum terlalu tinggi?',
    en: 'The main hazards in this room are hot liquid splashes while boiling and contact with waste that is not yet neutral. Rushing or grabbing a hot pot without protection can burn your skin.\n\nJust like a pot boiling over on a kitchen stove, overly high heat causes sudden spills. Keep the temperature steady and neutralise the waste pH before draining it.\n\nWhat simple sign tells you the heating process is still safe and not too strong?',
  },
  room2: {
    id: 'Bahaya utama di ruang ini adalah percikan NaOH yang korosif, panas berlebih saat pencampuran, dan beban listrik yang terlalu besar. Itu sebabnya sarung tangan, TARE, dan urutan "NaOH ke dalam air" sangat penting.\n\nDi rumah, cairan soda api terasa licin dan sangat panas jika kena air sehingga bisa melukai kulit dan mata. Bekerja perlahan pada suhu terkendali membuat reaksi lebih aman.\n\nKenapa menurutmu menambahkan NaOH sedikit demi sedikit jauh lebih aman daripada menuangkannya sekaligus?',
    en: 'The main hazards in this room are corrosive NaOH splashes, overheating during mixing, and overloading the electrical circuit. That is why gloves, TARE, and adding NaOH into water matter so much.\n\nAt home, caustic soda feels slippery and generates intense heat with water, which can burn skin and eyes. Working slowly at a controlled temperature keeps the reaction safe.\n\nWhy do you think adding NaOH little by little is much safer than dumping it all in at once?',
  },
  room3: {
    id: 'Bahaya utama di ruang ini adalah terbentuknya gas beracun bila pemutih (NaOCl) bercampur dengan pembersih asam (HCl), serta paparan uap saat ventilasi tidak berjalan baik.\n\nDi kamar mandi kos, uap campuran pembersih bisa cepat memenuhi ruangan tertutup dan membuat batuk atau sesak. Menjaga jarak penyimpanan dan menyalakan ventilasi adalah kebiasaan wajib.\n\nKalau melihat botol pemutih dan botol asam disimpan berdampingan di rak, apa langkah pertama yang aman?',
    en: 'The main hazards in this room are toxic gas formed if bleach (NaOCl) mixes with acidic cleaner (HCl), and vapour buildup when ventilation is poor.\n\nIn a small dorm bathroom, mixed cleaner fumes quickly fill a closed space and trigger coughing or breathing trouble. Storing them apart and running ventilation are essential habits.\n\nIf you see a bleach bottle and an acid bottle stored side by side, what is the first safe move?',
  },
  vault: VAULT_HINT,
};

const getSimplifyFallback = (state: GameState): FallbackHint => {
  const step = getCurrentStep(state);
  if (!step) {
    return {
      stepId: null,
      text: {
        id: 'Sederhananya, semua tugas di ruangan ini sudah selesai—kamu hanya perlu memastikan semua aman lalu lanjut lewat pintu.\n\nBayangkan seperti merapikan dapur setelah selesai memasak: kompor mati, meja bersih, baru kita keluar ruangan.\n\nApakah kamu sudah siap menjawab pertanyaan singkat di pintu untuk pindah ke ruang berikutnya?',
        en: 'Put simply, everything in this room is done—you just need to make sure things are safe and head through the door.\n\nThink of it like tidying up the kitchen after cooking: stove off, bench clean, then you leave the room.\n\nAre you ready to answer the short check at the door and move to the next room?',
      },
    };
  }
  return {
    stepId: step.id,
    text: {
      id: `Versi paling sederhananya begini: fokus dulu pada satu hal ini—${step.title.id.toLowerCase()}.\n\n${step.hint.analogy.id}\n\nKalau dibayangkan dalam aktivitas di dapur atau kos, benda apa di ruang ini yang paling cocok untuk langkah itu?`,
      en: `Here is the simplest version: focus on just this one thing—${step.title.en.toLowerCase()}.\n\n${step.hint.analogy.en}\n\nIf you picture doing this in a kitchen or dorm, which object in this room fits that step best?`,
    },
  };
};

const getIncidentFallback = (state: GameState): FallbackHint => {
  const incident = state.lastIncident ? INCIDENTS[state.lastIncident] : null;
  if (!incident) {
    return {
      stepId: null,
      text: {
        id: 'Belum ada insiden yang tercatat di sesi ini, tetapi jika terjadi tumpahan, percikan panas, atau bau menyengat, hentikan kegiatan dulu dan menjauh dari sumber bahaya.\n\nDi rumah atau kos, langkah pertama saat kecelakaan kimia adalah membuka ventilasi atau membilas area yang terkena dengan air mengalir, lalu cari bantuan medis bila perlu.\n\nBagian atau langkah mana yang sedang kamu khawatirkan risikonya saat ini?',
        en: 'No incident is recorded in this session yet, but if a spill, hot splash, or harsh fume happens, stop right away and step back from the source.\n\nAt home or in a dorm, the first safe move during a chemical accident is fresh air/ventilation or rinsing affected skin with running water, then getting medical help if needed.\n\nWhich step or station are you most worried about right now?',
      },
    };
  }
  return {
    stepId: `incident-${incident.no}`,
    text: {
      id: `Pada insiden "${incident.title.id}", penyebabnya adalah: ${incident.cause.id}\n\nDi dunia nyata di rumah atau kos, tindakan amannya: ${incident.action.id}\n\nMenurutmu, perubahan kecil apa yang bisa kamu lakukan supaya hal serupa tidak terulang?`,
      en: `In the incident "${incident.title.en}", what happened was: ${incident.cause.en}\n\nIn a real home or dorm, the safe action is: ${incident.action.en}\n\nWhat small change could you make so this does not happen again?`,
    },
  };
};

/** Scripted Socratic hint used whenever the AI endpoint is unavailable or fails. */
export const getFallbackHint = (state: GameState, level: number, question?: string): FallbackHint => {
  const q = typeof question === 'string' ? question.trim() : '';
  if (q.length > 0 && !NEXT_STEP_RE.test(q)) {
    if (INCIDENT_RE.test(q)) return getIncidentFallback(state);
    for (const entry of KEYWORD_FALLBACKS) {
      if (entry.re.test(q)) return { stepId: entry.id, text: entry.text };
    }
    if (SIMPLIFY_RE.test(q)) return getSimplifyFallback(state);
    if (DANGER_RE.test(q)) {
      return { stepId: `hazard-${state.room}`, text: ROOM_HAZARD_FALLBACK[state.room] };
    }
  }

  const step = getCurrentStep(state);
  const lvl = Math.min(3, Math.max(1, level));
  if (!step) {
    return { stepId: null, text: state.room === 'vault' ? VAULT_HINT : ROOM_COMPLETE_HINT };
  }
  const text = lvl === 1 ? step.hint.question : lvl === 2 ? step.hint.analogy : step.hint.concept;
  return { stepId: step.id, text };
};

/** Newlines make bilingual fallback hints readable in the chat bubble. */
export const hintDisplayText = (pair: Loc, lang: Lang): string =>
  lang === 'both' ? `${pair.id}\n${pair.en}` : localizedText(pair, lang);

export interface TutorContextPayload {
  roomId: string;
  roomName: string;
  completedSteps: string[];
  heldItem: string;
  lastIncident: string;
  level: number;
  language: Lang;
}

export const buildTutorContext = (state: GameState, level: number, lang: Lang): TutorContextPayload => {
  const room = state.room;
  const completedSteps = STEPS[room]
    .filter((step) => step.done(state))
    .map((step) => localizedText(step.title, lang === 'en' ? 'en' : 'id'));
  const held = state.hand ? localizedText(ITEMS[state.hand]?.name ?? { id: state.hand, en: state.hand }, lang) : localizedText(EMPTY_HAND, lang);
  const incident = state.lastIncident ? INCIDENTS[state.lastIncident] : null;
  const incidentText = incident
    ? `#${incident.no} ${localizedText(incident.title, lang)}`
    : localizedText(NO_INCIDENT, lang);
  return {
    roomId: room,
    roomName: localizedText(ROOM_META[room].title, lang),
    completedSteps,
    heldItem: held,
    lastIncident: incidentText,
    level: Math.min(3, Math.max(1, level)),
    language: lang,
  };
};

/** Exported for tests: ensures every non-vault room has a current step or a completion hint. */
export const countSteps = (room: keyof typeof STEPS): number => STEPS[room].length;
