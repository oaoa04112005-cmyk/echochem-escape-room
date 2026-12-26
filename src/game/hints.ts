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

const joinLoc = (...parts: Loc[]): Loc => ({
  id: parts.map((p) => p.id).join('\n\n'),
  en: parts.map((p) => p.en).join('\n\n'),
});

interface KeywordFallback {
  id: string;
  re: RegExp;
  text: Loc;
}

const SIMPLIFY_RE =
  /\b(gak\s*paham|ga\s*paham|nggak\s*paham|tidak\s*paham|belum\s*paham|bingung|maksudnya|apa\s+itu|lebih\s+sederhana|bahasa\s+sederhana|don'?t\s+understand|not\s+clear|confused|simpler|explain\s+again|in\s+simple)\b/i;

const INCIDENT_RE =
  /\b(insiden|ledakan|meledak|kecelakaan|terbakar|melepuh|luka|tumpah|meluap|incident|explosion|explode|accident|burn|spill|boil\s*over|overflow)\b/i;

const NEXT_STEP_RE =
  /\b(langkah\s+berikutnya|apa\s+selanjutnya|harus\s+ngapain|harus\s+apa|next\s+step|what\s+should\s+i\s+do|what\s+now)\b/i;

const DANGER_RE =
  /\b(kenapa.*berbahaya|mengapa.*berbahaya|apa\s+bahaya|risiko|why\s+is.*dangerous|hazard|risk)\b/i;

const KEYWORD_FALLBACKS: KeywordFallback[] = [
  {
    id: 'topic-ph',
    re: /\b(ph|netral|neutral|limbah|waste|deterjen|detergent|buang|drain|indikator|indicator|kubis|cabbage|asam\s*basa|alkali|acidic|basic|sungai|river|pipa|pipe)\b/i,
    text: {
      id: 'Limbah yang terlalu asam atau terlalu basa bisa merusak pipa dan membahayakan ikan serta tumbuhan air saat mengalir ke selokan atau sungai.\n\nBayangkan meneteskan cairan cuka pekat atau sabun keras ke kulit terus-menerus—pasti perih dan rusak. Karena itu di dapur maupun di game ini, kita cek warna indikator kubis ungu dulu lalu menetralkannya sedikit demi sedikit ke rentang pH 6,5–7,5 sebelum dibuang.\n\nMenurutmu, warna apa yang muncul di indikator kubis ungu saat limbah sudah aman dan netral?',
      en: 'Waste that is too acidic or too basic can corrode pipes and harm fish and water plants when it enters drains or rivers.\n\nImagine splashing strong vinegar or harsh soap on your skin over and over—it irritates and damages tissue. That is why in daily life and in this game, we check the purple cabbage indicator colour first and neutralise slowly into pH 6.5–7.5 before draining.\n\nWhat colour do you expect on the purple cabbage indicator once the waste is safe and neutral?',
    },
  },
  {
    id: 'topic-soap',
    re: /\b(minyak|jelantah|oil|sabun|soap|naoh|soda\s*api|lye|tare|timbang|weigh|scale|saponifikasi|saponify|saring|filter)\b/i,
    text: {
      id: 'Saat mengolah minyak jelantah menjadi sabun, dua hal paling penting adalah takaran yang tepat dan urutan pencampuran yang aman. Tombol TARE menolkan berat wadah agar NaOH tidak kelebihan, sedangkan NaOH selalu dimasukkan sedikit demi sedikit ke dalam air (bukan air ke NaOH) agar panasnya tidak memercik.\n\nDi rumah atau kos, reaksi NaOH dengan air cepat terasa sangat panas seperti menyiram kerak dengan air mendidih. Jadi cairan disaring perlahan pada suhu aman lalu diaduk pada sekitar 45–60 °C agar menyatu merata.\n\nMenurutmu, apa yang bisa terjadi kalau seseorang menuangkan air langsung ke tumpukan NaOH kering?',
      en: 'When turning used cooking oil into soap, accurate weighing and safe mixing order matter most. Pressing TARE zeroes out the container weight so you do not add too much NaOH, and NaOH is always added slowly into water (never water into NaOH) so the heat does not splash back.\n\nAt home or in a dorm, NaOH reacting with water heats up rapidly and can spit caustic droplets. That is why the oil is filtered calmly at a safe temperature and stirred at roughly 45–60 °C so everything blends evenly.\n\nWhat do you think could happen if someone poured water directly onto a pile of dry NaOH?',
    },
  },
  {
    id: 'topic-bleach',
    re: /\b(pemutih|bleach|klorin|chlorine|naocl|hcl|cuka|vinegar|ventilasi|ventilation|lemari\s*asam|fume\s*hood|sash|gas|label)\b/i,
    text: {
      id: 'Pemutih (NaOCl) dan pembersih asam (HCl atau cuka) tidak pernah boleh dicampur karena reaksinya langsung melepas gas klorin yang beracun dan merusak saluran napas. Menyimpan keduanya terpisah dan membaca label terlebih dahulu adalah perlindungan utama.\n\nDi kamar mandi rumah atau kos yang sempit, mencampur dua botol pembersih sekaligus sering membuat mata perih dan sesak napas dalam hitungan detik. Lemari asam atau kipas ventilasi hanya membantu mengurangi uap sisa—itu tetap tidak membuat pencampuran pemutih dan asam menjadi boleh.\n\nKalau menemukan dua cairan pembersih tanpa label yang jelas di dekat wastafel, langkah aman apa yang sebaiknya kamu ambil?',
      en: 'Bleach (NaOCl) and acidic cleaners (HCl or vinegar) must never be mixed because they react immediately to release toxic chlorine gas that harms your airways. Reading labels first and storing them separately is your main protection.\n\nIn a small home or dorm bathroom, mixing two cleaners at once can sting your eyes and cause coughing in seconds. A fume hood or ventilation fan only helps clear stray fumes—it never makes mixing bleach and acid safe.\n\nIf you find two unlabelled cleaning bottles next to a sink, what is the safest step to take first?',
    },
  },
  {
    id: 'topic-electric',
    re: /\b(listrik|electric|breaker|sekring|overload|beban|stop\s*kontak|outlet|kabel|korslet|short\s*circuit|pemanas|heater|watt|ampere)\b/i,
    text: {
      id: 'Memasang terlalu banyak alat berdaya besar di satu jalur listrik membuat kabel cepat panas dan memicu pemutus arus (breaker) turun. Itu sebabnya beban perlu dibatasi sebelum menyalakan pemanas.\n\nBayangkan di kamar kos kamu menyalakan teko listrik, setrika, dan hair dryer di satu terminal colokan bersamaan—kabel bisa terasa hangat bahkan berbau hangus sebelum listrik padam. Di game ini, matikan atau lepas beban yang tidak perlu agar proses tetap aman.\n\nAlat mana yang sebaiknya kamu periksa atau lepaskan lebih dulu supaya arus listrik tidak kelebihan beban?',
      en: 'Plugging too many high-power appliances into one circuit overheats the wires and trips the breaker. That is why the electrical load needs to be kept under the limit before running a heater.\n\nImagine running a kettle, an iron, and a hair dryer off one power strip in a dorm room—the cord heats up and can smell burnt before the power cuts out. In this game, turn off or unplug extra loads so the work stays safe.\n\nWhich device should you check or unplug first to stop the circuit from overloading?',
    },
  },
  {
    id: 'topic-ppe',
    re: /\b(jas\s*lab|lab\s*coat|sarung\s*tangan|gloves|apd|ppe|loker|locker|pelindung|protect|celemek|apron|baju)\b/i,
    text: {
      id: 'Alat pelindung diri seperti jas lab dan sarung tangan berperan sebagai penghalang pertama antara kulit atau bajumu dengan panas dan percikan cairan kimia. Memakainya di awal membuat risiko iritasi atau luka bakar jauh berkurang.\n\nSama seperti memakai celemek dan sarung tangan kain saat menggoreng di dapur supaya percikan minyak tidak langsung kena badan. Tanpa lapisan pelindung, kesalahan kecil pun langsung berdampak ke tubuh.\n\nMenurutmu, bagian tubuh mana yang paling rentan terkena percikan kalau bekerja tanpa perlindungan itu?',
      en: 'Personal protective equipment such as a lab coat and gloves acts as the first barrier between your skin or clothes and heat or chemical splashes. Putting it on at the start greatly reduces the risk of burns or irritation.\n\nIt works just like wearing an apron and oven mitts while frying in the kitchen so hot oil does not hit your skin directly. Without that barrier, even a small splash causes harm.\n\nWhich parts of your body are most exposed to splashes if you work without that protection?',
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
    text: joinLoc(step.hint.analogy, step.hint.question),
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

/**
 * Scripted hint used whenever the AI endpoint is unavailable or fails.
 * Explain-first ordering: level 1 explains (why + concept) then asks the trigger question,
 * level 2 uses the simpler analogy + question, level 3 states concept + why.
 * Passing `true` forces the simpler analogy + question; passing the user's question string
 * enables topic/incident/hazard/simplify matching before falling back to the current step.
 */
export const getFallbackHint = (
  state: GameState,
  level: number,
  simplifyOrQuestion: boolean | string = false,
): FallbackHint => {
  const simplify = simplifyOrQuestion === true;
  const q = typeof simplifyOrQuestion === 'string' ? simplifyOrQuestion.trim() : '';
  if (q.length > 0 && !NEXT_STEP_RE.test(q)) {
    if (INCIDENT_RE.test(q)) return getIncidentFallback(state);
    for (const entry of KEYWORD_FALLBACKS) {
      if (entry.re.test(q)) return { stepId: entry.id, text: entry.text };
    }
    if (SIMPLIFY_RE.test(q) || isConfusedMessage(q)) return getSimplifyFallback(state);
    if (DANGER_RE.test(q)) {
      return { stepId: `hazard-${state.room}`, text: ROOM_HAZARD_FALLBACK[state.room] };
    }
  }
  const step = getCurrentStep(state);
  const lvl = Math.min(3, Math.max(1, level));
  if (!step) {
    return { stepId: null, text: state.room === 'vault' ? VAULT_HINT : ROOM_COMPLETE_HINT };
  }
  const { question, analogy, concept, why } = step.hint;
  const text =
    simplify || lvl === 2
      ? joinLoc(analogy, question)
      : lvl === 1
        ? joinLoc(why, concept, question)
        : joinLoc(concept, why);
  return { stepId: step.id, text };
};

const CONFUSED_PATTERNS = [
  /\b(?:gak|ga|nggak|ngga|tidak|belum|bukan|ndak)\s+(?:paham|ngerti|mengerti|jelas|tahu)\b/i,
  /\b(?:bingung|membingungkan|kurang\s+paham|kurang\s+jelas|kurang\s+ngerti)\b/i,
  /\bmaksud(?:nya|mu)\b/i,
  /\bgimana\s*(?:\?|$)/i,
  /\bgimana\s+(?:sih|ya|itu|kak)\b/i,
  /\b(?:jelas(?:kan|in)?|ulang(?:i)?)\b[^.?!]*\b(?:lebih\s+)?(?:sederhana|mudah|simple|pelan|perlahan)\b/i,
  /\b(?:i\s+)?(?:don'?t|do\s+not|dont)\s+(?:understand|get\s+it)\b/i,
  /\b(?:confus(?:ed|ing)|not\s+clear|unclear)\b/i,
  /\bwhat\s+do\s+you\s+mean\b/i,
  /\bexplain\s+(?:it\s+)?(?:more\s+)?(?:simply|simpler|again|in\s+simple\s+terms)\b/i,
  /\b(?:in\s+)?(?:simpler|simple)\s+(?:terms|words|language)\b/i,
];

/** True when the user's message signals they did not understand and want a simpler re-explanation. */
export const isConfusedMessage = (message: string): boolean =>
  typeof message === 'string' && CONFUSED_PATTERNS.some((re) => re.test(message));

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
  simplify: boolean;
}

export const buildTutorContext = (
  state: GameState,
  level: number,
  lang: Lang,
  simplify = false,
): TutorContextPayload => {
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
    simplify: simplify === true,
  };
};

/** Exported for tests: ensures every non-vault room has a current step or a completion hint. */
export const countSteps = (room: keyof typeof STEPS): number => STEPS[room].length;
