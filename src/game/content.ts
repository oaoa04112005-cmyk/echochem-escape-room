import type {
  GameState,
  IncidentDef,
  ItemDef,
  Loc,
  QuizDef,
  RoomId,
  SampleDef,
  StationDef,
  StepDef,
} from './types';

export const ROOM_ORDER: RoomId[] = ['room1', 'room2', 'room3', 'vault'];
export const PLAY_ROOMS: Exclude<RoomId, 'vault'>[] = ['room1', 'room2', 'room3'];

export const ROOM_META: Record<RoomId, { title: Loc; tagline: Loc }> = {
  room1: {
    title: { id: 'Dapur Indikator', en: 'The Indicator Kitchen' },
    tagline: {
      id: 'Dari kubis ungu menjadi indikator alami untuk memeriksa limbah.',
      en: 'From purple cabbage to a natural indicator for testing waste.',
    },
  },
  room2: {
    title: { id: 'Bekas Minyak Jelantah', en: 'The Used-Oil Workshop' },
    tagline: {
      id: 'Menyaring, menimbang, dan menyabunkan minyak jelantah dengan aman.',
      en: 'Filter, weigh, and saponify used cooking oil safely.',
    },
  },
  room3: {
    title: { id: 'Ventilasi & Lemari Asam', en: 'Ventilation & Fume Hood' },
    tagline: {
      id: 'Membaca label dan memisahkan pembersih sebelum bereaksi.',
      en: 'Read labels and separate cleaners before they react.',
    },
  },
  vault: {
    title: { id: 'Vault', en: 'The Vault' },
    tagline: {
      id: 'Pengetahuan yang kamu bawa keluar dari tiga ruang.',
      en: 'The knowledge you carry out of three rooms.',
    },
  },
};

export const ITEMS: Record<string, ItemDef> = {
  cabbage: {
    name: { id: 'Kubis ungu utuh', en: 'Whole purple cabbage' },
    desc: {
      id: 'Bahan indikator alami. Potong dulu sebelum direbus.',
      en: 'A natural indicator ingredient. Chop it before boiling.',
    },
    swatch: '#7A4FA3',
  },
  choppedCabbage: {
    name: { id: 'Kubis ungu terpotong', en: 'Chopped purple cabbage' },
    desc: {
      id: 'Siap dimasukkan ke panci berisi air.',
      en: 'Ready to go into the pot of water.',
    },
    swatch: '#8C5CB5',
  },
  cloth: {
    name: { id: 'Kain dapur', en: 'Kitchen cloth' },
    desc: {
      id: 'Melindungi tangan saat memegang wadah panas.',
      en: 'Protects your hand when touching hot vessels.',
    },
    swatch: '#D9B88F',
  },
  oilFiltered: {
    name: { id: 'Minyak jelantah tersaring', en: 'Filtered used cooking oil' },
    desc: {
      id: 'Sekitar 300 g minyak yang siap ditimbang.',
      en: 'About 300 g of oil, ready to be weighed.',
    },
    swatch: '#D99A2B',
  },
  naohPortion: {
    name: { id: 'NaOH tertimbang', en: 'Weighed NaOH' },
    desc: {
      id: 'Masukkan ke dalam air, bukan sebaliknya.',
      en: 'Add it to water, never the other way around.',
    },
    swatch: '#F2EDE2',
  },
};

export const SAMPLES: Record<string, SampleDef> = {
  cabbage: {
    name: { id: 'Kubis ungu terpotong', en: 'Chopped purple cabbage' },
    desc: {
      id: 'Sampel sayur untuk membuat indikator alami.',
      en: 'Plant sample used to make a natural indicator.',
    },
    swatch: '#8C5CB5',
  },
  extract: {
    name: { id: 'Ekstrak kubis ungu', en: 'Purple cabbage extract' },
    desc: {
      id: 'Indikator asam-basa dari kubis yang direbus pada 85–100 °C.',
      en: 'Acid–base indicator from cabbage boiled at 85–100 °C.',
    },
    swatch: '#6B3F99',
  },
  waste: {
    name: { id: 'Limbah misteri', en: 'Mystery waste' },
    desc: {
      id: 'Sampel limbah cair yang harus diperiksa sebelum dinetralkan.',
      en: 'Liquid waste sample that must be tested before neutralisation.',
    },
    swatch: '#C93B32',
  },
  oil: {
    name: { id: 'Minyak jelantah tersaring', en: 'Filtered used cooking oil' },
    desc: {
      id: 'Minyak hasil filtrasi perlahan pada suhu aman.',
      en: 'Oil filtered slowly at a safe temperature.',
    },
    swatch: '#D99A2B',
  },
  soap: {
    name: { id: 'Sabun cuci (simulasi)', en: 'Laundry soap (simulated)' },
    desc: {
      id: 'Produk saponifikasi virtual. Bukan untuk kulit dan bukan panduan produksi nyata.',
      en: 'A virtual saponification product. Not for skin and not a real production guide.',
    },
    swatch: '#E9DCC3',
  },
  bleach: {
    name: { id: 'Pemutih (NaOCl)', en: 'Bleach (NaOCl)' },
    desc: {
      id: 'Pemutih pakaian. Jangan dicampur dengan pembersih asam.',
      en: 'Laundry bleach. Never mix with acidic cleaners.',
    },
    swatch: '#E9B44C',
  },
  acid: {
    name: { id: 'Pembersih asam (HCl)', en: 'Acidic cleaner (HCl)' },
    desc: {
      id: 'Pembersih kerak/asam. Jangan dicampur dengan pemutih.',
      en: 'Descaling/acidic cleaner. Never mix with bleach.',
    },
    swatch: '#D6453D',
  },
  leftover: {
    name: { id: 'Sisa berlabel', en: 'Labelled leftover' },
    desc: {
      id: 'Sisa cairan berlabel lengkap dan disimpan terpisah dari produk lain.',
      en: 'Leftover liquid fully labelled and stored apart from other products.',
    },
    swatch: '#7C8C86',
  },
};

export const INCIDENTS: Record<number, IncidentDef> = {
  1: {
    no: 1,
    room: 'room1',
    title: { id: 'Bekerja tanpa jas lab', en: 'Working without a lab coat' },
    cause: {
      id: 'Kamu memulai eksperimen sebelum mengambil jas lab dari loker.',
      en: 'You started an experiment before taking the lab coat from the locker.',
    },
    chemistry: {
      id: 'Jas lab adalah lapisan pelindung pertama dari percikan asam, basa, dan panas. Tanpa jas, pakaian dan kulit langsung terpapar.',
      en: 'A lab coat is the first barrier against acid, base, and heat splashes. Without it, clothes and skin are exposed directly.',
    },
    action: {
      id: 'Kenakan jas lab sebelum bekerja. Jika kulit terkena bahan kimia, bilas dengan air mengalir dan lepas pakaian yang terkontaminasi.',
      en: 'Put on a lab coat before working. If skin is exposed, rinse with running water and remove contaminated clothing.',
    },
  },
  2: {
    no: 2,
    room: 'room1',
    title: { id: 'Boil-over', en: 'Boil-over' },
    cause: {
      id: 'Kompor dinyalakan terlalu besar sehingga suhu air melewati 100 °C terlalu lama.',
      en: 'The stove was set too high, so the water stayed above 100 °C for too long.',
    },
    chemistry: {
      id: 'Air yang mendidih cepat berubah menjadi uap dan mengangkat cairan di atasnya. Busa kubis tidak punya ruang, lalu meluap ke kompor.',
      en: 'Rapidly boiling water turns to steam and lifts the liquid above it. The cabbage foam has nowhere to go and overflows onto the stove.',
    },
    action: {
      id: 'Matikan api atau kecilkan panas. Tunggu hingga tenang sebelum menyentuh panci, dan gunakan kain pelindung untuk memindahkannya.',
      en: 'Turn off or lower the heat. Wait until it settles before touching the pot, and use a cloth to move it.',
    },
  },
  3: {
    no: 3,
    room: 'room1',
    title: { id: 'Menyentuh wadah panas tanpa pelindung', en: 'Touching a hot vessel bare-handed' },
    cause: {
      id: 'Kamu menyentuh panci panas tanpa kain dapur.',
      en: 'You touched the hot pot without a kitchen cloth.',
    },
    chemistry: {
      id: 'Logam menghantarkan panas dengan cepat. Panas berpindah ke kulit dan dapat menyebabkan luka bakar.',
      en: 'Metal conducts heat quickly. That heat transfers to your skin and can cause burns.',
    },
    action: {
      id: 'Alirkan air dingin pada luka bakar selama beberapa menit dan jangan pecahkan lepuh. Untuk wadah panas, selalu pakai kain atau sarung tangan tahan panas.',
      en: 'Run cool water over the burn for several minutes and do not pop blisters. Always use a cloth or heat-resistant gloves for hot vessels.',
    },
  },
  4: {
    no: 4,
    room: 'room1',
    title: { id: 'Mencicipi sampel tidak dikenal', en: 'Tasting an unknown sample' },
    cause: {
      id: 'Kamu mencoba mencicipi sampel limbah misteri.',
      en: 'You tried to taste the mystery waste sample.',
    },
    chemistry: {
      id: 'Sampel tidak dikenal bisa bersifat asam kuat atau basa kuat. Zat korosif dapat merusak mulut, kerongkongan, dan lambung.',
      en: 'An unknown sample may be a strong acid or base. Corrosive substances can damage the mouth, throat, and stomach.',
    },
    action: {
      id: 'Jangan pernah mencicipi bahan kimia. Jika tertelan, jangan paksa muntah; bilas mulut dan segera cari bantuan medis.',
      en: 'Never taste a chemical. If swallowed, do not force vomiting; rinse the mouth and seek medical help immediately.',
    },
  },
  5: {
    no: 5,
    room: 'room1',
    title: { id: 'Membuang limbah sebelum netral', en: 'Disposing of waste before neutralising' },
    cause: {
      id: 'Kamu membuang limbah saat pH masih di luar rentang 6,5–7,5.',
      en: 'You drained the waste while its pH was still outside 6.5–7.5.',
    },
    chemistry: {
      id: 'Limbah asam yang belum dinetralkan dapat bereaksi dengan logam pipa dan mengasamkan saluran air. Reaksi penetralan yang benar: HCl + NaOH → NaCl + H2O.',
      en: 'Unneutralised acidic waste can react with pipe metal and acidify waterways. The correct neutralisation is HCl + NaOH → NaCl + H2O.',
    },
    action: {
      id: 'Periksa sifat limbah dengan indikator, tambahkan penitran sedikit demi sedikit sampai pH 6,5–7,5, baru buang ke saluran sesuai aturan setempat.',
      en: 'Test the waste with an indicator, add neutraliser little by little until pH 6.5–7.5, then drain it according to local rules.',
    },
    equation: 'HCl + NaOH → NaCl + H₂O',
  },
  6: {
    no: 6,
    room: 'room2',
    title: { id: 'Minyak menyala saat filtrasi', en: 'Oil ignites during filtration' },
    cause: {
      id: 'Minyak jelantah dituang saat masih panas atau dituang tergesa-gesa.',
      en: 'The used oil was poured while still hot, or poured in a rush.',
    },
    chemistry: {
      id: 'Uap minyak panas dapat tersulut api kompor. Minyak yang terlalu panas juga memercik dan menyebarkan api.',
      en: 'Hot oil vapour can ignite at the stove flame. Overheated oil also spatters and spreads fire.',
    },
    action: {
      id: 'Matikan sumber panas dan tutup wadah dengan penutup yang tahan panas atau kain lembap. Jangan menuang air. Untuk luka bakar, alirkan air dingin dan cari bantuan medis.',
      en: 'Turn off the heat and cover the container with a heat-resistant lid or damp cloth. Never pour water. For burns, cool with running water and seek medical help.',
    },
  },
  7: {
    no: 7,
    room: 'room2',
    title: { id: 'Menyiram air ke api minyak', en: 'Pouring water on an oil fire' },
    cause: {
      id: 'Kamu menyiram wajan minyak panas dengan air.',
      en: 'You poured water onto the hot oil pan.',
    },
    chemistry: {
      id: 'Air lebih berat dari minyak dan tenggelam ke dasar wajan. Di sana air langsung menguap, memuai, dan melempar minyak yang terbakar ke udara. H₂O(l) → H₂O(g).',
      en: 'Water is denser than oil and sinks to the bottom of the pan. There it flashes to steam, expands, and throws burning oil into the air. H₂O(l) → H₂O(g).',
    },
    action: {
      id: 'Jangan pernah memakai air untuk kebakaran minyak. Matikan sumber panas, tutup wajan dengan penutup tahan panas, atau gunakan APAR kelas K/B bila tersedia, lalu menjauh dan hubungi bantuan.',
      en: 'Never use water on an oil fire. Turn off the heat, cover the pan with a heat-resistant lid, or use a class K/B extinguisher if available, then step back and call for help.',
    },
    equation: 'H₂O(l) → H₂O(g)  (penguapan mendadak)',
  },
  8: {
    no: 8,
    room: 'room2',
    title: { id: 'Menuang air ke NaOH', en: 'Pouring water onto NaOH' },
    cause: {
      id: 'Air dituangkan ke dalam NaOH pekat, bukan NaOH ke dalam air.',
      en: 'Water was poured onto concentrated NaOH instead of NaOH into water.',
    },
    chemistry: {
      id: 'Pelarutan NaOH sangat eksotermik (melepas panas). Air di permukaan NaOH mendidih seketika dan memercikkan larutan basa panas. NaOH(s) → Na⁺(aq) + OH⁻(aq), ΔH < 0.',
      en: 'Dissolving NaOH is strongly exothermic (releases heat). Water on top of NaOH flashes to steam and spatters hot alkaline solution. NaOH(s) → Na⁺(aq) + OH⁻(aq), ΔH < 0.',
    },
    action: {
      id: 'Jika terkena percikan, bilas kulit dengan air mengalir lama dan lepas pakaian yang terkena. Jika mengenai mata, bilas 15 menit dan segera cari bantuan medis.',
      en: 'If splashed, rinse skin with running water for a long time and remove affected clothing. If in eyes, rinse for 15 minutes and seek medical help immediately.',
    },
    equation: 'NaOH(s) → Na⁺(aq) + OH⁻(aq)   ΔH < 0',
  },
  9: {
    no: 9,
    room: 'room2',
    title: { id: 'Menangani NaOH tanpa sarung tangan', en: 'Handling NaOH without gloves' },
    cause: {
      id: 'Kamu menyentuh atau menimbang NaOH tanpa sarung tangan pelindung.',
      en: 'You touched or weighed NaOH without protective gloves.',
    },
    chemistry: {
      id: 'NaOH bersifat kaustik dan bereaksi dengan lemak kulit (saponifikasi), merusak lapisan pelindung kulit. Lemak + NaOH → sabun + gliserol.',
      en: 'NaOH is caustic and reacts with skin fats (saponification), damaging the skin barrier. Fat + NaOH → soap + glycerol.',
    },
    action: {
      id: 'Lepas sarung tangan yang terkontaminasi, bilas kulit dengan air mengalir minimal 15 menit, lalu cari bantuan medis bila terasa perih atau melepuh.',
      en: 'Remove contaminated gloves, rinse the skin under running water for at least 15 minutes, and seek medical help if it stings or blisters.',
    },
    equation: 'lemak + NaOH → sabun + gliserol',
  },
  10: {
    no: 10,
    room: 'room2',
    title: { id: 'Pemanasan sabun berlebih hingga meluap', en: 'Soap overheats and overflows' },
    cause: {
      id: 'Campuran sabun dibiarkan di atas 65 °C terlalu lama.',
      en: 'The soap mixture stayed above 65 °C for too long.',
    },
    chemistry: {
      id: 'Campuran menghasilkan busa sabun dan uap air. Panas berlebih membuat uap mengembang cepat dan mendorong busa keluar dari wadah.',
      en: 'The mixture produces soap foam and water vapour. Excess heat makes vapour expand quickly and pushes foam out of the vessel.',
    },
    action: {
      id: 'Kecilkan api dan aduk perlahan. Jika terkena cairan panas, alirkan air dingin pada kulit dan cari bantuan medis bila perlu.',
      en: 'Lower the heat and stir gently. If hot liquid splashes onto skin, cool it with running water and seek medical help if needed.',
    },
  },
  11: {
    no: 11,
    room: 'room2',
    title: { id: 'Beban listrik berlebih', en: 'Electrical overload' },
    cause: {
      id: 'Kamu mencolokkan pemanas cadangan sampai beban melebihi kapasitas panel.',
      en: 'You plugged in the spare heater until the load exceeded the panel capacity.',
    },
    chemistry: {
      id: 'Arus berlebih memanaskan kabel. Pemutus arus (breaker/MCB) memutus aliran listrik untuk mencegah kebakaran.',
      en: 'Excess current heats the wiring. A circuit breaker cuts the power to prevent a fire.',
    },
    action: {
      id: 'Cabut alat tambahan sebelum mereset breaker. Jangan pernah mereset berulang kali tanpa mencari penyebab beban berlebih.',
      en: 'Unplug the extra appliance before resetting the breaker. Never reset repeatedly without finding the cause of the overload.',
    },
  },
  12: {
    no: 12,
    room: 'room2',
    title: { id: 'Menyentuh stopkontak dengan tangan basah', en: 'Touching a socket with wet hands' },
    cause: {
      id: 'Kamu menyentuh panel listrik/stopkontak setelah mencuci tangan tanpa mengeringkannya.',
      en: 'You touched the electrical panel/socket after washing your hands without drying them.',
    },
    chemistry: {
      id: 'Air meningkatkan daya hantar listrik pada kulit. Arus listrik dapat melewati tubuh dan menyebabkan sengatan.',
      en: 'Water increases the electrical conductivity of skin. Current can pass through the body and cause a shock.',
    },
    action: {
      id: 'Keringkan tangan sebelum menyentuh peralatan listrik. Bila terjadi sengatan, putuskan sumber listrik dari posisi aman dan cari bantuan medis.',
      en: 'Dry your hands before touching electrical equipment. If a shock occurs, cut the power from a safe spot and seek medical help.',
    },
  },
  13: {
    no: 13,
    room: 'room3',
    title: { id: 'Mencampur pemutih dan pembersih asam', en: 'Mixing bleach and acidic cleaner' },
    cause: {
      id: 'Pemutih (NaOCl) dicampur dengan pembersih asam (HCl).',
      en: 'Bleach (NaOCl) was mixed with acidic cleaner (HCl).',
    },
    chemistry: {
      id: 'Reaksi ini menghasilkan gas klorin (Cl₂) yang beracun dan mengiritasi saluran napas. Lemari asam hanya mengurangi paparan; ia tidak membuat pencampuran ini aman.',
      en: 'This reaction produces toxic chlorine gas (Cl₂) that irritates the airways. A fume hood only reduces exposure; it does not make this mixing safe.',
    },
    action: {
      id: 'Jangan mencampur pembersih rumah tangga. Jika gas terhirup, segera pindah ke udara segar, jangan berlari, dan hubungi layanan darurat bila ada sesak napas.',
      en: 'Never mix household cleaners. If you inhale the gas, move to fresh air immediately, do not run, and call emergency services if breathing is difficult.',
    },
    equation: 'NaOCl + 2HCl → NaCl + H₂O + Cl₂',
  },
  14: {
    no: 14,
    room: 'room3',
    title: { id: 'Menghirup langsung uap dari botol', en: 'Inhaling vapours directly from a bottle' },
    cause: {
      id: 'Kamu mengendus langsung uap dari mulut botol pembersih.',
      en: 'You sniffed vapours directly from the mouth of a cleaner bottle.',
    },
    chemistry: {
      id: 'Uap pemutih dan pembersih asam dapat mengiritasi hidung, tenggorokan, dan paru-paru. Paparan berulang dapat memperburuk gangguan pernapasan.',
      en: 'Vapours from bleach and acidic cleaners can irritate the nose, throat, and lungs. Repeated exposure can worsen breathing problems.',
    },
    action: {
      id: 'Jangan pernah mengendus langsung. Bila perlu mengenali bau di lemari asam, gunakan teknik mengibas dengan tangan pada jarak aman. Jika iritasi, pindah ke udara segar dan cari bantuan bila memburuk.',
      en: 'Never sniff directly. If you must check an odour in a fume hood, waft it with your hand at a safe distance. If irritated, move to fresh air and seek help if it worsens.',
    },
  },
  15: {
    no: 15,
    room: 'room3',
    title: { id: 'Menyimpan sisa cairan di botol tanpa label', en: 'Storing leftover liquid in an unlabelled bottle' },
    cause: {
      id: 'Kamu menyimpan sisa cairan di botol tanpa label.',
      en: 'You stored leftover liquid in an unlabelled bottle.',
    },
    chemistry: {
      id: 'Cairan tanpa label bisa disangka air atau bahan lain, lalu tercampur dan bereaksi berbahaya atau terminum.',
      en: 'An unlabelled liquid may be mistaken for water or another product, leading to dangerous mixing or accidental drinking.',
    },
    action: {
      id: 'Beri label nama bahan, konsentrasi, dan bahaya, lalu simpan di wadah sekunder terpisah. Serahkan limbah tidak dikenal ke fasilitas pengelolaan limbah.',
      en: 'Label the contents, concentration, and hazards, then store in a separate secondary container. Hand unknown waste to a proper waste facility.',
    },
  },
};

export const INCIDENT_LIST: IncidentDef[] = Object.values(INCIDENTS).sort((a, b) => a.no - b.no);

export const QUIZZES: Record<Exclude<RoomId, 'vault'>, QuizDef> = {
  room1: {
    question: {
      id: 'Limbah rumah tangga bersifat asam dan indikator kubis berubah merah muda. Apa langkah yang benar sebelum dibuang?',
      en: 'Household waste is acidic and the cabbage indicator turns pink. What is the right step before draining it?',
    },
    options: [
      {
        id: 'Langsung dibuang ke saluran air agar cepat habis.',
        en: 'Drain it straight away so it disappears quickly.',
      },
      {
        id: 'Tambahkan NaOH sedikit demi sedikit sampai pH 6,5–7,5, lalu buang.',
        en: 'Add NaOH little by little until pH 6.5–7.5, then drain it.',
      },
      {
        id: 'Tambahkan pemutih agar asamnya hilang.',
        en: 'Add bleach to get rid of the acid.',
      },
    ],
    correct: 1,
    hint: {
      id: 'Ingat reaksi HCl + NaOH → NaCl + H2O. Zat apa yang menetralkan asam, dan berapa rentang pH yang aman?',
      en: 'Remember HCl + NaOH → NaCl + H2O. Which substance neutralises the acid, and what pH range is safe?',
    },
    explanation: {
      id: 'Benar. NaOH menetralkan asam sedikit demi sedikit. Indikator kubis membantu memantau pH sampai rentang 6,5–7,5 tercapai. Pemutih justru berbahaya jika tercampur asam.',
      en: 'Correct. NaOH neutralises the acid drop by drop. The cabbage indicator helps track pH until it reaches 6.5–7.5. Bleach is dangerous when mixed with acid.',
    },
  },
  room2: {
    question: {
      id: 'Mengapa NaOH dimasukkan sedikit demi sedikit ke dalam air, bukan air dituangkan ke NaOH?',
      en: 'Why is NaOH added little by little to water, instead of pouring water onto NaOH?',
    },
    options: [
      {
        id: 'Agar sabun lebih cepat mengeras.',
        en: 'So the soap hardens faster.',
      },
      {
        id: 'Karena pelarutan NaOH melepas panas; air di atas NaOH bisa mendidih dan memercik.',
        en: 'Because dissolving NaOH releases heat; water on top of NaOH can flash to steam and spatter.',
      },
      {
        id: 'Supaya NaOH tidak berubah menjadi asam.',
        en: 'So NaOH does not turn into an acid.',
      },
    ],
    correct: 1,
    hint: {
      id: 'Pikirkan suhu saat NaOH larut. Apa yang terjadi pada air jika langsung berada di atas NaOH pekat?',
      en: 'Think about the temperature when NaOH dissolves. What happens to water sitting directly on concentrated NaOH?',
    },
    explanation: {
      id: 'Benar. Pelarutan NaOH sangat eksotermik. Menambahkan NaOH ke air memberi panas waktu menyebar; menuang air ke NaOH memicu percikan panas. Jangan lupa sarung tangan.',
      en: 'Correct. Dissolving NaOH is strongly exothermic. Adding NaOH to water lets heat spread; pouring water onto NaOH causes hot spatter. Wear gloves too.',
    },
  },
  room3: {
    question: {
      id: 'Pemutih (NaOCl) bertemu pembersih asam (HCl). Apa yang terjadi, dan apakah lemari asam membuatnya aman?',
      en: 'Bleach (NaOCl) meets acidic cleaner (HCl). What happens, and does a fume hood make it safe?',
    },
    options: [
      {
        id: 'Terbentuk garam dapur; aman selama lemari asam menyala.',
        en: 'Table salt forms; it is safe as long as the fume hood is on.',
      },
      {
        id: 'Terbentuk gas klorin beracun; lemari asam tidak membuat pencampuran itu boleh dilakukan.',
        en: 'Toxic chlorine gas forms; a fume hood does not make the mixing acceptable.',
      },
      {
        id: 'Tidak terjadi reaksi; hanya baunya yang berubah.',
        en: 'No reaction occurs; only the smell changes.',
      },
    ],
    correct: 1,
    hint: {
      id: 'Persamaan NaOCl + 2HCl → NaCl + H2O + Cl₂. Gas apa yang dilepaskan di sebelah kanan, dan untuk apa lemari asam sebenarnya?',
      en: 'The equation is NaOCl + 2HCl → NaCl + H2O + Cl₂. Which gas is released on the right, and what is a fume hood actually for?',
    },
    explanation: {
      id: 'Benar. Reaksi menghasilkan gas klorin (Cl₂) yang beracun. Lemari asam mengurangi paparan uap, tetapi tidak membuat pencampuran pemutih dan asam aman. Pisahkan dan simpan berlabel.',
      en: 'Correct. The reaction produces toxic chlorine gas (Cl₂). A fume hood reduces vapour exposure, but it does not make mixing bleach and acid safe. Separate and label them.',
    },
  },
};

/** Station layout shared by the 3D world and the UI labels/auto-walk. */
export const STATIONS: Record<RoomId, StationDef[]> = {
  room1: [
    {
      id: 'locker',
      room: 'room1',
      label: { id: 'Loker jas lab', en: 'Lab coat locker' },
      icon: 'coat',
      pos: [-5.5, 2.2, -1.15],
      access: [-4.65, -1.15],
      radius: 1.45,
      kind: 'pickup',
    },
    {
      id: 'cabbage',
      room: 'room1',
      label: { id: 'Kubis ungu', en: 'Purple cabbage' },
      icon: 'cabbage',
      pos: [-4.1, 1.55, -3.35],
      access: [-4.1, -2.7],
      radius: 1.4,
      kind: 'pickup',
    },
    {
      id: 'board',
      room: 'room1',
      label: { id: 'Talenan', en: 'Cutting board' },
      icon: 'knife',
      pos: [-2.3, 1.5, -3.35],
      access: [-2.3, -2.65],
      radius: 1.4,
      kind: 'station',
    },
    {
      id: 'stove',
      room: 'room1',
      label: { id: 'Kompor & panci', en: 'Stove & pot' },
      icon: 'flame',
      pos: [-0.35, 1.8, -3.35],
      access: [-0.35, -2.55],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'cloth',
      room: 'room1',
      label: { id: 'Kain dapur', en: 'Kitchen cloth' },
      icon: 'cloth',
      pos: [1.55, 1.4, -3.35],
      access: [1.55, -2.65],
      radius: 1.35,
      kind: 'pickup',
    },
    {
      id: 'waste',
      room: 'room1',
      label: { id: 'Meja limbah', en: 'Waste bench' },
      icon: 'flask',
      pos: [3.05, 1.65, -1.05],
      access: [2.05, -1.05],
      radius: 1.55,
      kind: 'station',
    },
    {
      id: 'mizou',
      room: 'room1',
      label: { id: 'Profesor Mizou', en: 'Professor Mizou' },
      icon: 'tutor',
      pos: [-3.9, 2.55, 1.9],
      access: [-3.05, 1.9],
      radius: 1.7,
      kind: 'npc',
    },
    {
      id: 'door',
      room: 'room1',
      label: { id: 'Pintu ke Ruang 2', en: 'Door to Room 2' },
      icon: 'door',
      pos: [4.5, 2.4, -4.15],
      access: [4.5, -3.3],
      radius: 1.55,
      kind: 'door',
    },
  ],
  room2: [
    {
      id: 'gloves',
      room: 'room2',
      label: { id: 'Kotak sarung tangan', en: 'Glove box' },
      icon: 'gloves',
      pos: [-4.75, 1.45, -3.35],
      access: [-4.75, -2.7],
      radius: 1.4,
      kind: 'pickup',
    },
    {
      id: 'filter',
      room: 'room2',
      label: { id: 'Stasiun saringan', en: 'Filter station' },
      icon: 'filter',
      pos: [-2.95, 1.7, -3.35],
      access: [-2.95, -2.55],
      radius: 1.55,
      kind: 'station',
    },
    {
      id: 'scale',
      room: 'room2',
      label: { id: 'Timbangan digital', en: 'Digital scale' },
      icon: 'scale',
      pos: [-0.95, 1.6, -3.35],
      access: [-0.95, -2.55],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'lyeBench',
      room: 'room2',
      label: { id: 'Meja pelarutan', en: 'Dissolving bench' },
      icon: 'beaker',
      pos: [1.05, 1.7, -3.35],
      access: [1.05, -2.55],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'hotplate',
      room: 'room2',
      label: { id: 'Kompor sabun', en: 'Soap hotplate' },
      icon: 'flame',
      pos: [2.95, 1.8, -3.35],
      access: [2.95, -2.55],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'sink',
      room: 'room2',
      label: { id: 'Cuci tangan', en: 'Hand wash' },
      icon: 'sink',
      pos: [-5.5, 1.5, -1.0],
      access: [-4.6, -1.0],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'panel',
      room: 'room2',
      label: { id: 'Panel listrik', en: 'Electrical panel' },
      icon: 'bolt',
      pos: [-5.9, 2.05, 1.6],
      access: [-5.0, 1.6],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'mizou',
      room: 'room2',
      label: { id: 'Profesor Mizou', en: 'Professor Mizou' },
      icon: 'tutor',
      pos: [4.3, 2.55, 2.0],
      access: [3.45, 2.0],
      radius: 1.7,
      kind: 'npc',
    },
    {
      id: 'door',
      room: 'room2',
      label: { id: 'Pintu ke Ruang 3', en: 'Door to Room 3' },
      icon: 'door',
      pos: [4.85, 2.4, -4.15],
      access: [4.85, -3.3],
      radius: 1.55,
      kind: 'door',
    },
  ],
  room3: [
    {
      id: 'hood',
      room: 'room3',
      label: { id: 'Lemari asam', en: 'Fume hood' },
      icon: 'hood',
      pos: [-2.1, 2.75, -3.85],
      access: [-2.1, -2.65],
      radius: 1.7,
      kind: 'station',
    },
    {
      id: 'bottles',
      room: 'room3',
      label: { id: 'Rak botol pembersih', en: 'Cleaner bottle shelf' },
      icon: 'bottle',
      pos: [1.35, 2.0, -3.85],
      access: [1.35, -2.85],
      radius: 1.55,
      kind: 'station',
    },
    {
      id: 'mixBench',
      room: 'room3',
      label: { id: 'Meja uji campur', en: 'Mixing bench' },
      icon: 'flask',
      pos: [-2.2, 1.5, 0.0],
      access: [-2.2, 0.95],
      radius: 1.55,
      kind: 'station',
    },
    {
      id: 'labelStation',
      room: 'room3',
      label: { id: 'Meja pelabelan', en: 'Labelling bench' },
      icon: 'tag',
      pos: [-5.5, 1.5, 1.8],
      access: [-4.6, 1.8],
      radius: 1.5,
      kind: 'station',
    },
    {
      id: 'storage',
      room: 'room3',
      label: { id: 'Rak penyimpanan terpisah', en: 'Separate storage racks' },
      icon: 'cabinet',
      pos: [3.95, 1.6, 0.2],
      access: [3.05, 0.2],
      radius: 1.6,
      kind: 'station',
    },
    {
      id: 'mizou',
      room: 'room3',
      label: { id: 'Profesor Mizou', en: 'Professor Mizou' },
      icon: 'tutor',
      pos: [4.4, 2.55, 2.2],
      access: [3.55, 2.2],
      radius: 1.7,
      kind: 'npc',
    },
    {
      id: 'vaultDoor',
      room: 'room3',
      label: { id: 'Pintu Vault', en: 'Vault door' },
      icon: 'vault',
      pos: [4.65, 2.5, -4.15],
      access: [4.65, -3.3],
      radius: 1.55,
      kind: 'door',
    },
  ],
  vault: [],
};

const r1 = (s: GameState) => s.room1;
const r2 = (s: GameState) => s.room2;
const r3 = (s: GameState) => s.room3;

export const STEPS: Record<RoomId, StepDef[]> = {
  room1: [
    {
      id: 'r1-coat',
      title: { id: 'Pakai jas lab dari loker', en: 'Put on the lab coat from the locker' },
      done: (s) => r1(s).coatWorn,
      hint: {
        question: {
          id: 'Apa yang melindungi pakaian dan kulitmu sebelum mulai bekerja di dapur-laboratorium ini?',
          en: 'What protects your clothes and skin before you start working in this kitchen-lab?',
        },
        analogy: {
          id: 'Seperti celemek saat menggoreng: ada lapisan pertama sebelum panas atau percikan mengenai baju.',
          en: 'Like an apron when frying: a first layer before heat or splashes reach your clothes.',
        },
        concept: {
          id: 'Buka loker di dinding kiri dan ambil jas lab. Eksperimen berisiko tanpa jas lab dapat memicu insiden.',
          en: 'Open the locker on the left wall and take the lab coat. Risky experiments without a coat can cause an incident.',
        },
        why: {
          id: 'Jas lab adalah penghalang pertama terhadap percikan asam, basa, dan panas. Di rumah pun, celemek dan sarung tangan melindungi kulit saat memakai pembersih korosif.',
          en: 'A lab coat is the first barrier against acid, base, and heat splashes. At home, an apron and gloves similarly protect skin when using corrosive cleaners.',
        },
      },
    },
    {
      id: 'r1-cut',
      title: { id: 'Potong kubis ungu di talenan', en: 'Chop the purple cabbage on the board' },
      done: (s) => r1(s).cabbageCut,
      hint: {
        question: {
          id: 'Sayur ungu apa di rak kiri yang warnanya bisa berubah dalam suasana asam dan basa?',
          en: 'Which purple vegetable on the left shelf changes colour in acidic and basic conditions?',
        },
        analogy: {
          id: 'Seperti memotong sayur sebelum direbus supaya sarinya lebih mudah keluar.',
          en: 'Like chopping vegetables before boiling so their juices come out more easily.',
        },
        concept: {
          id: 'Ambil kubis ungu dari rak, lalu bawa ke talenan untuk dipotong. Potongan kubis akan menunggu di talenan.',
          en: 'Pick up the purple cabbage from the shelf, then bring it to the cutting board. The chopped cabbage will wait there.',
        },
        why: {
          id: 'Memotong kubis ungu memperbesar permukaan sehingga pigmen antosianin lebih cepat larut ke air. Antosianin inilah zat alami yang berubah warna sesuai tingkat keasaman (pH).',
          en: 'Chopping purple cabbage increases its surface area so the anthocyanin pigment dissolves into water faster. Anthocyanin is the natural dye that changes colour with acidity (pH).',
        },
      },
    },
    {
      id: 'r1-boil',
      title: { id: 'Rebus kubis pada 85–100 °C', en: 'Boil the cabbage at 85–100 °C' },
      done: (s) => r1(s).extractReady,
      hint: {
        question: {
          id: 'Suhu berapa yang cukup untuk menarik keluar warna kubis tanpa membuat airnya meluap?',
          en: 'What temperature extracts the cabbage colour without making the water overflow?',
        },
        analogy: {
          id: 'Seperti merebus sayur: api kecil kurang keluar warnanya, api besar membuat air meluap.',
          en: 'Like boiling vegetables: low heat gives weak colour, high heat makes it boil over.',
        },
        concept: {
          id: 'Bawa kubis terpotong ke panci, lalu di kompor atur panas sedang agar suhu berada di 85–100 °C sampai ekstrak siap. Di bawah 75 °C ekstraknya lemah.',
          en: 'Carry the chopped cabbage to the pot, then set medium heat so the temperature stays at 85–100 °C until the extract is ready. Below 75 °C it is weak.',
        },
        why: {
          id: 'Antosianin larut dalam air panas; suhu 85–100 °C menarik keluar warna paling banyak tanpa memicu luapan. Terlalu dingin membuat ekstrak lemah, terlalu panas berisiko boil-over dan luka bakar.',
          en: 'Anthocyanin dissolves in hot water; 85–100 °C extracts the most colour without boiling over. Too cool gives a weak extract, too hot risks a boil-over and burns.',
        },
      },
    },
    {
      id: 'r1-indicator',
      title: { id: 'Teteskan indikator ke sampel limbah', en: 'Drip indicator onto the waste sample' },
      done: (s) => r1(s).indicatorApplied && r1(s).indicatorColorKey !== null,
      hint: {
        question: {
          id: 'Menurutmu, warna apa yang muncul jika ekstrak kubis ungu diteteskan ke limbah yang asam?',
          en: 'What colour do you expect when purple cabbage extract is dripped onto acidic waste?',
        },
        analogy: {
          id: 'Seperti kertas lakmus alami yang dibuat dari dapur.',
          en: 'Like a natural litmus paper made from kitchen ingredients.',
        },
        concept: {
          id: 'Di meja limbah, teteskan ekstrak kubis ke sampel lalu baca warnanya. Asam: merah/pink; netral: ungu; basa: biru, hijau, atau kuning sesuai kekuatannya.',
          en: 'At the waste bench, drip the cabbage extract onto the sample and read the colour. Acid: red/pink; neutral: purple; base: blue, green, or yellow depending on strength.',
        },
        why: {
          id: 'Antosianin kubis ungu bekerja seperti indikator asam-basa alami: merah muda saat asam, ungu saat netral, biru-hijau-kuning saat basa. Warna ini menunjukkan apakah limbah perlu dinetralkan sebelum dibuang.',
          en: 'Purple cabbage anthocyanin works like a natural acid-base indicator: pink in acid, purple when neutral, blue-green-yellow in base. The colour shows whether waste needs neutralising before disposal.',
        },
      },
    },
    {
      id: 'r1-neutralize',
      title: { id: 'Netralkan limbah sampai pH 6,5–7,5', en: 'Neutralise the waste to pH 6.5–7.5' },
      done: (s) => r1(s).neutralized,
      hint: {
        question: {
          id: 'Jika indikator menunjukkan merah, sifat apa yang dimiliki limbah itu dan zat apa yang bisa menetralkannya?',
          en: 'If the indicator shows red, what is the nature of the waste and which substance can neutralise it?',
        },
        analogy: {
          id: 'Seperti menambahkan baking soda sedikit demi sedikit ke cuka sampai gelembungnya berhenti.',
          en: 'Like adding baking soda little by little to vinegar until the fizzing stops.',
        },
        concept: {
          id: 'Tambahkan NaOH setetes demi setetes sambil memantau indikator. Jika kelebihan dan warna berubah ke arah basa, koreksi dengan HCl sampai pH 6,5–7,5.',
          en: 'Add NaOH drop by drop while watching the indicator. If you overshoot towards base, correct with HCl until pH is 6.5–7.5.',
        },
        why: {
          id: 'Reaksi penetralan HCl + NaOH → NaCl + H2O mengubah asam dan basa menjadi garam dan air yang relatif aman. Ditambahkan sedikit demi sedikit agar pH tidak melewati rentang aman 6,5–7,5.',
          en: 'Neutralisation HCl + NaOH → NaCl + H2O turns the acid and base into relatively harmless salt and water. It is added drop by drop so the pH does not overshoot the safe 6.5–7.5 range.',
        },
      },
    },
    {
      id: 'r1-dispose',
      title: { id: 'Buang limbah yang sudah netral', en: 'Dispose of the neutralised waste' },
      done: (s) => r1(s).wasteDisposed,
      hint: {
        question: {
          id: 'Kapan limbah cair boleh dibuang ke saluran air menurut aturan game ini?',
          en: 'When may liquid waste go down the drain in this game?',
        },
        analogy: {
          id: 'Seperti memastikan air cucian tidak lagi membuat kulit perih sebelum dibuang.',
          en: 'Like making sure wash water no longer stings your skin before draining it.',
        },
        concept: {
          id: 'Setelah indikator menunjukkan pH 6,5–7,5, gunakan tombol buang di meja limbah.',
          en: 'Once the indicator confirms pH 6.5–7.5, use the drain button at the waste bench.',
        },
        why: {
          id: 'Hanya limbah dengan pH 6,5–7,5 yang aman dialirkan; asam atau basa kuat dapat merusak pipa logam dan membahayakan makhluk hidup di saluran air. Ini prinsip K3: olah dulu sebelum dibuang.',
          en: 'Only waste at pH 6.5–7.5 is safe to drain; strong acid or base can corrode metal pipes and harm life in waterways. This is the safety principle: treat it before you drain it.',
        },
      },
    },
    {
      id: 'r1-quiz',
      title: { id: 'Jawab pertanyaan & buka pintu', en: 'Answer the question & open the door' },
      done: (s) => r1(s).quizPassed,
      hint: {
        question: {
          id: 'Apa yang berubah pada sifat limbah setelah dinetralkan?',
          en: 'What changes about the waste after neutralisation?',
        },
        analogy: {
          id: 'Seperti memeriksa kunci sebelum membuka pintu berikutnya.',
          en: 'Like checking the key before opening the next door.',
        },
        concept: {
          id: 'Dekati pintu di kanan belakang, jawab pertanyaan pemahaman dengan benar, lalu lewati pintu.',
          en: 'Go to the door at the back right, answer the comprehension question correctly, then go through.',
        },
        why: {
          id: 'Pertanyaan pemahaman memastikan kamu memahami prinsip pH dan penetralan, bukan sekadar menebak urutan. Memahami pH membantu memilih cara pembuangan limbah yang aman di rumah.',
          en: 'The comprehension check confirms you understand pH and neutralisation, not just the button order. Understanding pH helps you choose a safe way to dispose of household waste.',
        },
      },
    },
  ],
  room2: [
    {
      id: 'r2-filter',
      title: { id: 'Dinginkan & saring minyak jelantah', en: 'Cool & filter the used cooking oil' },
      done: (s) => r2(s).oilFiltered,
      hint: {
        question: {
          id: 'Mengapa minyak yang masih sangat panas berbahaya saat dituang ke saringan?',
          en: 'Why is very hot oil dangerous when poured into a filter?',
        },
        analogy: {
          id: 'Seperti menggoreng: minyak panas yang tersentuh api atau air bisa memercik dan terbakar.',
          en: 'Like frying: hot oil touched by flame or water can spatter and catch fire.',
        },
        concept: {
          id: 'Di stasiun saringan, dinginkan minyak sampai 60 °C atau lebih rendah lalu saring perlahan. Jangan menuang tergesa atau menyiram wajan panas dengan air.',
          en: 'At the filter station, cool the oil to 60 °C or lower, then filter slowly. Never pour in a rush or put water on the hot pan.',
        },
        why: {
          id: 'Minyak panas mengeluarkan uap yang bisa tersulut api, dan air yang masuk ke wadah minyak panas langsung menguap menjadi uap yang menyemburkan minyak. Menyaring pada ≤60 °C memisahkan sisa makanan tanpa risiko kebakaran.',
          en: 'Hot oil releases vapour that can ignite, and water entering hot oil flashes to steam that spatters oil everywhere. Filtering at ≤60 °C removes food debris without the fire risk.',
        },
      },
    },
    {
      id: 'r2-weigh-oil',
      title: { id: 'TARE lalu timbang minyak 300 g', en: 'TARE then weigh 300 g of oil' },
      done: (s) => r2(s).oilWeighed,
      hint: {
        question: {
          id: 'Apa fungsi tombol TARE pada timbangan saat mangkuk kosong sudah diletakkan?',
          en: 'What does the TARE button do once the empty bowl is on the scale?',
        },
        analogy: {
          id: 'Seperti menimbang beras di mangkuk: nol-kan dulu berat mangkuknya.',
          en: 'Like weighing rice in a bowl: zero the bowl weight first.',
        },
        concept: {
          id: 'Letakkan mangkuk di timbangan, tekan TARE sampai 0,0 g, lalu masukkan minyak hasil saringan. Tanpa TARE, massa terbaca 352 g dan takaran sabun jadi salah.',
          en: 'Place the bowl on the scale, press TARE until it reads 0.0 g, then add the filtered oil. Without TARE it reads 352 g and the soap recipe is wrong.',
        },
        why: {
          id: 'Tombol TARE mengurangkan massa mangkuk atau kertas timbang sehingga yang terbaca hanya massa zatnya. Takaran minyak yang tepat menentukan jumlah NaOH pada reaksi saponifikasi; salah takaran membuat sabun gagal.',
          en: 'TARE subtracts the bowl or weighing paper so only the substance is measured. The right oil mass determines how much NaOH the saponification needs; a wrong mass ruins the batch.',
        },
      },
    },
    {
      id: 'r2-gloves-naoh',
      title: { id: 'Pakai sarung tangan & timbang NaOH 40,2 g', en: 'Wear gloves & weigh 40.2 g NaOH' },
      done: (s) => r2(s).glovesWorn && r2(s).naohWeighed,
      hint: {
        question: {
          id: 'Zat kaustik apa yang dibutuhkan sekitar 40,2 g untuk 300 g minyak, dan pelindung apa yang wajib dipakai?',
          en: 'Which caustic substance is needed at about 40.2 g for 300 g of oil, and what protection is essential?',
        },
        analogy: {
          id: 'Seperti memakai sarung tangan saat memegang pembersih oven.',
          en: 'Like wearing gloves when handling oven cleaner.',
        },
        concept: {
          id: 'Ambil sarung tangan dari kotak. Di timbangan, letakkan kertas timbang, tekan TARE, lalu timbang NaOH. Rumusnya 300 g × 0,141 × 0,95 ≈ 40,2 g.',
          en: 'Take gloves from the box. On the scale, place weighing paper, press TARE, then weigh NaOH. The formula is 300 g × 0.141 × 0.95 ≈ 40.2 g.',
        },
        why: {
          id: 'NaOH adalah basa kaustik yang bereaksi dengan lemak kulit (saponifikasi) dan merusak lapisan pelindung kulit. Sarung tangan serta kertas timbang yang di-TARE melindungi kulit dan menjaga takaran akurat.',
          en: 'NaOH is a caustic base that reacts with skin fats (saponification) and breaks down the skin barrier. Gloves and tared weighing paper protect the skin and keep the dose accurate.',
        },
      },
    },
    {
      id: 'r2-dissolve',
      title: { id: 'Larutkan NaOH ke dalam air', en: 'Dissolve NaOH into water' },
      done: (s) => r2(s).naohDissolved,
      hint: {
        question: {
          id: 'Mana yang lebih aman: memasukkan NaOH ke air, atau menuang air ke NaOH?',
          en: 'Which is safer: adding NaOH to water, or pouring water onto NaOH?',
        },
        analogy: {
          id: 'Seperti menabur garam sedikit demi sedikit ke air, bukan menuang air ke wadah garam.',
          en: 'Like sprinkling salt slowly into water, not pouring water onto a container of salt.',
        },
        concept: {
          id: 'Bawa NaOH ke meja pelarutan, lalu masukkan sedikit demi sedikit ke dalam 100 g air sambil diaduk. Menuang air ke NaOH memicu percikan panas.',
          en: 'Carry NaOH to the dissolving bench, then add it little by little into 100 g of water while stirring. Pouring water onto NaOH causes hot spatter.',
        },
        why: {
          id: 'Melarutkan NaOH sangat eksotermik (melepas panas). Menambahkan NaOH padat ke air sedikit demi sedikit memberi panas ruang menyebar; menuang air ke NaOH membuat air mendidih seketika dan memercikkan larutan basa panas.',
          en: 'Dissolving NaOH is strongly exothermic (releases heat). Adding solid NaOH slowly to water lets the heat spread; pouring water onto NaOH flashes it to steam and spatters hot alkaline solution.',
        },
      },
    },
    {
      id: 'r2-saponify',
      title: { id: 'Panaskan 45–60 °C sambil aduk sampai jadi sabun', en: 'Heat at 45–60 °C and stir until soap forms' },
      done: (s) => r2(s).soapDone,
      hint: {
        question: {
          id: 'Suhu dan kebiasaan apa yang diperlukan agar reaksi pembentukan sabun berjalan tanpa meluap?',
          en: 'What temperature and habit keep the soap reaction going without overflowing?',
        },
        analogy: {
          id: 'Seperti memasak bubur: api sedang dan terus diaduk agar tidak gosong atau meluap.',
          en: 'Like cooking porridge: medium heat and constant stirring so it does not scorch or boil over.',
        },
        concept: {
          id: 'Pastikan breaker tidak trip. Campur minyak dan larutan NaOH di kompor sabun, atur suhu 45–60 °C, lalu aduk terus sampai selesai. Hindari menambah beban listrik berlebih.',
          en: 'Make sure the breaker has not tripped. Combine oil and NaOH solution on the soap hotplate, hold 45–60 °C, and keep stirring until done. Avoid overloading the electrical circuit.',
        },
        why: {
          id: 'Saponifikasi adalah reaksi trigliserida + 3 NaOH → gliserol + 3 sabun. Suhu 45–60 °C mempercepat reaksi; panas berlebih membuat busa meluap, dan menambah beban listrik berlebih dapat memicu kebakaran.',
          en: 'Saponification is triglyceride + 3 NaOH → glycerol + 3 soap. A temperature of 45–60 °C speeds the reaction; excess heat makes foam overflow, and overloading the circuit can start a fire.',
        },
      },
    },
    {
      id: 'r2-quiz',
      title: { id: 'Jawab pertanyaan & buka pintu', en: 'Answer the question & open the door' },
      done: (s) => r2(s).quizPassed,
      hint: {
        question: {
          id: 'Mengapa urutan pelarutan NaOH penting untuk keselamatan?',
          en: 'Why does the order of dissolving NaOH matter for safety?',
        },
        analogy: {
          id: 'Seperti kunci yang harus diputar sebelum pintu berikutnya terbuka.',
          en: 'Like turning the key before the next door opens.',
        },
        concept: {
          id: 'Dekati pintu belakang kanan, jawab pertanyaan pemahaman dengan benar, lalu masuk ke Ruang 3.',
          en: 'Go to the back-right door, answer the comprehension question correctly, then enter Room 3.',
        },
        why: {
          id: 'Pertanyaan pemahaman menguji apakah kamu paham mengapa urutan pelarutan NaOH dan perlindungan diri penting, bukan hanya menghafal langkah. Prinsip ini berlaku saat memakai pembersih kuat di rumah.',
          en: 'The comprehension check tests whether you understand why the NaOH dissolving order and personal protection matter, not just the steps. The same principle applies when using strong cleaners at home.',
        },
      },
    },
  ],
  room3: [
    {
      id: 'r3-labels',
      title: { id: 'Baca label botol pembersih', en: 'Read the cleaner bottle labels' },
      done: (s) => r3(s).labelsRead,
      hint: {
        question: {
          id: 'Dua bahan apa yang tidak boleh dicampur, dan bagaimana mengenalinya dari label?',
          en: 'Which two ingredients must never be mixed, and how do you recognise them from the labels?',
        },
        analogy: {
          id: 'Seperti membaca label makanan sebelum mencampur bahan di dapur.',
          en: 'Like reading food labels before combining ingredients in the kitchen.',
        },
        concept: {
          id: 'Di rak botol, baca label pemutih (NaOCl) dan pembersih asam (HCl). Jangan mengendus uap botol secara langsung.',
          en: 'At the bottle shelf, read the bleach (NaOCl) and acidic cleaner (HCl) labels. Never sniff bottle vapours directly.',
        },
        why: {
          id: 'Label mengungkap bahan aktif: pemutih mengandung NaOCl dan pembersih kerak mengandung HCl. Mengetahui identitas bahan mencegah pencampuran yang menghasilkan gas klorin (Cl2) beracun, dan melatih kebiasaan K3 membaca label sebelum memakai.',
          en: 'Labels reveal the active ingredients: bleach contains NaOCl and descaling cleaner contains HCl. Knowing what a product holds prevents mixing that releases toxic chlorine gas (Cl2), and builds the safety habit of reading labels first.',
        },
      },
    },
    {
      id: 'r3-store',
      title: { id: 'Simpan pemutih & asam di wadah terpisah', en: 'Store bleach & acid separately' },
      done: (s) => r3(s).bleachStored && r3(s).acidStored,
      hint: {
        question: {
          id: 'Mengapa pemutih dan pembersih asam tidak boleh disimpan berdampingan tanpa pemisah?',
          en: 'Why must bleach and acidic cleaner not be stored side by side without separation?',
        },
        analogy: {
          id: 'Seperti memisahkan obat dan pembersih di lemari yang aman.',
          en: 'Like separating medicine and cleaners in a safe cupboard.',
        },
        concept: {
          id: 'Pindahkan pemutih ke rak khusus pemutih dan pembersih asam ke rak khusus asam di stasiun penyimpanan terpisah.',
          en: 'Move bleach to the bleach rack and acidic cleaner to the acid rack at the separate storage station.',
        },
        why: {
          id: 'Pemutih (NaOCl) dan pembersih asam (HCl) dapat bereaksi menghasilkan gas klorin (Cl2) bila bocor dan tercampur. Menyimpannya di rak terpisah dengan wadah sekunder mencegah tumpahan dan uap berbahaya di rumah.',
          en: 'Bleach (NaOCl) and acidic cleaner (HCl) can react to release toxic chlorine gas (Cl2) if a leak lets them mix. Storing them on separate racks with secondary containers prevents spills and dangerous fumes at home.',
        },
      },
    },
    {
      id: 'r3-leftover',
      title: { id: 'Beri label sisa cairan', en: 'Label the leftover liquid' },
      done: (s) => r3(s).leftoverLabeled,
      hint: {
        question: {
          id: 'Apa risiko botol tanpa label berisi sisa cairan?',
          en: 'What is the risk of an unlabelled bottle of leftover liquid?',
        },
        analogy: {
          id: 'Seperti botol minum tanpa label yang bisa dikira air.',
          en: 'Like an unlabelled drink bottle that could be mistaken for water.',
        },
        concept: {
          id: 'Di meja pelabelan, pilih untuk memberi label lengkap dan menyimpan terpisah. Jangan menyimpan sisa di botol tanpa label.',
          en: 'At the labelling bench, choose to label it fully and store it separately. Never store leftovers in an unlabelled bottle.',
        },
        why: {
          id: 'Cairan tanpa label bisa dikira air atau minuman lalu terminum, atau tercampur bahan lain dan bereaksi berbahaya. Label berisi nama, konsentrasi, bahaya, dan tanggal mencegah keracunan dan salah pakai di rumah.',
          en: 'An unlabelled liquid can be mistaken for water or a drink and swallowed, or mixed with another product and react dangerously. A label with name, concentration, hazards, and date prevents poisoning and misuse at home.',
        },
      },
    },
    {
      id: 'r3-hood',
      title: { id: 'Operasikan ventilasi & sash lemari asam', en: 'Operate the fume hood ventilation & sash' },
      done: (s) => r3(s).hoodWorked && r3(s).ventilationOn && r3(s).sash === 'closed',
      hint: {
        question: {
          id: 'Bagaimana posisi sash dan ventilasi yang benar saat bekerja, lalu setelah selesai?',
          en: 'What are the correct sash and ventilation positions while working, and afterwards?',
        },
        analogy: {
          id: 'Seperti jendela dapur: buka secukupnya saat memasak, tutup setelah selesai, dan nyalakan penghisap.',
          en: 'Like a kitchen window: open it partway while cooking, close it afterwards, and turn on the extractor.',
        },
        concept: {
          id: 'Di lemari asam: nyalakan ventilasi, turunkan sash ke posisi kerja, lalu tutup sash setelah selesai. Lemari asam tidak membuat pencampuran pemutih dan asam boleh dilakukan.',
          en: 'At the fume hood: turn on ventilation, lower the sash to the working position, then close it afterwards. A fume hood does not make mixing bleach and acid acceptable.',
        },
        why: {
          id: 'Ventilasi lemari asam menghisap uap berbahaya menjauh dari pernapasan dan sash melindungi wajah dari percikan. Namun lemari asam hanya mengurangi paparan; ia tidak membuat pencampuran pemutih dan asam menjadi aman.',
          en: 'Fume hood ventilation pulls hazardous vapours away from your breathing zone and the sash shields your face from splashes. But a hood only reduces exposure; it does not make mixing bleach and acid safe.',
        },
      },
    },
    {
      id: 'r3-quiz',
      title: { id: 'Jawab pertanyaan & buka Vault', en: 'Answer the question & open the Vault' },
      done: (s) => r3(s).quizPassed,
      hint: {
        question: {
          id: 'Gas apa yang terbentuk dari NaOCl + HCl, dan apakah lemari asam membuatnya aman?',
          en: 'Which gas forms from NaOCl + HCl, and does a fume hood make it safe?',
        },
        analogy: {
          id: 'Seperti asap beracun yang tetap berbahaya walau ada kipas penghisap.',
          en: 'Like toxic fumes that remain dangerous even with an extractor fan.',
        },
        concept: {
          id: 'Dekati pintu Vault di kanan belakang, jawab pertanyaan pemahaman dengan benar, lalu buka Vault.',
          en: 'Go to the Vault door at the back right, answer the comprehension question correctly, then open the Vault.',
        },
        why: {
          id: 'Konsep kuncinya: NaOCl + asam (HCl) → gas klorin (Cl2) yang beracun, dan lemari asam hanya mengurangi paparan. Memahami alasannya membuat kamu bisa menolak pencampuran berbahaya di rumah, bukan sekadar menghafal larangan.',
          en: 'The key concept: NaOCl + acid (HCl) → toxic chlorine gas (Cl2), and a fume hood only reduces exposure. Understanding why lets you refuse dangerous mixing at home instead of merely memorising a rule.',
        },
      },
    },
  ],
  vault: [],
};

export const CURRENT_ROOM_KEY: Record<RoomId, string> = {
  room1: 'room1',
  room2: 'room2',
  room3: 'room3',
  vault: 'vault',
};

export const getStepsWithState = (state: GameState, room: RoomId): Array<StepDef & { completed: boolean }> =>
  STEPS[room].map((step) => ({ ...step, completed: step.done(state) }));

export const getCurrentStep = (state: GameState): StepDef | null =>
  STEPS[state.room].find((step) => !step.done(state)) ?? null;

export const isRoomTargetDone = (state: GameState, room: Exclude<RoomId, 'vault'>): boolean => {
  switch (room) {
    case 'room1':
      return state.room1.wasteDisposed;
    case 'room2':
      return state.room2.soapDone;
    case 'room3':
      return (
        state.room3.labelsRead &&
        state.room3.bleachStored &&
        state.room3.acidStored &&
        state.room3.leftoverLabeled &&
        state.room3.hoodWorked &&
        state.room3.ventilationOn &&
        state.room3.sash === 'closed'
      );
  }
};
