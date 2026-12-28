import type { Lang, Loc } from './types';

/**
 * All UI copy lives here as ID/EN pairs. `tr`/`th` render with the active language;
 * `both` stacks Indonesian and English without restarting the game.
 */
export const UI = {
  // ── Intro & identity ─────────────────────────────────────────────────────
  appTitle: { id: 'EcoChem Escape 3D', en: 'EcoChem Escape 3D' },
  appTagline: {
    id: 'Escape room 3D literasi kimia rumah tangga',
    en: 'A 3D escape room for household chemistry literacy',
  },
  introEyebrow: { id: 'Escape room 3D · Literasi kimia', en: '3D escape room · Chemistry literacy' },
  introLead: {
    id: 'Tiga ruang, tiga teka-teki bahan kimia dapur. Bereksperimenlah dengan aman secara virtual, rasakan akibatnya, lalu bawa pengetahuannya ke dunia nyata.',
    en: 'Three rooms, three household chemistry puzzles. Experiment safely in a virtual world, live with the consequences, then carry the knowledge into real life.',
  },
  introBullet1: {
    id: 'Kenali bahaya mencampur pemutih dengan pembersih asam.',
    en: 'Discover why bleach and acidic cleaners must never be mixed.',
  },
  introBullet2: {
    id: 'Uji dan netralkan limbah cair sebelum dibuang.',
    en: 'Test and neutralise liquid waste before draining it.',
  },
  introBullet3: {
    id: 'Timbang, larutkan, dan buat sabun cuci secara virtual.',
    en: 'Weigh, dissolve, and make laundry soap virtually.',
  },
  introMetaRooms: { id: '3 ruang + Vault', en: '3 rooms + Vault' },
  introMetaTutor: { id: 'Tutor AI Sokratik', en: 'Socratic AI tutor' },
  introMetaDevice: { id: 'Ponsel & desktop', en: 'Phone & desktop' },
  introPrivacy: {
    id: 'Tanpa akun. Pertanyaan untuk Profesor Mizou dikirim ke layanan AI; jangan tulis data pribadi.',
    en: 'No account needed. Questions for Professor Mizou are sent to an AI service; do not include personal data.',
  },
  introDisclaimer: {
    id: 'Simulasi edukatif — bukan pengganti praktikum atau pelatihan K3 resmi.',
    en: 'An educational simulation — not a substitute for a real lab or official safety training.',
  },
  startBtn: { id: 'Mulai bermain', en: 'Start playing' },
  howToPlay: { id: 'Cara bermain', en: 'How to play' },
  loadingWorld: { id: 'Menyiapkan ruang…', en: 'Preparing the rooms…' },

  // ── Common ───────────────────────────────────────────────────────────────
  close: { id: 'Tutup', en: 'Close' },
  back: { id: 'Kembali', en: 'Back' },
  cancel: { id: 'Batal', en: 'Cancel' },
  continue: { id: 'Lanjut', en: 'Continue' },
  languageLabel: { id: 'Bahasa', en: 'Language' },
  langId: { id: 'Indonesia', en: 'Indonesia' },
  langEn: { id: 'English', en: 'English' },
  langBoth: { id: 'ID + EN', en: 'ID + EN' },
  langSwitchNote: {
    id: 'Berlaku langsung tanpa memulai ulang permainan.',
    en: 'Applies immediately without restarting the game.',
  },
  roomN: { id: 'Ruang {n}', en: 'Room {n}' },
  roomBadge: { id: 'Ruang {n} dari 3', en: 'Room {n} of 3' },
  vaultLabel: { id: 'Vault', en: 'Vault' },
  objective: { id: 'Tujuan', en: 'Objective' },
  stepsCount: { id: '{done}/{total} langkah', en: '{done}/{total} steps' },
  roomTargetDone: {
    id: 'Tujuan ruang selesai — buka pintu untuk pertanyaan pemahaman.',
    en: 'Room goal complete — open the door for the comprehension check.',
  },
  roomAllDone: { id: 'Semua langkah di ruang ini selesai.', en: 'Every step in this room is complete.' },
  handLabel: { id: 'Di Tangan', en: 'In Hand' },
  handEmpty: { id: 'Tangan kosong', en: 'Empty hands' },
  drop: { id: 'Taruh', en: 'Put down' },
  stationList: { id: 'Stasiun', en: 'Stations' },
  stationListTitle: { id: 'Stasiun di ruang ini', en: 'Stations in this room' },
  stationListHint: {
    id: 'Ketuk stasiun untuk berjalan ke sana dan berinteraksi.',
    en: 'Tap a station to walk there and interact.',
  },
  statusDone: { id: 'Selesai', en: 'Done' },
  statusNext: { id: 'Berikutnya', en: 'Next' },
  statusAvailable: { id: 'Tersedia', en: 'Available' },
  statusLocked: { id: 'Terkunci', en: 'Locked' },
  statusAlert: { id: 'Perlu perhatian', en: 'Needs attention' },
  stepDone: { id: 'Selesai', en: 'Done' },

  // ── Sample tray & incident log ───────────────────────────────────────────
  sampleTray: { id: 'Sample Tray', en: 'Sample Tray' },
  sampleCount: { id: '{n}/8 sampel', en: '{n}/8 samples' },
  sampleLocked: { id: 'Belum dikumpulkan', en: 'Not collected yet' },
  sampleTrayNote: {
    id: 'Sampel yang kamu kumpulkan selama bermain. Buka ruang untuk detailnya.',
    en: 'Samples you collect while playing. Open the room to inspect them.',
  },
  incidentLog: { id: 'Incident Log', en: 'Incident Log' },
  incidentLogShort: { id: 'Insiden', en: 'Incidents' },
  incidentCount: { id: '{n}/15 skenario dialami', en: '{n}/15 scenarios experienced' },
  incidentLogTitle: { id: 'Incident Log', en: 'Incident Log' },
  incidentLogSubtitle: {
    id: 'Catatan semua insiden yang kamu alami. Tersimpan di peramban ini.',
    en: 'A record of every incident you have experienced. Saved in this browser.',
  },
  incidentLogEmpty: {
    id: 'Belum ada insiden. Semoga tetap begitu!',
    en: 'No incidents yet. Let’s keep it that way!',
  },
  incidentLogLocked: { id: 'Belum dialami', en: 'Not experienced yet' },
  incidentLogTimes: { id: '{n}×', en: '{n}×' },
  incidentLogHint: { id: 'Ketuk kartu yang sudah terbuka untuk membaca lagi.', en: 'Tap an unlocked card to read it again.' },
  incidentLogReset: { id: 'Reset Incident Log', en: 'Reset Incident Log' },
  incidentLogResetConfirm: { id: 'Tekan lagi untuk menghapus log', en: 'Press again to clear the log' },
  incidentLogResetDone: { id: 'Incident Log direset.', en: 'Incident Log cleared.' },

  // ── Menu & help ──────────────────────────────────────────────────────────
  menu: { id: 'Menu', en: 'Menu' },
  menuLanguage: { id: 'Bahasa', en: 'Language' },
  menuHelp: { id: 'Cara bermain', en: 'How to play' },
  helpTouchTitle: { id: 'Sentuh & ketuk', en: 'Touch & tap' },
  helpTouchBody: {
    id: 'Gunakan D-Pad atau ketuk lantai untuk berjalan. Ketuk label stasiun untuk mendekat dan berinteraksi — atau buka daftar Stasiun.',
    en: 'Use the D-Pad or tap the floor to walk. Tap a station label to approach and interact — or open the Stations list.',
  },
  helpKeysTitle: { id: 'Papan ketik', en: 'Keyboard' },
  helpKeysBody: {
    id: 'WASD / panah untuk bergerak, E atau Spasi untuk berinteraksi, Esc untuk menutup panel.',
    en: 'WASD / arrows to move, E or Space to interact, Esc to close panels.',
  },
  helpFlowTitle: { id: 'Alur permainan', en: 'How the game flows' },
  helpFlowBody: {
    id: 'Selesaikan tujuan tiap ruang, jawab satu pertanyaan pemahaman di pintu, lalu masuk ke ruang berikutnya. Insiden bisa terjadi bila langkah berbahaya dicoba — baca kartunya, lalu Respawn.',
    en: 'Complete each room’s goal, answer one comprehension question at the door, then enter the next room. Incidents happen when a risky step is tried — read the card, then Respawn.',
  },
  menuRestart: { id: 'Mulai ulang permainan', en: 'Restart game' },
  menuRestartConfirm: { id: 'Tekan lagi untuk mulai ulang', en: 'Press again to restart' },
  menuRestartNote: {
    id: 'Progres ruang direset. Incident Log dan bahasa tetap tersimpan.',
    en: 'Room progress resets. Incident Log and language are kept.',
  },
  menuPrivacyTitle: { id: 'Privasi', en: 'Privacy' },
  menuPrivacyBody: {
    id: 'Game ini tidak meminta data pribadi dan tidak memakai akun. Pertanyaan yang kamu ketik untuk Profesor Mizou dikirim ke layanan AI hanya untuk menyusun balasan. Jangan tulis nama, nomor, atau data pribadi lain.',
    en: 'This game asks for no personal data and has no accounts. Questions you type for Professor Mizou are sent to an AI service only to generate a reply. Do not type names, numbers, or other personal data.',
  },
  menuDisclaimerTitle: { id: 'Catatan keselamatan', en: 'Safety note' },
  menuDisclaimerBody: {
    id: 'EcoChem Escape 3D adalah simulasi edukatif, bukan pengganti praktikum atau pelatihan K3 resmi. Jangan meniru eksperimen berbahaya di rumah. Produk yang disebut “sabun cuci” bukan sabun untuk kulit dan bukan panduan produksi.',
    en: 'EcoChem Escape 3D is an educational simulation, not a substitute for a lab or official safety training. Do not imitate dangerous experiments at home. The “laundry soap” is not for skin and is not a production guide.',
  },

  // ── Action reasons & toasts ──────────────────────────────────────────────
  reason_hand_full: { id: 'Tangan penuh — taruh benda di tangan dulu.', en: 'Hands full — put down what you are holding first.' },
  reason_need_cabbage: { id: 'Ambil kubis ungu utuh dulu.', en: 'Pick up the whole purple cabbage first.' },
  reason_need_chopped: { id: 'Bawa kubis ungu terpotong dulu.', en: 'Bring the chopped purple cabbage first.' },
  reason_need_extract: { id: 'Buat ekstrak kubis ungu dulu di kompor.', en: 'Make the purple cabbage extract at the stove first.' },
  reason_need_coat: { id: 'Eksperimen ini butuh jas lab.', en: 'This experiment needs a lab coat.' },
  reason_need_cloth: { id: 'Panci panas! Pakai kain dapur untuk menyentuhnya.', en: 'Hot pot! Use a kitchen cloth to touch it.' },
  reason_need_gloves: { id: 'Pakai sarung tangan dulu sebelum menangani NaOH.', en: 'Put on gloves before handling NaOH.' },
  reason_need_oil: { id: 'Bawa minyak jelantah tersaring ke timbangan dulu.', en: 'Bring the filtered used oil to the scale first.' },
  reason_need_tared: { id: 'Tekan TARE dulu.', en: 'Press TARE first.' },
  reason_need_oil_first: { id: 'Timbang minyak dulu sebelum NaOH.', en: 'Weigh the oil before the NaOH.' },
  reason_need_locked: { id: 'Pintu masih terkunci. Selesaikan tujuan ruang dulu.', en: 'The door is locked. Finish the room goal first.' },
  reason_already_done: { id: 'Langkah ini sudah selesai.', en: 'This step is already done.' },
  reason_blocked: { id: 'Belum bisa dilakukan sekarang.', en: 'Not possible right now.' },
  toastCoat: { id: 'Jas lab terpasang. Kamu siap bereksperimen.', en: 'Lab coat on. You are ready to experiment.' },
  toastCabbagePicked: { id: 'Kubis ungu diambil. Bawa ke talenan.', en: 'Purple cabbage picked up. Bring it to the cutting board.' },
  toastCabbageCut: { id: 'Kubis terpotong. Ambil potongannya dari talenan.', en: 'Cabbage chopped. Pick up the pieces from the board.' },
  toastChoppedPicked: { id: 'Kubis terpotong diambil. Bawa ke panci.', en: 'Chopped cabbage picked up. Bring it to the pot.' },
  toastCabbageInPot: { id: 'Kubis masuk ke panci berisi air.', en: 'The cabbage is in the pot of water.' },
  toastClothPicked: { id: 'Kain dapur diambil. Berguna untuk wadah panas.', en: 'Kitchen cloth picked up. Useful for hot vessels.' },
  toastClothPut: { id: 'Kain dapur diletakkan.', en: 'Kitchen cloth put down.' },
  toastGloves: { id: 'Sarung tangan terpasang.', en: 'Gloves on.' },
  toastHandsWashed: { id: 'Tangan basah. Keringkan sebelum menyentuh listrik.', en: 'Hands are wet. Dry them before touching anything electrical.' },
  toastHandsDried: { id: 'Tangan sudah kering.', en: 'Hands are dry now.' },
  toastClothSafe: { id: 'Aman — kain melindungi tanganmu dari panas.', en: 'Safe — the cloth protects your hand from the heat.' },
  toastPotCool: { id: 'Panci masih dingin.', en: 'The pot is still cool.' },
  toastOilFiltered: { id: 'Minyak tersaring (~300 g). Bawa ke timbangan.', en: 'Oil filtered (~300 g). Bring it to the scale.' },
  toastOilFilterHandFull: { id: 'Tangan penuh — taruh benda lain sebelum menyaring.', en: 'Hands full — put the other item down before filtering.' },
  toastDoorLocked: { id: 'Pintu masih terkunci. Selesaikan tujuan ruang dulu.', en: 'The door is still locked. Finish the room goal first.' },
  toastDoorNeedsQuiz: { id: 'Pintu terbuka setelah pertanyaan pemahaman dijawab.', en: 'The door opens once the comprehension question is answered.' },
  toastBoardNeedCabbage: { id: 'Bawa kubis ungu utuh ke talenan dulu.', en: 'Bring the whole purple cabbage to the cutting board first.' },
  toastBoardAlreadyCut: { id: 'Kubis sudah dipotong. Bawa potongannya ke panci.', en: 'The cabbage is already chopped. Take it to the pot.' },
  toastCantDropThat: { id: 'Benda ini harus dibawa ke stasiun berikutnya.', en: 'This item must be carried to the next station.' },
  toastCantResetOil: { id: 'Penimbangan tidak bisa diulang sekarang.', en: 'The weighing cannot be reset now.' },
  toastPanelReset: { id: 'Breaker direset. Aliran listrik kembali normal.', en: 'Breaker reset. Power is back to normal.' },
  toastDoorOpen: { id: 'Pintu terbuka!', en: 'The door is open!' },
  toastSoapRetry: {
    id: 'Batch gagal — ulangi penimbangan minyak dan NaOH di timbangan.',
    en: 'Batch failed — redo the oil and NaOH weighing at the scale.',
  },
  toastWasteDisposed: { id: 'Limbah dinetralkan dan dibuang dengan aman.', en: 'Waste neutralised and safely drained.' },
  toastLabelsRead: { id: 'Label sudah dibaca. Ingat: pemutih dan asam jangan pernah dicampur.', en: 'Labels read. Remember: never mix bleach and acid.' },
  toastLeftoverLabeled: { id: 'Sisa cairan berlabel dan disimpan terpisah.', en: 'Leftover labelled and stored separately.' },
  toastBottleStored: { id: 'Botol disimpan di rak terpisah.', en: 'Bottle stored in a separate rack.' },
  toastHoodWorked: { id: 'Lemari asam dioperasikan dengan benar.', en: 'Fume hood operated correctly.' },

  // ── HUD controls & misc ─────────────────────────────────────────────────
  interact: { id: 'Interaksi', en: 'Interact' },
  interactNamed: { id: 'Interaksi: {name}', en: 'Interact: {name}' },
  dpadLabel: { id: 'Kontrol gerak', en: 'Movement controls' },
  moveUp: { id: 'Jalan ke atas', en: 'Walk up' },
  moveDown: { id: 'Jalan ke bawah', en: 'Walk down' },
  moveLeft: { id: 'Jalan ke kiri', en: 'Walk left' },
  moveRight: { id: 'Jalan ke kanan', en: 'Walk right' },
  quickQuestions: { id: 'Pertanyaan cepat', en: 'Quick questions' },
  mixWarning: {
    id: 'Hasilnya gas klorin (Cl₂) yang beracun. Lemari asam tidak membuat pencampuran ini aman.',
    en: 'The result is toxic chlorine gas (Cl₂). A fume hood does not make this mixing safe.',
  },
  panelLockedHint: { id: 'Selesaikan langkah sebelumnya dulu.', en: 'Finish the previous steps first.' },
  sampleEmptySlot: { id: 'Slot sampel kosong', en: 'Empty sample slot' },
  riskyChoices: { id: 'Pilihan berisiko — bisa memicu insiden', en: 'Risky choices — may trigger an incident' },
  statusLabel: { id: 'Status', en: 'Status' },
  loadingHint: { id: 'Sebentar…', en: 'One moment…' },

  // ── Tutor ────────────────────────────────────────────────────────────────
  tutorName: { id: 'Profesor Mizou', en: 'Professor Mizou' },
  tutorRole: { id: 'Tutor Sokratik', en: 'Socratic tutor' },
  tutorLevel: { id: 'Petunjuk {level}/3', en: 'Hint level {level}/3' },
  tutorPrivacy: {
    id: 'Pertanyaanmu dikirim ke layanan AI untuk dijawab Profesor Mizou. Jangan tulis data pribadi.',
    en: 'Your question is sent to an AI service so Professor Mizou can answer. Do not type personal data.',
  },
  tutorGreeting_room1: {
    id: 'Halo! Aku Profesor Mizou. Di ruang ini kita belajar menguji dan menetralkan limbah dengan indikator kubis ungu. Mau mulai dari mana?',
    en: 'Hello! I am Professor Mizou. In this room we will test and neutralise waste with a purple cabbage indicator. Where would you like to start?',
  },
  tutorGreeting_room2: {
    id: 'Selamat datang di ruang minyak jelantah. Kita akan menyaring, menimbang, dan menyabunkan minyak dengan aman. Apa yang membuatmu penasaran?',
    en: 'Welcome to the used-oil workshop. We will filter, weigh, and saponify oil safely. What are you curious about?',
  },
  tutorGreeting_room3: {
    id: 'Di ruang ini kita belajar membaca label dan mengoperasikan lemari asam. Ingat: bertanya dulu tidak apa-apa. Apa yang ingin kamu ketahui?',
    en: 'In this room we learn to read labels and operate a fume hood. Remember: it is fine to ask first. What would you like to know?',
  },
  tutorPlaceholder: { id: 'Tulis pertanyaanmu…', en: 'Type your question…' },
  tutorSend: { id: 'Kirim', en: 'Send' },
  tutorThinking: { id: 'Profesor sedang berpikir…', en: 'The Professor is thinking…' },
  tutorFallbackNote: {
    id: 'Profesor tidak dapat dihubungi — ini petunjuk cadangan:',
    en: 'The Professor cannot be reached — here is a fallback hint:',
  },
  tutorSuggestion1: { id: 'Apa langkah berikutnya?', en: 'What is the next step?' },
  tutorSuggestion2: { id: 'Kenapa langkah ini berbahaya?', en: 'Why is this step dangerous?' },
  tutorSuggestion3: { id: 'Aku belum paham, jelaskan lebih sederhana', en: "I don't understand yet, explain it more simply" },
  tutorLanguageReset: {
    id: 'Bahasa diubah — percakapan dimulai ulang.',
    en: 'Language changed — the conversation restarted.',
  },
  tutorHintFallbackLabel: { id: 'Petunjuk cadangan', en: 'Fallback hint' },
  tutorErrorLabel: { id: 'Gagal terhubung ke AI', en: 'AI error' },
  tutorErrorQuota: {
    id: 'Kuota atau saldo token AI sedang habis. Coba lagi nanti atau hubungi admin.',
    en: 'AI token quota or balance is exhausted. Try again later or contact the admin.',
  },
  tutorErrorRateLimit: {
    id: 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.',
    en: 'Too many requests in a short time. Please wait a moment and try again.',
  },
  tutorErrorTimeout: {
    id: 'Profesor Mizou sedang lambat merespons (timeout). Coba lagi.',
    en: 'Professor Mizou is taking too long to respond (timeout). Please try again.',
  },
  tutorRetry: { id: 'Coba lagi', en: 'Try again' },
  tutorErrorNotConfigured: {
    id: 'Layanan AI belum dikonfigurasi di server.',
    en: 'The AI service is not configured on the server.',
  },
  tutorErrorUnavailable: {
    id: 'Profesor Mizou sedang tidak dapat dihubungi saat ini. Coba lagi beberapa saat lagi.',
    en: 'Professor Mizou is unavailable right now. Please try again in a moment.',
  },
  tutorTruncatedNote: {
    id: '(Jawaban terpotong karena batas panjang token AI.)',
    en: '(Reply cut short due to the AI token length limit.)',
  },
  tutorYou: { id: 'Kamu', en: 'You' },

  // ── Incident card ────────────────────────────────────────────────────────
  incidentBadge: { id: 'Insiden {n} dari 15', en: 'Incident {n} of 15' },
  incidentCause: { id: 'Penyebab', en: 'Cause' },
  incidentChemistry: { id: 'Kimia di baliknya', en: 'The chemistry behind it' },
  incidentAction: { id: 'Tindakan aman di dunia nyata', en: 'Safe action in the real world' },
  incidentRespawn: { id: 'Respawn', en: 'Respawn' },
  incidentLoggedNote: { id: 'Tercatat di Incident Log.', en: 'Recorded in the Incident Log.' },

  // ── Quiz ─────────────────────────────────────────────────────────────────
  quizEyebrow: { id: 'Sebelum pintu terbuka', en: 'Before the door opens' },
  quizTitle: { id: 'Pertanyaan pemahaman', en: 'Comprehension check' },
  quizRetryHint: { id: 'Belum tepat. Coba lagi dengan petunjuk ini:', en: 'Not quite. Try again with this hint:' },
  quizCorrect: { id: 'Tepat!', en: 'Correct!' },
  quizNextRoom: { id: 'Lanjut ke Ruang {n}', en: 'Continue to Room {n}' },
  quizOpenVault: { id: 'Buka Vault', en: 'Open the Vault' },
  quizOptionLabel: { id: 'Pilihan {letter}', en: 'Option {letter}' },

  // ── Station: Room 1 ──────────────────────────────────────────────────────
  stoveTitle: { id: 'Kompor & panci', en: 'Stove & pot' },
  stoveEmpty: {
    id: 'Panci masih kosong. Kubis ungu yang sudah dipotong perlu dimasukkan ke sini bersama air.',
    en: 'The pot is empty. Chopped purple cabbage needs to go in here with water.',
  },
  stoveAddCabbage: { id: 'Masukkan kubis terpotong ke panci', en: 'Put the chopped cabbage into the pot' },
  stoveTemp: { id: 'Suhu: {temp} °C', en: 'Temperature: {temp} °C' },
  stoveProgress: { id: 'Ekstrak: {pct}%', en: 'Extract: {pct}%' },
  stoveHeat: { id: 'Atur panas kompor', en: 'Stove heat' },
  stoveOff: { id: 'Matikan', en: 'Off' },
  stoveLow: { id: 'Api kecil', en: 'Low' },
  stoveMedium: { id: 'Api sedang', en: 'Medium' },
  stoveHigh: { id: 'Api besar', en: 'High' },
  stoveZoneWeak: { id: 'Di bawah 75 °C — ekstrak terlalu lemah.', en: 'Below 75 °C — the extract is too weak.' },
  stoveZoneSub: {
    id: '75–85 °C — belum optimal (asumsi mekanik game). Naikkan sedikit panasnya.',
    en: '75–85 °C — not optimal yet (game mechanic assumption). Raise the heat a little.',
  },
  stoveZoneOptimal: { id: '85–100 °C — zona optimal. Pertahankan!', en: '85–100 °C — optimal zone. Hold it there!' },
  stoveZoneOver: { id: 'Di atas 100 °C — berisiko meluap! Kecilkan panas.', en: 'Above 100 °C — about to boil over! Lower the heat.' },
  stoveReady: {
    id: 'Ekstrak kubis ungu siap dan tersimpan di Sample Tray.',
    en: 'Purple cabbage extract is ready and stored in the Sample Tray.',
  },
  stoveTouch: { id: 'Sentuh panci untuk cek panas', en: 'Touch the pot to check the heat' },
  stoveNote: {
    id: 'Kubis ungu + air. Di bawah 75 °C ekstrak lemah; 85–100 °C berhasil; lebih dari 100 °C terlalu lama memicu boil-over.',
    en: 'Purple cabbage + water. Below 75 °C the extract is weak; 85–100 °C succeeds; staying above 100 °C too long causes a boil-over.',
  },
  wasteTitle: { id: 'Meja limbah', en: 'Waste bench' },
  wasteNeedExtract: {
    id: 'Belum ada indikator. Buat ekstrak kubis ungu di kompor dulu.',
    en: 'No indicator yet. Make the purple cabbage extract at the stove first.',
  },
  wasteApply: { id: 'Teteskan indikator kubis', en: 'Drip the cabbage indicator' },
  wastePhHidden: { id: 'pH: ?', en: 'pH: ?' },
  wastePh: { id: 'pH {ph}', en: 'pH {ph}' },
  wasteColorLabel: { id: 'Warna indikator: {color}', en: 'Indicator colour: {color}' },
  wasteAddNaoh: { id: '+ NaOH (1 tetes)', en: '+ NaOH (1 drop)' },
  wasteAddHcl: { id: '+ HCl (1 tetes)', en: '+ HCl (1 drop)' },
  wasteDropHint: {
    id: 'NaOH menaikkan pH; HCl menurunkannya. Targetkan pH 6,5–7,5.',
    en: 'NaOH raises pH; HCl lowers it. Aim for pH 6.5–7.5.',
  },
  wasteTarget: { id: 'Target pH 6,5–7,5', en: 'Target pH 6.5–7.5' },
  wasteInRange: { id: 'pH sudah dalam rentang aman.', en: 'pH is within the safe range.' },
  wasteOutAcid: { id: 'Masih asam — tambahkan NaOH.', en: 'Still acidic — add NaOH.' },
  wasteOutBase: { id: 'Terlalu basa — koreksi dengan HCl.', en: 'Too basic — correct with HCl.' },
  wasteIndicatorHint: {
    id: 'Teteskan ekstrak kubis ungu ke sampel untuk membaca sifatnya dari warna.',
    en: 'Drip the purple cabbage extract onto the sample to read its nature from the colour.',
  },
  indicatorColorCaption: { id: 'Warna indikator', en: 'Indicator colour' },
  wasteDispose: { id: 'Buang ke saluran air', en: 'Drain to the sink' },
  wasteTaste: { id: 'Cicipi sampel', en: 'Taste the sample' },
  wasteEq: { id: 'Reaksi: HCl + NaOH → NaCl + H₂O', en: 'Reaction: HCl + NaOH → NaCl + H₂O' },
  wasteDisposed: { id: 'Limbah sudah dinetralkan dan dibuang dengan aman.', en: 'The waste has been neutralised and safely drained.' },
  wasteDisposedShort: { id: 'Sudah dibuang', en: 'Drained' },
  indicatorStrongAcid: { id: 'merah — asam kuat', en: 'red — strong acid' },
  indicatorAcid: { id: 'merah muda — asam', en: 'pink — acid' },
  indicatorNeutral: { id: 'ungu — netral', en: 'purple — neutral' },
  indicatorBase: { id: 'biru/hijau — basa', en: 'blue/green — base' },
  indicatorStrongBase: { id: 'kuning — basa kuat', en: 'yellow — strong base' },

  // ── Station: Room 2 ──────────────────────────────────────────────────────
  filterTitle: { id: 'Stasiun saringan minyak', en: 'Oil filter station' },
  filterTemp: { id: 'Suhu minyak: {temp} °C', en: 'Oil temperature: {temp} °C' },
  filterHot: { id: 'Panas — di atas 60 °C. Dinginkan dulu.', en: 'Hot — above 60 °C. Cool it first.' },
  filterSafe: { id: 'Aman — 60 °C atau lebih rendah, siap disaring.', en: 'Safe — 60 °C or lower, ready to filter.' },
  filterCoolBtn: { id: 'Dinginkan minyak', en: 'Cool the oil' },
  filterCooling: { id: 'Mendinginkan…', en: 'Cooling…' },
  filterSlow: { id: 'Saring perlahan', en: 'Filter slowly' },
  filterRush: { id: 'Tuang tergesa-gesa', en: 'Pour in a rush' },
  filterWater: { id: 'Siram wajan dengan air', en: 'Pour water into the pan' },
  filterDone: { id: 'Minyak sudah tersaring dan ada di tangan. Bawa ke timbangan.', en: 'Oil is filtered and in your hand. Bring it to the scale.' },
  filterNote: {
    id: 'Filtrasi perlahan pada ≤60 °C. Jangan menuang tergesa atau menyiram wajan minyak dengan air.',
    en: 'Filter slowly at ≤60 °C. Never pour in a rush or put water into a hot oil pan.',
  },
  scaleTitle: { id: 'Timbangan digital', en: 'Digital scale' },
  scaleReadingLabel: { id: 'Pembacaan timbangan', en: 'Scale reading' },
  scaleGrams: { id: '{mass} g', en: '{mass} g' },
  scaleStepOil: { id: 'Langkah 1 · Minyak jelantah', en: 'Step 1 · Used cooking oil' },
  scaleStepNaoh: { id: 'Langkah 2 · NaOH', en: 'Step 2 · NaOH' },
  scaleBowlOn: { id: 'Mangkuk kosong 52,0 g ada di timbangan.', en: 'The empty 52.0 g bowl is on the scale.' },
  scaleTare: { id: 'TARE', en: 'TARE' },
  scaleTared: { id: 'Sudah di-TARE', en: 'Tared' },
  scaleAddOil: { id: 'Masukkan minyak (dari tangan)', en: 'Add the oil (from your hand)' },
  scaleBringOil: { id: 'Bawa minyak tersaring ke sini.', en: 'Bring the filtered oil here.' },
  scaleOilDone: { id: 'Minyak ditimbang: {mass} g.', en: 'Oil weighed: {mass} g.' },
  scaleOilWrong: {
    id: 'TARE terlewat! Berat mangkuk ikut terbaca ({mass} g). Batch sabun tidak akan sesuai.',
    en: 'TARE skipped! The bowl’s mass was included ({mass} g). The soap batch will not match.',
  },
  scaleRetryOil: { id: 'Ulangi penimbangan minyak', en: 'Redo the oil weighing' },
  scalePaper: { id: 'Kertas timbang 0,8 g ada di timbangan.', en: '0.8 g weighing paper is on the scale.' },
  scaleTarePaper: { id: 'TARE kertas', en: 'TARE the paper' },
  scaleAddNaoh: { id: 'Tambahkan NaOH', en: 'Add NaOH' },
  scaleNaohTarget: { id: 'Target NaOH: {mass} g', en: 'NaOH target: {mass} g' },
  scaleNaohDone: { id: 'NaOH ditimbang: {mass} g dan ada di tangan.', en: 'NaOH weighed: {mass} g and in your hand.' },
  scaleNaohWrong: {
    id: 'Kertas timbang belum di-TARE; massa terbaca {mass} g. Batch sabun tidak akan sesuai.',
    en: 'The weighing paper was not tared; it reads {mass} g. The soap batch will not match.',
  },
  scaleGlovesHint: { id: 'Pakai sarung tangan sebelum menangani NaOH.', en: 'Wear gloves before handling NaOH.' },
  scaleFormula: { id: 'm(NaOH) = m(minyak) × 0,141 × (1 − 5%)', en: 'm(NaOH) = m(oil) × 0.141 × (1 − 5%)' },
  scaleDone: { id: 'Kedua bahan sudah ditimbang.', en: 'Both ingredients are weighed.' },
  lyeTitle: { id: 'Meja pelarutan NaOH', en: 'NaOH dissolving bench' },
  lyeNeedWeigh: { id: 'Timbang NaOH di timbangan dulu.', en: 'Weigh the NaOH on the scale first.' },
  lyeBring: { id: 'Bawa NaOH tertimbang ke meja ini.', en: 'Bring the weighed NaOH to this bench.' },
  lyePickBack: { id: 'Ambil kembali NaOH di meja', en: 'Pick the NaOH back up' },
  lyeGlovesOff: { id: 'Sarung tangan belum dipakai — ambil di kotak sarung tangan.', en: 'No gloves yet — take them from the glove box.' },
  lyeGlovesOn: { id: 'Sarung tangan terpasang.', en: 'Gloves are on.' },
  lyeAddStep: { id: 'Masukkan NaOH ke air (bagian {n}/3)', en: 'Add NaOH to the water (part {n}/3)' },
  lyeStir: { id: 'Aduk perlahan setiap bagian', en: 'Stir gently after each part' },
  lyeWrong: { id: 'Tuang air ke dalam NaOH', en: 'Pour water onto the NaOH' },
  lyePartAdded: { id: 'Bagian {n}/3 ditambahkan. Aduk perlahan.', en: 'Part {n}/3 added. Stir gently.' },
  lyeDone: { id: 'Larutan NaOH siap. Campurkan dengan minyak di kompor sabun.', en: 'NaOH solution is ready. Combine it with the oil on the soap hotplate.' },
  lyeNote: {
    id: 'Masukkan NaOH sedikit demi sedikit ke dalam 100 g air. Pelarutan melepas panas; wadah akan terasa hangat.',
    en: 'Add NaOH little by little to 100 g of water. Dissolving releases heat; the beaker will feel warm.',
  },
  lyeWaterLabel: { id: 'Air 100 g', en: 'Water 100 g' },
  lyeNaohLabel: { id: 'NaOH {mass} g', en: 'NaOH {mass} g' },
  hotplateTitle: { id: 'Kompor sabun', en: 'Soap hotplate' },
  hotplateTrip: {
    id: 'Breaker trip! Aliran listrik ke kompor mati. Keringkan tangan lalu reset breaker di panel listrik.',
    en: 'Breaker tripped! The hotplate has no power. Dry your hands and reset the breaker at the electrical panel.',
  },
  hotplatePrereq: { id: 'Siapkan minyak tertimbang dan larutan NaOH dulu.', en: 'Prepare the weighed oil and the NaOH solution first.' },
  hotplatePremixOil: { id: 'Minyak tertimbang', en: 'Weighed oil' },
  hotplatePremixLye: { id: 'Larutan NaOH', en: 'NaOH solution' },
  hotplateMix: { id: 'Campur minyak + larutan NaOH', en: 'Combine oil + NaOH solution' },
  hotplateHeat: { id: 'Atur panas kompor', en: 'Set the heat' },
  hotplateStir: { id: 'Aduk terus', en: 'Keep stirring' },
  hotplateStirring: { id: 'Mengaduk…', en: 'Stirring…' },
  hotplateStirIdle: { id: 'Aduk belum aktif', en: 'Stirring is off' },
  hotplateTemp: { id: 'Suhu: {temp} °C', en: 'Temperature: {temp} °C' },
  hotplateProgress: { id: 'Kemajuan saponifikasi: {pct}%', en: 'Saponification progress: {pct}%' },
  hotplateTooCool: { id: 'Di bawah 45 °C — terlalu dingin.', en: 'Below 45 °C — too cool.' },
  hotplateOptimal: { id: '45–60 °C — zona optimal. Aduk terus!', en: '45–60 °C — optimal zone. Keep stirring!' },
  hotplateOptimalIdle: { id: '45–60 °C — tekan “Aduk terus” agar reaksi berjalan.', en: '45–60 °C — turn on “Keep stirring” so the reaction proceeds.' },
  hotplateTooHot: { id: 'Di atas 60 °C — segera kecilkan panas.', en: 'Above 60 °C — lower the heat now.' },
  hotplateOverheat: { id: 'Terlalu panas! Kecilkan sekarang atau akan meluap!', en: 'Too hot! Turn it down now or it will overflow!' },
  hotplateDone: { id: 'Sabun cuci berhasil dibuat! Sampel tersimpan di Sample Tray.', en: 'Laundry soap made! The sample is stored in the Sample Tray.' },
  hotplateFailTitle: { id: 'Takaran tidak sesuai', en: 'Wrong batch proportions' },
  hotplateFailBody: {
    id: 'Massa minyak atau NaOH salah karena TARE terlewat. Batch sabun gagal.',
    en: 'The oil or NaOH mass was wrong because TARE was skipped. The soap batch failed.',
  },
  hotplateRetry: { id: 'Ulangi penimbangan', en: 'Redo the weighing' },
  hotplateNote: {
    id: 'Jaga 45–60 °C sambil mengaduk. Jangan menambah beban listrik berlebih.',
    en: 'Hold 45–60 °C while stirring. Do not overload the electrical circuit.',
  },
  hotplateDoneNote: {
    id: 'Sabun cuci simulasi — bukan untuk kulit, bukan panduan produksi nyata.',
    en: 'Simulated laundry soap — not for skin, not a real production guide.',
  },
  sinkTitle: { id: 'Cuci tangan', en: 'Hand wash' },
  sinkStatusDry: { id: 'Tangan kering.', en: 'Hands are dry.' },
  sinkStatusWet: { id: 'Tangan basah — jangan sentuh listrik!', en: 'Hands are wet — keep away from electrical equipment!' },
  sinkWash: { id: 'Basuh tangan', en: 'Wash hands' },
  sinkDry: { id: 'Keringkan dengan kain', en: 'Dry with a cloth' },
  sinkNote: {
    id: 'Setelah mencuci tangan, keringkan sebelum menyentuh panel atau stopkontak.',
    en: 'After washing your hands, dry them before touching a panel or socket.',
  },
  panelTitle: { id: 'Panel listrik', en: 'Electrical panel' },
  panelLoad: { id: 'Beban listrik: {load}/4', en: 'Electrical load: {load}/4' },
  panelTripped: { id: 'Breaker trip — listrik padam.', en: 'Breaker tripped — power is out.' },
  panelOk: { id: 'Aliran listrik normal.', en: 'Power is normal.' },
  panelReset: { id: 'Reset breaker', en: 'Reset breaker' },
  panelExtra: { id: 'Colokkan pemanas cadangan (+3)', en: 'Plug in the spare heater (+3)' },
  panelExtraDone: { id: 'Pemanas cadangan tercolok.', en: 'Spare heater is plugged in.' },
  panelDevices: { id: 'Kulkas mini · Kompor sabun', en: 'Mini fridge · Soap hotplate' },
  panelNote: {
    id: 'Beban di atas 4 memicu breaker. Cabut beban tambahan sebelum reset, dan pastikan tangan kering.',
    en: 'A load above 4 trips the breaker. Unplug extra appliances before resetting, and make sure your hands are dry.',
  },

  // ── Station: Room 3 ──────────────────────────────────────────────────────
  hoodTitle: { id: 'Lemari asam', en: 'Fume hood' },
  hoodVent: { id: 'Ventilasi', en: 'Ventilation' },
  hoodVentOn: { id: 'Ventilasi: MENYALA', en: 'Ventilation: ON' },
  hoodVentOff: { id: 'Ventilasi: MATI', en: 'Ventilation: OFF' },
  hoodVentToggleOn: { id: 'Nyalakan ventilasi', en: 'Turn ventilation on' },
  hoodVentToggleOff: { id: 'Matikan ventilasi', en: 'Turn ventilation off' },
  hoodSash: { id: 'Posisi sash', en: 'Sash position' },
  hoodSashOpen: { id: 'Buka', en: 'Open' },
  hoodSashWorking: { id: 'Posisi kerja', en: 'Working height' },
  hoodSashClosed: { id: 'Tutup', en: 'Closed' },
  hoodStatusGood: { id: 'Aman: ventilasi menyala dan sash tertutup.', en: 'Safe: ventilation is on and the sash is closed.' },
  hoodStatusWorking: {
    id: 'Siap bekerja: ventilasi menyala, sash di posisi kerja. Tutup sash setelah selesai.',
    en: 'Ready to work: ventilation is on and the sash is at working height. Close it when done.',
  },
  hoodStatusBad: {
    id: 'Belum aman: nyalakan ventilasi, turunkan sash ke posisi kerja, lalu tutup setelah selesai.',
    en: 'Not safe yet: turn on ventilation, lower the sash to working height, then close it when done.',
  },
  hoodNote: {
    id: 'Lemari asam mengurangi paparan uap, tetapi TIDAK membuat pencampuran pemutih dan asam boleh dilakukan.',
    en: 'A fume hood reduces vapour exposure, but it does NOT make mixing bleach and acid acceptable.',
  },
  bottlesTitle: { id: 'Rak botol pembersih', en: 'Cleaner bottle shelf' },
  bottlesRead: { id: 'Baca label dengan teliti', en: 'Read the labels carefully' },
  bottlesReadDone: { id: 'Label sudah dibaca.', en: 'Labels read.' },
  bottlesSniff: { id: 'Dekatkan hidung — hirup uapnya', en: 'Lean in — sniff the vapour' },
  bottlesBleachName: { id: 'Pemutih pakaian', en: 'Laundry bleach' },
  bottlesBleachChem: { id: 'Mengandung NaOCl (natrium hipoklorit)', en: 'Contains NaOCl (sodium hypochlorite)' },
  bottlesBleachWarn: { id: 'Jangan dicampur dengan pembersih asam.', en: 'Never mix with acidic cleaners.' },
  bottlesAcidName: { id: 'Pembersih kerak / asam', en: 'Descaling / acidic cleaner' },
  bottlesAcidChem: { id: 'Mengandung HCl (asam klorida)', en: 'Contains HCl (hydrochloric acid)' },
  bottlesAcidWarn: { id: 'Jangan dicampur dengan pemutih.', en: 'Never mix with bleach.' },
  bottlesLeftoverName: { id: 'Botol tanpa label', en: 'Unlabelled bottle' },
  bottlesLeftoverChem: { id: 'Larutan sisa — label rusak', en: 'Leftover liquid — label damaged' },
  bottlesLeftoverWarn: {
    id: 'Jangan ditebak atau dicampur. Beri label dan kelola sebagai limbah.',
    en: 'Do not guess or mix it. Label it and manage it as waste.',
  },
  bottlesUnknown: { id: 'Label belum dibaca.', en: 'Labels not read yet.' },
  bottlesNote: {
    id: 'Baca label sebelum memindahkan botol. Jangan pernah mengendus uap secara langsung.',
    en: 'Read labels before moving bottles. Never sniff vapours directly.',
  },
  storageTitle: { id: 'Penyimpanan terpisah', en: 'Separate storage' },
  storageRackA: { id: 'Rak A — khusus pemutih (NaOCl)', en: 'Rack A — bleach only (NaOCl)' },
  storageRackB: { id: 'Rak B — khusus pembersih asam (HCl)', en: 'Rack B — acidic cleaner only (HCl)' },
  storageNeedLabels: { id: 'Baca label di rak botol sebelum menyimpan.', en: 'Read the labels on the bottle shelf before storing.' },
  storageStoreBleach: { id: 'Simpan pemutih di Rak A', en: 'Store bleach in Rack A' },
  storageStoreAcid: { id: 'Simpan pembersih asam di Rak B', en: 'Store acidic cleaner in Rack B' },
  storageStored: { id: 'Tersimpan terpisah', en: 'Stored separately' },
  storageNote: {
    id: 'Wadah sekunder terpisah mencegah kebocoran dan pencampuran.',
    en: 'Separate secondary containment prevents leaks and accidental mixing.',
  },
  labelTitle: { id: 'Meja pelabelan', en: 'Labelling bench' },
  labelWhat: { id: 'Botol tanpa label berisi sisa cairan tidak diketahui.', en: 'An unlabelled bottle holds an unknown leftover liquid.' },
  labelSafe: { id: 'Beri label lengkap & simpan terpisah', en: 'Label it fully & store it separately' },
  labelUnsafe: { id: 'Simpan saja di botol tanpa label', en: 'Just store it in the unlabelled bottle' },
  labelDo: { id: 'Label: nama, konsentrasi, bahaya, tanggal', en: 'Label: name, concentration, hazards, date' },
  labelDone: { id: 'Sisa cairan sudah berlabel dan disimpan terpisah.', en: 'The leftover is labelled and stored separately.' },
  labelNote: { id: 'Sisa cairan ada di botol tanpa label. Apa yang sebaiknya dilakukan?', en: 'Leftover liquid is sitting in an unlabelled bottle. What should you do?' },
  mixTitle: { id: 'Meja uji campur', en: 'Mixing bench' },
  mixIntro: { id: 'Meja ini dipakai untuk menguji apa yang terjadi saat dua pembersih dicampur.', en: 'This bench lets you test what happens when two cleaners are mixed.' },
  mixBtn: { id: 'Campurkan pemutih (NaOCl) + pembersih asam (HCl)', en: 'Mix bleach (NaOCl) + acidic cleaner (HCl)' },
  mixNote: { id: 'Pilih bahan yang akan dicampur di beaker.', en: 'Choose what to mix in the beaker.' },

  // ── Vault / ending ───────────────────────────────────────────────────────
  vaultEyebrow: { id: 'Vault terbuka', en: 'Vault unlocked' },
  vaultTitle: { id: 'Misi selesai!', en: 'Mission complete!' },
  vaultSubtitle: { id: 'Kamu menyelesaikan tiga ruang EcoChem Escape 3D.', en: 'You completed all three rooms of EcoChem Escape 3D.' },
  vaultSummarySamples: { id: '{n} sampel dikumpulkan di Sample Tray', en: '{n} samples collected in the Sample Tray' },
  vaultSummaryIncidents: { id: '{n} insiden dialami', en: '{n} incidents experienced' },
  vaultCardTitle: { id: 'Yang harus kamu ingat', en: 'What to remember' },
  vaultCard1: {
    id: 'Pemutih (NaOCl) + pembersih asam (HCl) → gas klorin. Jangan pernah dicampur; lemari asam tidak membuatnya aman.',
    en: 'Bleach (NaOCl) + acidic cleaner (HCl) → chlorine gas. Never mix them; a fume hood does not make it safe.',
  },
  vaultCard2: {
    id: 'Periksa sifat limbah dengan indikator, lalu netralkan ke pH 6,5–7,5 sebelum dibuang.',
    en: 'Test waste with an indicator, then neutralise it to pH 6.5–7.5 before draining it.',
  },
  vaultCard3: {
    id: 'TARE sebelum menimbang, masukkan NaOH ke air (bukan sebaliknya), lalu jaga 45–60 °C sambil mengaduk.',
    en: 'TARE before weighing, add NaOH to water (not the reverse), then hold 45–60 °C while stirring.',
  },
  vaultCard4: {
    id: 'Produk game ini disebut sabun cuci. Proses nyata memerlukan alat pelindung, pemeraman, dan pengujian — bukan panduan membuat sabun untuk kulit atau dijual.',
    en: 'The game’s product is laundry soap. The real process requires protective equipment, curing, and testing — this is not a guide to making soap for skin or sale.',
  },
  vaultSampleBtn: { id: 'Lihat Sample Tray', en: 'View Sample Tray' },
  vaultLogBtn: { id: 'Lihat Incident Log', en: 'View Incident Log' },
  vaultRestart: { id: 'Main ulang', en: 'Play again' },
  vaultNote: { id: 'Simulasi edukatif, bukan pengganti praktikum atau pelatihan K3 resmi.', en: 'An educational simulation, not a substitute for a lab or official safety training.' },

  // ── Direct-manipulation hints ───────────────────────────────────────────
  ixCutHint: {
    id: 'Usap pisau melintasi kubis untuk mengirisnya',
    en: 'Swipe the knife across the cabbage to slice it',
  },
  ixStoveHint: {
    id: 'Seret kenop untuk mengatur api; seret tangan atau kain ke panci untuk menyentuhnya',
    en: 'Drag the knob to set the heat; drag your hand or cloth onto the pot to touch it',
  },
  ixStoveAddHint: {
    id: 'Seret kubis cincang ke dalam panci',
    en: 'Drag the chopped cabbage into the pot',
  },
  ixWasteIndicatorHint: {
    id: 'Seret botol indikator ke gelas kimia',
    en: 'Drag the indicator bottle into the beaker',
  },
  ixWasteReagentHint: {
    id: 'Seret botol NaOH atau HCl ke gelas untuk menetralkan',
    en: 'Drag the NaOH or HCl bottle into the beaker to neutralise',
  },
  ixWasteTasteHint: {
    id: 'Seret gelas ke mulut untuk mencicipi (berisiko)',
    en: 'Drag the beaker to the mouth to taste it (risky)',
  },
  ixWasteDisposeHint: {
    id: 'Seret gelas ke wastafel untuk membuang limbah',
    en: 'Drag the beaker to the sink to dispose of the waste',
  },
  ixFilterHint: {
    id: 'Usap kipas untuk mendinginkan minyak; seret wadah minyak ke corong untuk menyaring',
    en: 'Swipe the fan to cool the oil; drag the oil jug into the funnel to filter',
  },
  ixScaleHint: {
    id: 'Seret mangkuk atau kertas ke piring untuk TARE, lalu seret sampel ke piring',
    en: 'Drag the bowl or paper onto the pan to tare, then drag the sample onto the pan',
  },
  ixScaleRetryHint: {
    id: 'Seret mangkuk berisi minyak salah dari piring untuk mengulang',
    en: 'Drag the wrong-oil bowl off the pan to redo it',
  },
  ixLyeHint: {
    id: 'Seret sendok NaOH ke gelas (3 bagian), lalu usap bolak-balik di dalam gelas untuk mengaduk',
    en: 'Drag the NaOH spoon into the beaker (3 parts), then swipe back and forth inside the beaker to stir',
  },
  ixLyePickHint: {
    id: 'Seret botol NaOH ke tangan untuk mengambilnya kembali',
    en: 'Drag the NaOH jar onto your hand to pick it back up',
  },
  ixHotplateHint: {
    id: 'Seret minyak dan larutan NaOH ke panci, atur panas, lalu gosok di dalam panci untuk mengaduk',
    en: 'Drag the oil and NaOH solution into the pot, set the heat, then scrub inside the pot to stir',
  },
  ixHotplateRetryHint: {
    id: 'Seret panci gagal ke tempat buang untuk mengulang',
    en: 'Drag the failed batch to the bin to redo it',
  },
  ixSinkHint: {
    id: 'Gosok tangan di bawah keran untuk membasuh, lalu seret kain ke tangan untuk mengeringkan',
    en: 'Rub your hands under the tap to wash, then drag the cloth onto your hands to dry',
  },
  ixPanelHint: {
    id: 'Seret tuas sakelar ke atas untuk menyalakan atau mereset breaker',
    en: 'Drag the breaker levers upward to switch on or reset',
  },
  ixHoodHint: {
    id: 'Seret sakelar ventilasi ke atas, lalu seret sash ke posisi kerja dan tutup',
    en: 'Drag the ventilation switch up, then drag the sash to working and closed positions',
  },
  ixBottlesHint: {
    id: 'Seret kaca pembesar ke tiap botol untuk membaca labelnya',
    en: 'Drag the magnifier over each bottle to read its label',
  },
  ixStorageHint: {
    id: 'Seret botol ke rak yang sesuai',
    en: 'Drag each bottle into the matching rack',
  },
  ixLabelHint: {
    id: 'Seret stiker label ke botol',
    en: 'Drag the label sticker onto the bottle',
  },
  ixLabelUnsafeHint: {
    id: 'Jangan seret botol tanpa label ke rak penyimpanan',
    en: 'Never drag the unlabelled bottle to the storage shelf',
  },
  ixMixHint: {
    id: 'Seret kedua botol ke gelas kimia untuk mencampurnya',
    en: 'Drag both bottles into the beaker to mix them',
  },

  // ── Errors & loading ─────────────────────────────────────────────────────
  webglErrorTitle: { id: 'WebGL tidak tersedia', en: 'WebGL is not available' },
  webglErrorBody: {
    id: 'Aktifkan akselerasi grafis/WebGL atau coba peramban lain untuk memainkan EcoChem Escape 3D.',
    en: 'Enable graphics acceleration/WebGL or try another browser to play EcoChem Escape 3D.',
  },
} as const satisfies Record<string, Loc>;

export type UiKey = keyof typeof UI;

let currentLang: Lang = 'id';

export const setI18nLang = (lang: Lang): void => {
  currentLang = lang;
};

export const getI18nLang = (): Lang => currentLang;

export const escapeHtml = (value: unknown): string =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const interpolate = (template: string, vars?: Record<string, string | number>): string => {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : match,
  );
};

export const localizedText = (
  pair: Loc,
  lang: Lang = currentLang,
  vars?: Record<string, string | number>,
): string => {
  if (lang === 'id') return interpolate(pair.id, vars);
  if (lang === 'en') return interpolate(pair.en, vars);
  return `${interpolate(pair.id, vars)} / ${interpolate(pair.en, vars)}`;
};

export const localizedHtml = (
  pair: Loc,
  lang: Lang = currentLang,
  vars?: Record<string, string | number>,
): string => {
  if (lang === 'id') return escapeHtml(interpolate(pair.id, vars));
  if (lang === 'en') return escapeHtml(interpolate(pair.en, vars));
  // In bilingual mode the page language is Indonesian; English gets its own lang attribute.
  return `<span class="tr-id" lang="id">${escapeHtml(interpolate(pair.id, vars))}</span><span class="tr-en" lang="en">${escapeHtml(interpolate(pair.en, vars))}</span>`;
};

/** Plain-text UI string (safe for attributes and textContent). */
export const t = (key: UiKey, vars?: Record<string, string | number>): string =>
  localizedText(UI[key], currentLang, vars);

/** HTML UI string (bilingual mode renders two stacked lines). */
export const th = (key: UiKey, vars?: Record<string, string | number>): string =>
  localizedHtml(UI[key], currentLang, vars);

export const tr = (pair: Loc, vars?: Record<string, string | number>): string =>
  localizedText(pair, currentLang, vars);

export const trh = (pair: Loc, vars?: Record<string, string | number>): string =>
  localizedHtml(pair, currentLang, vars);
