import type { Loc } from './types';

/** The 14 hands-on processes that earn a close-up animation + chemistry/K3 explanation. */
export type ProcessId =
  | 'cut'
  | 'boil'
  | 'indicator'
  | 'neutralize'
  | 'dispose'
  | 'filter'
  | 'weigh-oil'
  | 'weigh-naoh'
  | 'dissolve'
  | 'saponify'
  | 'read-labels'
  | 'store-bottles'
  | 'label-leftover'
  | 'hood';

/** Animation key used by the modal stage (`data-anim`); one deliberate scene per process. */
export type ProcessAnim = ProcessId;

export interface ProcessDef {
  id: ProcessId;
  /** Short process name shown as the modal title. */
  title: Loc;
  /** What was done correctly and how it solves the escape-room step. */
  how: Loc;
  /** The chemistry concept or reason behind the step, in everyday language. */
  why: Loc;
  /** Real-world household safety & health takeaway. */
  k3: Loc;
  /** Plain reaction/formula where relevant (language-neutral). */
  equation?: string;
  /** Existing icon name from src/ui/icons.ts. */
  icon: string;
  anim: ProcessAnim;
}

export const PROCESS_IDS: readonly ProcessId[] = [
  'cut',
  'boil',
  'indicator',
  'neutralize',
  'dispose',
  'filter',
  'weigh-oil',
  'weigh-naoh',
  'dissolve',
  'saponify',
  'read-labels',
  'store-bottles',
  'label-leftover',
  'hood',
];

export const PROCESSES: Record<ProcessId, ProcessDef> = {
  cut: {
    id: 'cut',
    title: { id: 'Memotong kubis', en: 'Chopping the cabbage' },
    how: {
      id: 'Kubis merah dipotong kecil-kecil di talenan agar permukaannya makin luas, lalu siap dimasukkan ke panci.',
      en: 'The red cabbage is chopped small on the board to expose more surface, ready to go into the pot.',
    },
    why: {
      id: 'Memotong memperluas permukaan kubis, sehingga antosianin (zat warna alami penanda asam-basa) lebih mudah larut ke dalam air panas.',
      en: 'Chopping increases the surface area, so anthocyanin, the natural acid-base indicator in red cabbage, dissolves more easily into hot water.',
    },
    k3: {
      id: 'Pegang pisau dengan benar dan arahkan mata pisau menjauh dari jari. Letakkan talenan antislip di permukaan rata dan jauhkan pisau dari jangkauan anak-anak.',
      en: 'Hold the knife properly and keep the blade pointed away from your fingers. Set an anti-slip board on a flat surface and keep knives out of children’s reach.',
    },
    icon: 'knife',
    anim: 'cut',
  },
  boil: {
    id: 'boil',
    title: { id: 'Merebus ekstrak', en: 'Boiling the extract' },
    how: {
      id: 'Kubis direbus pada suhu 85–100 °C sampai airnya berwarna ungu, lalu api dimatikan.',
      en: 'The cabbage is simmered at 85–100 °C until the water turns purple, then the heat is turned off.',
    },
    why: {
      id: 'Air panas menarik antosianin keluar dari kubis. Suhu 85–100 °C sudah cukup untuk melarutkan zat warna tanpa membuat air meluap.',
      en: 'Hot water pulls anthocyanin out of the cabbage. Holding 85–100 °C is enough to extract the colour without boiling over.',
    },
    k3: {
      id: 'Jangan tinggalkan panci mendidih tanpa pengawasan dan kecilkan api agar tidak meluap. Tutup panci saat memanaskan dan jauhkan gagangnya dari jangkauan anak-anak.',
      en: 'Never leave a boiling pot unattended, and lower the heat so it does not boil over. Cover the pot while heating and keep the handle out of children’s reach.',
    },
    icon: 'flame',
    anim: 'boil',
  },
  indicator: {
    id: 'indicator',
    title: { id: 'Menambah indikator', en: 'Adding the indicator' },
    how: {
      id: 'Ekstrak kubis diteteskan ke sampel limbah di gelas ukur untuk melihat sifat asam atau basanya lewat perubahan warna.',
      en: 'The cabbage extract is dripped into the waste sample in the beaker so its acidity or alkalinity shows through the colour change.',
    },
    why: {
      id: 'Antosianin berubah warna mengikuti pH: merah muda saat asam, ungu saat netral, dan biru-hijau hingga kuning saat basa.',
      en: 'Anthocyanin changes colour with pH: pink-red in acid, purple when neutral, and blue-green to yellow in a base.',
    },
    k3: {
      id: 'Jangan pernah mencium atau mencicipi cairan untuk mengenali isinya; gunakan indikator dan label. Cuci tangan setelah memegang sampel.',
      en: 'Never smell or taste a liquid to identify it; use an indicator and label instead. Wash your hands after handling samples.',
    },
    icon: 'flask',
    anim: 'indicator',
  },
  neutralize: {
    id: 'neutralize',
    title: { id: 'Menetralkan limbah', en: 'Neutralising the waste' },
    how: {
      id: 'Teteskan larutan basa (NaOH) atau asam (HCl) sedikit-sedikit sambil memantau warna indikator, sampai warna ungu menandakan pH 6,5–7,5.',
      en: 'Add drops of base (NaOH) or acid (HCl) little by little while watching the indicator colour, until purple marks pH 6.5–7.5.',
    },
    why: {
      id: 'Asam dan basa saling menetralkan dan membentuk garam serta air, sehingga cairan tidak lagi korosif.',
      en: 'An acid and a base neutralise each other to form salt and water, so the liquid is no longer corrosive.',
    },
    k3: {
      id: 'Tambahkan penetral sedikit-sedikit dan tunggu reaksinya selesai sebelum menambah lagi. Pakai sarung tangan dan kacamata pelindung karena asam maupun basa kuat dapat melukai kulit dan mata.',
      en: 'Add the neutraliser a little at a time and let the reaction finish before adding more. Wear gloves and eye protection, because strong acids and bases can hurt skin and eyes.',
    },
    equation: 'HCl + NaOH → NaCl + H₂O',
    icon: 'flask',
    anim: 'neutralize',
  },
  dispose: {
    id: 'dispose',
    title: { id: 'Membuang limbah', en: 'Disposing of the waste' },
    how: {
      id: 'Limbah yang sudah netral (pH 6,5–7,5) dibuang ke saluran air, tidak dibiarkan menumpuk di gelas ukur.',
      en: 'The neutralised waste (pH 6.5–7.5) is poured down the drain instead of being left in the beaker.',
    },
    why: {
      id: 'Larutan yang sudah mendekati netral tidak lagi membahayakan saluran air dan lingkungan. Cairan asam atau basa mentah yang langsung dibuang bisa merusak pipa dan mencemari air.',
      en: 'A near-neutral solution is no longer harmful to drains and the environment. Raw acid or base poured straight away can corrode pipes and pollute water.',
    },
    k3: {
      id: 'Hanya buang limbah yang sudah dicek netral; jangan pernah menuang asam atau basa kuat langsung ke saluran air. Bilas gelas ukur dengan air mengalir dan cuci tangan.',
      en: 'Only pour away waste you have checked is neutral; never tip raw acid or strong base down the drain. Rinse the beaker under running water and wash your hands.',
    },
    icon: 'sink',
    anim: 'dispose',
  },
  filter: {
    id: 'filter',
    title: { id: 'Menyaring minyak', en: 'Filtering the oil' },
    how: {
      id: 'Minyak didinginkan dulu sampai 60 °C atau kurang, lalu disaring lewat kain ke dalam wadah bersih.',
      en: 'The oil is cooled to 60 °C or below first, then filtered through cloth into a clean jar.',
    },
    why: {
      id: 'Menyaring memisahkan sisa makanan dan kotoran dari minyak, sehingga sabun tidak berbintik dan reaksinya lebih merata. Mendinginkan minyak mencegah cipratan dan uap panas saat dituang.',
      en: 'Filtering removes food bits and dirt from the oil, so the soap comes out clean and the reaction is more even. Cooling the oil first prevents spatter and hot steam when pouring.',
    },
    k3: {
      id: 'Jangan menyaring minyak yang masih panas, dan jangan pernah menuang air ke minyak panas karena bisa memicu api. Jauhkan kain dan kertas dari kompor.',
      en: 'Never filter oil while it is still hot, and never pour water into hot oil because it can flare up into fire. Keep cloth and paper away from the stove.',
    },
    icon: 'filter',
    anim: 'filter',
  },
  'weigh-oil': {
    id: 'weigh-oil',
    title: { id: 'Menimbang minyak', en: 'Weighing the oil' },
    how: {
      id: 'Wadah kosong diletakkan di timbangan lalu tombol TARE ditekan sehingga angka kembali 0,0 g. Setelah minyak dituang, timbangan menunjukkan tepat 300 g.',
      en: 'The empty bowl goes on the scale and TARE is pressed so the reading returns to 0.0 g. Once the oil is poured in, the scale reads exactly 300 g.',
    },
    why: {
      id: 'TARE menghapus berat wadah, sehingga yang terbaca hanya berat minyak. Resep sabun membutuhkan perbandingan minyak dan NaOH yang tepat agar sabun mengental sempurna.',
      en: 'TARE removes the bowl’s own mass, so the reading shows only the oil. A soap recipe needs the right balance of oil and NaOH for the soap to set properly.',
    },
    k3: {
      id: 'Letakkan timbangan di permukaan datar dan keras, lalu tuang minyak perlahan agar tidak tumpah. Lap tumpahan minyak segera karena lantai berminyak licin dan mudah terbakar.',
      en: 'Put the scale on a flat, hard surface and pour the oil slowly so it does not spill. Wipe up oil spills at once, because oily floors are slippery and catch fire easily.',
    },
    icon: 'scale',
    anim: 'weigh-oil',
  },
  'weigh-naoh': {
    id: 'weigh-naoh',
    title: { id: 'Menimbang NaOH', en: 'Weighing the NaOH' },
    how: {
      id: 'Kertas timbang diletakkan lalu TARE ditekan, baru NaOH ditambahkan sampai timbangan menunjukkan sekitar 40,2 g. Angka ini berasal dari 300 g minyak × 0,141 × 0,95 ≈ 40,2 g.',
      en: 'The weighing paper goes on and TARE is pressed, then NaOH is added until the display reads about 40.2 g. This comes from 300 g oil × 0.141 × 0.95 ≈ 40.2 g.',
    },
    why: {
      id: 'Jumlah NaOH menentukan apakah sabun jadi dengan baik atau malah terlalu basa dan mengiritasi kulit. TARE membuat berat kertas tidak ikut terhitung.',
      en: 'The amount of NaOH decides whether the soap sets properly or turns out too alkaline and irritates skin. TARE keeps the paper’s mass out of the reading.',
    },
    k3: {
      id: 'NaOH bersifat kaustik dan dapat membakar kulit serta mata. Kenakan sarung tangan, jangan menyentuh butiran dengan tangan kosong, dan segera bilas dengan air mengalir bila terkena kulit.',
      en: 'NaOH is caustic and can burn skin and eyes. Wear gloves, never touch the granules with bare hands, and rinse with running water straight away if any gets on your skin.',
    },
    icon: 'beaker',
    anim: 'weigh-naoh',
  },
  dissolve: {
    id: 'dissolve',
    title: { id: 'Melarutkan NaOH', en: 'Dissolving the NaOH' },
    how: {
      id: 'NaOH dimasukkan perlahan-lahan ke dalam air (bukan sebaliknya) sedikit demi sedikit sambil diaduk sampai larut.',
      en: 'NaOH is added slowly to the water (never the other way around) a little at a time while stirring until it dissolves.',
    },
    why: {
      id: 'Melarutkan NaOH melepas panas yang sangat besar (reaksi eksotermis), sehingga air bisa memanas dan memercik. Selalu tambahkan NaOH ke air agar panasnya menyebar dengan aman.',
      en: 'Dissolving NaOH releases a lot of heat (an exothermic reaction), so the water can get very hot and spatter. Always add NaOH to water so the heat spreads out safely.',
    },
    k3: {
      id: 'Kenakan sarung tangan dan kacamata pelindung, dan jangan pernah menuang air ke NaOH padat. Jika larutan memanas, biarkan dingin sebelum lanjut; bilas kulit yang terkena dengan air mengalir.',
      en: 'Wear gloves and eye protection, and never pour water onto solid NaOH. If the solution gets hot, let it cool before going on; rinse any skin contact under running water.',
    },
    icon: 'drop',
    anim: 'dissolve',
  },
  saponify: {
    id: 'saponify',
    title: { id: 'Membuat sabun', en: 'Making soap' },
    how: {
      id: 'Minyak dan larutan NaOH dicampur di atas hotplate, lalu diaduk pada suhu 45–60 °C sampai mengental menjadi pasta sabun.',
      en: 'The oil and NaOH solution are mixed on the hotplate, then stirred at 45–60 °C until they thicken into soap paste.',
    },
    why: {
      id: 'Ini reaksi saponifikasi: minyak (trigliserida) bereaksi dengan NaOH menghasilkan sabun dan gliserol. Suhu yang stabil membuat reaksi berjalan merata tanpa mendidih atau meluap.',
      en: 'This is saponification: oil (a triglyceride) reacts with NaOH to make soap and glycerol. A steady temperature lets the reaction run evenly without boiling or overflowing.',
    },
    k3: {
      id: 'Larutan NaOH masih kaustik sebelum bereaksi sempurna, jadi pakai sarung tangan dan kacamata pelindung serta aduk perlahan agar tidak memercik. Jangan menumpuk alat pemanas di satu stopkontak agar kabel tidak panas berlebih. Sabun ini adalah simulasi sabun cuci, bukan sabun untuk kulit.',
      en: 'The NaOH solution stays caustic until the reaction is complete, so wear gloves and eye protection and stir gently to avoid spatter. Do not overload one socket with heaters so cables do not overheat. This soap is a laundry-soap simulation, not soap for skin.',
    },
    equation: 'C₃H₅(OOCR)₃ + 3 NaOH → 3 RCOONa + C₃H₅(OH)₃',
    icon: 'sparkles',
    anim: 'saponify',
  },
  'read-labels': {
    id: 'read-labels',
    title: { id: 'Membaca label', en: 'Reading the labels' },
    how: {
      id: 'Label pada botol dibaca dengan teliti, sehingga cairan pemutih dikenali sebagai NaOCl dan pembersih asam sebagai HCl.',
      en: 'The bottle labels are read carefully, identifying the bleach as NaOCl and the acidic cleaner as HCl.',
    },
    why: {
      id: 'NaOCl adalah pemutih yang bersifat basa, sedangkan HCl adalah asam. Jika dicampur, keduanya bereaksi menghasilkan gas klorin (Cl₂) yang beracun dan dapat melukai paru-paru.',
      en: 'NaOCl is a basic bleach, while HCl is an acid. If mixed, they react to release toxic chlorine gas (Cl₂) that can damage the lungs.',
    },
    k3: {
      id: 'Baca label sebelum memakai produk pembersih apa pun, dan jangan pernah mencampur pemutih dengan pembersih asam. Simpan produk sesuai petunjuk label dan jauhkan dari anak-anak.',
      en: 'Read the label before using any cleaning product, and never mix bleach with an acidic cleaner. Store products as their labels say and keep them away from children.',
    },
    equation: 'NaOCl + 2 HCl → NaCl + H₂O + Cl₂',
    icon: 'bottle',
    anim: 'read-labels',
  },
  'store-bottles': {
    id: 'store-bottles',
    title: { id: 'Menyimpan botol terpisah', en: 'Storing bottles apart' },
    how: {
      id: 'Botol pemutih (NaOCl) dan botol pembersih asam (HCl) diletakkan di rak yang berbeda, dipisahkan oleh sekat.',
      en: 'The bleach bottle (NaOCl) and the acidic cleaner bottle (HCl) are placed on different shelves, separated by a divider.',
    },
    why: {
      id: 'Penyimpanan terpisah mencegah kedua cairan bertemu atau tertukar, sehingga tidak ada kesempatan bereaksi menjadi gas klorin yang beracun.',
      en: 'Storing them apart keeps the two liquids from meeting or being swapped, so they never get the chance to react into toxic chlorine gas.',
    },
    k3: {
      id: 'Simpan bahan kimia rumah tangga di tempat tinggi, tertutup, sejuk, dan terpisah dari makanan. Biarkan produk di wadah aslinya dan jangan menuangnya ke botol minuman bekas.',
      en: 'Store household chemicals high up, closed, cool, and away from food. Keep products in their original containers and never refill drink bottles with them.',
    },
    icon: 'cabinet',
    anim: 'store-bottles',
  },
  'label-leftover': {
    id: 'label-leftover',
    title: { id: 'Memberi label sisa cairan', en: 'Labelling the leftover' },
    how: {
      id: 'Sisa cairan di botol tak berlabel diberi label yang jelas berisi nama isinya, lalu disimpan terpisah dari botol lain.',
      en: 'The unlabelled leftover is given a clear label naming its contents, then stored apart from the other bottles.',
    },
    why: {
      id: 'Botol tak berlabel membuat orang mengira isinya aman atau menukarnya dengan bahan lain. Label yang jelas mencegah tertukar dan tertelan.',
      en: 'An unlabelled bottle can be mistaken for something harmless or swapped with another product. A clear label prevents mix-ups and accidental swallowing.',
    },
    k3: {
      id: 'Beri label pada setiap wadah sisa yang akan disimpan, dan buang yang tidak diperlukan sesuai petunjuk. Jangan pernah memakai botol bekas makanan atau minuman untuk bahan kimia.',
      en: 'Label every leftover container you keep, and dispose of what you do not need as directed. Never reuse food or drink bottles for chemicals.',
    },
    icon: 'tag',
    anim: 'label-leftover',
  },
  hood: {
    id: 'hood',
    title: { id: 'Memakai lemari asam', en: 'Using the fume hood' },
    how: {
      id: 'Ventilasi dinyalakan, kaca pelindung diturunkan ke posisi kerja, lalu ditutup rapat setelah pekerjaan selesai.',
      en: 'The ventilation is switched on, the sash is lowered to working height, then closed fully after the work is done.',
    },
    why: {
      id: 'Kipas lemari asam menarik uap berbahaya menjauh dari wajah dan membuangnya ke luar ruangan. Menutup kaca pelindung saat tidak dipakai menahan uap agar tidak bocor ke ruangan.',
      en: 'The hood fan pulls harmful vapours away from your face and vents them outside. Closing the sash when not in use keeps vapours from leaking into the room.',
    },
    k3: {
      id: 'Nyalakan ventilasi sebelum bekerja dan jangan memasukkan kepala ke dalam lemari asam. Ingat: lemari asam melindungi dari uap, tetapi tidak membuat campuran pemutih dan asam jadi aman. Jangan pernah mencampurnya.',
      en: 'Switch the ventilation on before working and never put your head inside the hood. Remember: a fume hood protects you from vapours, but it does not make mixing bleach and acid safe. Never mix them.',
    },
    icon: 'hood',
    anim: 'hood',
  },
};

/** Bilingual chrome for the process modal (kept out of i18n.ts on purpose). */
export const PROCESS_UI: {
  eyebrow: Loc;
  how: Loc;
  why: Loc;
  k3: Loc;
  continue: Loc;
  done: Loc;
} = {
  eyebrow: { id: 'Proses', en: 'Process' },
  how: { id: 'Cara menyelesaikan', en: 'How to solve it' },
  why: { id: 'Konsep & alasan', en: 'Concept & why' },
  k3: { id: 'K3 rumah tangga', en: 'Household safety & health' },
  continue: { id: 'Lanjut', en: 'Continue' },
  done: { id: 'Proses selesai', en: 'Process complete' },
};
