import type { AppCategory, IconKey, NavMenuActionType, PastelTheme, PortalSettings } from './types';

export const ASSETS = {
  welcomeMascot: '/src/assets/images/mascot_family4_hello_1797217372148.jpg',
  welcomeMascotHello: '/src/assets/images/mascot_family4_hello_1797217372148.jpg',
  welcomeMascotHappy: '/src/assets/images/mascot_family4_happy_1797217371909.jpg',
  defaultAvatar: '/src/assets/images/avatar_hijabi_mom_1797217075769.jpg',
  defaultAvatarMom: '/src/assets/images/avatar_hijabi_mom_1797217075769.jpg',
  defaultAvatarDad: '/src/assets/images/avatar_father_dad_1797217742528.jpg',
  catalogBanner: '/src/assets/images/catalog_banner_illustration_1797177367378.jpg',
} as const;

const MALE_HONORIFICS = new Set([
  'ayah', 'ayahanda', 'bapak', 'bpk', 'pak', 'papa', 'papah', 'papi', 'abi', 'abah',
  'daddy', 'dad', 'mas', 'bang', 'abang', 'om', 'bro', 'mr', 'tuan', 'kang', 'aa',
  'uda', 'suami', 'ustadz', 'ustad', 'haji', 'gus', 'koh', 'koko', 'engko', 'papi',
]);

const FEMALE_HONORIFICS = new Set([
  'ibu', 'ibunda', 'bunda', 'bun', 'mama', 'mamah', 'mami', 'umi', 'ummi', 'mom',
  'mommy', 'mbak', 'mba', 'teh', 'teteh', 'istri', 'nyonya', 'ny', 'bu', 'tante',
  'sista', 'sis', 'ustadzah', 'hajjah', 'mrs', 'ms', 'miss', 'cici', 'cece',
]);

const COMMON_MALE_NAMES = new Set([
  'abdul', 'abdullah', 'abimanyu', 'achmad', 'adam', 'ade', 'adi', 'adit', 'aditya',
  'adnan', 'afif', 'afrizal', 'agung', 'agus', 'ahmad', 'akbar', 'akmal', 'alam',
  'alan', 'albert', 'aldi', 'aldo', 'alex', 'alfian', 'alfin', 'ali', 'alief', 'alif',
  'alvin', 'amar', 'amir', 'amri', 'anas', 'andi', 'andika', 'andre', 'andrew', 'andri',
  'andrian', 'andy', 'angga', 'anggoro', 'anton', 'antonio', 'anwar', 'apri', 'ardi',
  'ardian', 'ardiansyah', 'arga', 'ari', 'arian', 'arief', 'arif', 'arifin', 'aril',
  'ario', 'aris', 'arman', 'arsya', 'arya', 'asep', 'asri', 'azhar', 'azis', 'aziz',
  'azka', 'bagas', 'bagus', 'bahri', 'bambang', 'baskoro', 'bayu', 'beni', 'benny',
  'bima', 'bintang', 'bobby', 'bobi', 'budi', 'budiman', 'cahya', 'cahyo', 'candra',
  'chandra', 'dadang', 'daffa', 'damar', 'danang', 'dani', 'daniel', 'danny', 'danu',
  'darma', 'darmawan', 'darwis', 'david', 'deddy', 'dede', 'deden', 'dedi', 'dedy',
  'deni', 'denis', 'denny', 'deny', 'deri', 'derry', 'dewa', 'dharma', 'dicky', 'didik',
  'didit', 'dika', 'diki', 'dikki', 'dimas', 'dino', 'dion', 'dirga', 'doddy', 'dodi',
  'doni', 'donny', 'dony', 'eddy', 'edi', 'edo', 'edward', 'edwin', 'edy', 'eko',
  'endra', 'endro', 'eric', 'erik', 'erwin', 'fachri', 'fachrul', 'fadil', 'fadli',
  'fahmi', 'fahri', 'fahrul', 'faisal', 'faiz', 'faizal', 'fajar', 'fakhri', 'farhan',
  'farid', 'faris', 'fariz', 'fathan', 'fathur', 'fauzan', 'fauzi', 'febri', 'febrian',
  'ferdi', 'ferdinand', 'ferdy', 'feri', 'ferry', 'fery', 'fidel', 'fikri', 'fiqri',
  'firdaus', 'firman', 'firmansyah', 'fuad', 'galang', 'galih', 'ganjar', 'gary',
  'george', 'ghani', 'gilang', 'gibran', 'guntur', 'gunawan', 'habib', 'habibi', 'hadi',
  'hafidz', 'hafiz', 'haikal', 'hakim', 'hamdan', 'hamid', 'hamzah', 'hanafi', 'handoko',
  'hanif', 'hari', 'haris', 'harris', 'harry', 'hartono', 'hary', 'haryanto', 'haryono',
  'hasan', 'hasyim', 'helmi', 'hendra', 'hendri', 'hendrik', 'hendro', 'hendry', 'hengki',
  'heri', 'herman', 'hermawan', 'herry', 'heru', 'hery', 'hidayat', 'hilman', 'hilmi',
  'husain', 'husein', 'husni', 'ibnu', 'ibrahim', 'ichsan', 'idris', 'ihsan', 'ikbal',
  'ikhsan', 'ilham', 'ilyas', 'imam', 'imran', 'imron', 'indra', 'indrawan', 'iqbal',
  'irfan', 'irham', 'irpan', 'irwan', 'irwansyah', 'isa', 'ishak', 'iskandar', 'ismail',
  'iswan', 'ivan', 'iwan', 'jaenal', 'jafar', 'jaka', 'jamal', 'jamaludin', 'james',
  'januar', 'jason', 'jaya', 'jefri', 'jeffry', 'jeremy', 'jerry', 'johan', 'johannes',
  'john', 'joko', 'jonathan', 'joni', 'jonny', 'jordi', 'joseph', 'joshua', 'juan',
  'julianto', 'junaedi', 'junaidi', 'kadir', 'kamal', 'karim', 'kasim', 'kelvin',
  'kemal', 'kenji', 'kenzo', 'kevin', 'khairil', 'khairul', 'khalid', 'khoirul',
  'krisna', 'kurnia', 'kurniawan', 'kusuma', 'leo', 'leonard', 'lukman', 'luqman',
  'lutfi', 'luthfi', 'mahdi', 'mahfud', 'malik', 'mansur', 'marcel', 'mario', 'martin',
  'marwan', 'maulana', 'michael', 'miftah', 'mirza', 'misbah', 'moch', 'mochamad',
  'moh', 'mohamad', 'mohammad', 'muammar', 'mubarak', 'muh', 'muhamad', 'muhammad',
  'mukhlis', 'mukti', 'mulyadi', 'mulyono', 'munir', 'musa', 'mustafa', 'mustofa',
  'nabil', 'najib', 'nanang', 'nasir', 'nasrul', 'nathan', 'naufal', 'nazar', 'nico',
  'niko', 'nizar', 'nofal', 'noval', 'novian', 'nugraha', 'nugroho', 'nurdin', 'oka',
  'oki', 'okky', 'oktavian', 'omar', 'oscar', 'panji', 'pasha', 'patrick', 'paul',
  'perdana', 'peter', 'prabowo', 'pradana', 'pramono', 'prasetyo', 'pratama', 'prayoga',
  'prayogo', 'pribadi', 'priyo', 'purnama', 'purnomo', 'purwanto', 'putra', 'qomar',
  'radit', 'raditya', 'rafa', 'rafael', 'rafi', 'rafli', 'rahmad', 'rahman', 'rahmat',
  'raihan', 'raka', 'rama', 'ramadan', 'ramadhan', 'ramdan', 'ramdani', 'randi', 'randy',
  'rangga', 'rasya', 'rayhan', 'raymond', 'rehan', 'rendi', 'rendra', 'rendy', 'reno',
  'reyhan', 'reynold', 'reza', 'rhezha', 'richard', 'ricky', 'rico', 'ridho', 'rido',
  'ridwan', 'rifai', 'rifki', 'rifky', 'rifqi', 'riki', 'riko', 'rinaldi', 'rio',
  'risman', 'riswan', 'rival', 'rivaldi', 'riyan', 'rizal', 'rizki', 'rizky', 'rizqi',
  'robby', 'robert', 'robi', 'roby', 'rodi', 'rofik', 'rofiq', 'rohman', 'rohmat',
  'romi', 'rommy', 'ronald', 'roni', 'ronny', 'rony', 'roy', 'roys', 'rudi', 'rudy',
  'rusdi', 'ruslan', 'rusli', 'ryan', 'saeful', 'saepul', 'saiful', 'salahudin',
  'saleh', 'salim', 'salman', 'samuel', 'samsul', 'sandi', 'sandro', 'sandy', 'santoso',
  'saputra', 'saputro', 'satria', 'satrio', 'setiawan', 'setyo', 'sholeh', 'sidik',
  'sigit', 'simon', 'slamet', 'sofyan', 'soleh', 'soni', 'sonny', 'steven', 'subagyo',
  'subhan', 'sucipto', 'sudirman', 'sugeng', 'sugiarto', 'sugiono', 'sugito', 'suhardi',
  'suharto', 'suhendar', 'suhendra', 'sukardi', 'sukarno', 'sukma', 'sulaiman',
  'sulistyo', 'sumardi', 'sumarno', 'sunardi', 'sunarto', 'supardi', 'supriadi',
  'supriyadi', 'supriyanto', 'surya', 'suryadi', 'suryanto', 'suryo', 'susanto',
  'susilo', 'sutisna', 'sutrisno', 'suwandi', 'suwanto', 'suyanto', 'syafii', 'syafiq',
  'syahputra', 'syahril', 'syahrul', 'syaiful', 'syamsudin', 'syamsul', 'syarif',
  'syarifudin', 'syukron', 'tarno', 'tatang', 'taufan', 'taufik', 'taufiq', 'teddy',
  'tedi', 'tegar', 'teguh', 'thomas', 'timothy', 'tito', 'toha', 'tomi', 'tommy',
  'toni', 'tonny', 'tony', 'topik', 'triyono', 'umar', 'usman', 'victor', 'vino',
  'wahid', 'wahyu', 'wahyudi', 'wahyudin', 'waluyo', 'wawan', 'wibisono', 'wibowo',
  'widodo', 'wijaya', 'wildan', 'william', 'willy', 'winarno', 'winarto', 'wirawan',
  'wisnu', 'yadi', 'yahya', 'yanuar', 'yanto', 'yayan', 'yayang', 'yoga', 'yogi',
  'yohan', 'yohanes', 'yuda', 'yudha', 'yudhi', 'yudi', 'yusuf', 'zain', 'zainal',
  'zaini', 'zainudin', 'zaki', 'zakaria', 'zaky', 'zamzam', 'zidane', 'zulfikar',
  'zulham', 'zulkifli',
]);

export function isMaleOrFatherName(displayName?: string): boolean {
  const clean = (displayName || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
  if (!clean) return false;

  const words = clean.split(/\s+/).filter(Boolean);

  // Explicit father / male honorifics take priority
  if (words.some((w) => MALE_HONORIFICS.has(w))) return true;

  // Explicit mother / female honorifics keep hijabi mother avatar
  if (words.some((w) => FEMALE_HONORIFICS.has(w))) return false;

  // Check common Indonesian / Muslim / international male names
  if (words.some((w) => COMMON_MALE_NAMES.has(w))) return true;

  return false;
}

export function getDefaultAvatarForName(displayName?: string): string {
  return isMaleOrFatherName(displayName) ? ASSETS.defaultAvatarDad : ASSETS.defaultAvatarMom;
}

export function getProfileAvatar(displayName?: string, photoUrl?: string): string {
  const cleanPhoto = (photoUrl || '').trim();
  if (cleanPhoto === 'preset:dad') return ASSETS.defaultAvatarDad;
  if (cleanPhoto === 'preset:mom') return ASSETS.defaultAvatarMom;
  if (cleanPhoto) return cleanPhoto;
  return getDefaultAvatarForName(displayName);
}

export const APP_CATEGORIES: AppCategory[] = [
  'Tumbuh Kembang',
  'Cuan IRT',
  'Edukasi Anak',
  'Keuangan Keluarga',
  'Konten & Affiliate',
  'Parenting',
];

export const ACCESS_TYPE_PRESETS: { value: string; label: string; defaultNote: string }[] = [
  { value: 'gratis', label: 'Gratis (Free)', defaultNote: 'Akses Sepuasnya' },
  { value: 'berbayar', label: 'Berbayar / Eksklusif', defaultNote: 'Eksklusif Member' },
  { value: 'Bonus Member', label: 'Bonus Member', defaultNote: 'Khusus Pemilik Kode' },
  { value: 'Freemium', label: 'Freemium', defaultNote: 'Gratis + Fitur Pro' },
  { value: 'Trial Gratis', label: 'Trial Gratis', defaultNote: 'Coba Gratis 7 Hari' },
  { value: 'VIP Reseller', label: 'VIP Reseller', defaultNote: 'Khusus Mitra Aktif' },
];

export function formatAccessTypeLabel(accessType: string): string {
  const clean = (accessType || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'gratis') return 'Gratis (Free)';
  if (lower === 'berbayar') return 'Eksklusif (Berbayar)';
  return clean || 'Gratis (Free)';
}

export const PASTEL_THEMES: Record<
  PastelTheme,
  {
    label: string;
    group: 'bright' | 'pastel';
    cardBg: string;
    cardBorder: string;
    iconBg: string;
    iconText: string;
    divider: string;
    accentText: string;
    swatchBg: string;
  }
> = {
  sky: {
    label: 'Biru Langit Cerah',
    group: 'bright',
    cardBg: 'bg-[#D8EEFF]',
    cardBorder: 'border-[#A9D5FC]',
    iconBg: 'bg-[#2B8CE6]',
    iconText: 'text-white',
    divider: 'border-[#A9D5FC]',
    accentText: 'text-[#134F8A]',
    swatchBg: 'bg-[#8AC7FF]',
  },
  ocean: {
    label: 'Biru Samudra',
    group: 'bright',
    cardBg: 'bg-[#CCF0FA]',
    cardBorder: 'border-[#96DEF4]',
    iconBg: 'bg-[#0E95C2]',
    iconText: 'text-white',
    divider: 'border-[#96DEF4]',
    accentText: 'text-[#0C526B]',
    swatchBg: 'bg-[#67D3F0]',
  },
  aqua: {
    label: 'Aqua Segar',
    group: 'bright',
    cardBg: 'bg-[#CCF7F1]',
    cardBorder: 'border-[#92EAE0]',
    iconBg: 'bg-[#12A89D]',
    iconText: 'text-white',
    divider: 'border-[#92EAE0]',
    accentText: 'text-[#0D5B55]',
    swatchBg: 'bg-[#5CE0D2]',
  },
  mint: {
    label: 'Hijau Mint Cerah',
    group: 'bright',
    cardBg: 'bg-[#D1F7E3]',
    cardBorder: 'border-[#9AEAC0]',
    iconBg: 'bg-[#1CA86B]',
    iconText: 'text-white',
    divider: 'border-[#9AEAC0]',
    accentText: 'text-[#105C3B]',
    swatchBg: 'bg-[#66DFA6]',
  },
  emerald: {
    label: 'Zamrud Fresh',
    group: 'bright',
    cardBg: 'bg-[#D7F7D4]',
    cardBorder: 'border-[#A7EBA3]',
    iconBg: 'bg-[#38A846]',
    iconText: 'text-white',
    divider: 'border-[#A7EBA3]',
    accentText: 'text-[#1B5C24]',
    swatchBg: 'bg-[#7CE078]',
  },
  pistachio: {
    label: 'Pistachio Cerah',
    group: 'bright',
    cardBg: 'bg-[#E0F7D8]',
    cardBorder: 'border-[#B6EBA4]',
    iconBg: 'bg-[#53AA47]',
    iconText: 'text-white',
    divider: 'border-[#B6EBA4]',
    accentText: 'text-[#265E1E]',
    swatchBg: 'bg-[#94E07C]',
  },
  lime: {
    label: 'Hijau Apel Ceria',
    group: 'bright',
    cardBg: 'bg-[#E9F9C5]',
    cardBorder: 'border-[#CEEE8A]',
    iconBg: 'bg-[#70AD1B]',
    iconText: 'text-white',
    divider: 'border-[#CEEE8A]',
    accentText: 'text-[#3B600D]',
    swatchBg: 'bg-[#B9E85A]',
  },
  lemon: {
    label: 'Lemon Segar',
    group: 'bright',
    cardBg: 'bg-[#FCF9BF]',
    cardBorder: 'border-[#F4EB7A]',
    iconBg: 'bg-[#CCA714]',
    iconText: 'text-white',
    divider: 'border-[#F4EB7A]',
    accentText: 'text-[#6B5406]',
    swatchBg: 'bg-[#F5E756]',
  },
  butter: {
    label: 'Kuning Matahari',
    group: 'bright',
    cardBg: 'bg-[#FEF3C2]',
    cardBorder: 'border-[#FCE07E]',
    iconBg: 'bg-[#E5A215]',
    iconText: 'text-white',
    divider: 'border-[#FCE07E]',
    accentText: 'text-[#7A5207]',
    swatchBg: 'bg-[#FFD65C]',
  },
  mango: {
    label: 'Kuning Mangga',
    group: 'bright',
    cardBg: 'bg-[#FFE9BF]',
    cardBorder: 'border-[#FFD07A]',
    iconBg: 'bg-[#F08C1A]',
    iconText: 'text-white',
    divider: 'border-[#FFD07A]',
    accentText: 'text-[#804407]',
    swatchBg: 'bg-[#FFB852]',
  },
  tangerine: {
    label: 'Jeruk Ceria',
    group: 'bright',
    cardBg: 'bg-[#FFE0C2]',
    cardBorder: 'border-[#FFC18A]',
    iconBg: 'bg-[#F06D22]',
    iconText: 'text-white',
    divider: 'border-[#FFC18A]',
    accentText: 'text-[#85330A]',
    swatchBg: 'bg-[#FFA05C]',
  },
  peach: {
    label: 'Peach Hangat',
    group: 'bright',
    cardBg: 'bg-[#FFDFD1]',
    cardBorder: 'border-[#FFBEA3]',
    iconBg: 'bg-[#EB6B4B]',
    iconText: 'text-white',
    divider: 'border-[#FFBEA3]',
    accentText: 'text-[#852E18]',
    swatchBg: 'bg-[#FF9C7D]',
  },
  coral: {
    label: 'Coral Cerah',
    group: 'bright',
    cardBg: 'bg-[#FFD9D9]',
    cardBorder: 'border-[#FFB0B5]',
    iconBg: 'bg-[#E84D5B]',
    iconText: 'text-white',
    divider: 'border-[#FFB0B5]',
    accentText: 'text-[#851C27]',
    swatchBg: 'bg-[#FF858F]',
  },
  rose: {
    label: 'Merah Muda Mawar',
    group: 'bright',
    cardBg: 'bg-[#FFD9E8]',
    cardBorder: 'border-[#FFAFCE]',
    iconBg: 'bg-[#E24B89]',
    iconText: 'text-white',
    divider: 'border-[#FFAFCE]',
    accentText: 'text-[#821B47]',
    swatchBg: 'bg-[#FF82B4]',
  },
  berry: {
    label: 'Berry Manis',
    group: 'bright',
    cardBg: 'bg-[#FAD8E6]',
    cardBorder: 'border-[#F2A6C7]',
    iconBg: 'bg-[#C83D7C]',
    iconText: 'text-white',
    divider: 'border-[#F2A6C7]',
    accentText: 'text-[#731841]',
    swatchBg: 'bg-[#EE78AB]',
  },
  blush: {
    label: 'Pink Cotton Candy',
    group: 'bright',
    cardBg: 'bg-[#FCE0F3]',
    cardBorder: 'border-[#F7B5E3]',
    iconBg: 'bg-[#D649B0]',
    iconText: 'text-white',
    divider: 'border-[#F7B5E3]',
    accentText: 'text-[#7A1B61]',
    swatchBg: 'bg-[#F48AD4]',
  },
  orchid: {
    label: 'Anggrek Cerah',
    group: 'bright',
    cardBg: 'bg-[#F3DFFF]',
    cardBorder: 'border-[#E1B8FC]',
    iconBg: 'bg-[#A84FE0]',
    iconText: 'text-white',
    divider: 'border-[#E1B8FC]',
    accentText: 'text-[#581C80]',
    swatchBg: 'bg-[#D18CFA]',
  },
  lavender: {
    label: 'Lavender Manis',
    group: 'bright',
    cardBg: 'bg-[#E8E0FF]',
    cardBorder: 'border-[#CBBBF9]',
    iconBg: 'bg-[#7C5CE6]',
    iconText: 'text-white',
    divider: 'border-[#CBBBF9]',
    accentText: 'text-[#3E2485]',
    swatchBg: 'bg-[#B197FC]',
  },
  periwinkle: {
    label: 'Biru Periwinkle',
    group: 'bright',
    cardBg: 'bg-[#DFE5FF]',
    cardBorder: 'border-[#BAC8FF]',
    iconBg: 'bg-[#5570EB]',
    iconText: 'text-white',
    divider: 'border-[#BAC8FF]',
    accentText: 'text-[#23378A]',
    swatchBg: 'bg-[#94ABFF]',
  },
  cobalt: {
    label: 'Biru Indigo Cerah',
    group: 'bright',
    cardBg: 'bg-[#D6E4FF]',
    cardBorder: 'border-[#A6C4FF]',
    iconBg: 'bg-[#3B6CE8]',
    iconText: 'text-white',
    divider: 'border-[#A6C4FF]',
    accentText: 'text-[#193B8A]',
    swatchBg: 'bg-[#7FA8FF]',
  },
  // 10 Ultra-Soft Dreamy Pastel Themes
  pastelBabyBlue: {
    label: 'Pastel Baby Blue',
    group: 'pastel',
    cardBg: 'bg-[#EDF6FE]',
    cardBorder: 'border-[#D4E9FC]',
    iconBg: 'bg-[#74B3E8]',
    iconText: 'text-white',
    divider: 'border-[#D4E9FC]',
    accentText: 'text-[#2D5E87]',
    swatchBg: 'bg-[#CBE6FD]',
  },
  pastelMintCream: {
    label: 'Pastel Mint Cream',
    group: 'pastel',
    cardBg: 'bg-[#EBFAF3]',
    cardBorder: 'border-[#CEEFE0]',
    iconBg: 'bg-[#64BE98]',
    iconText: 'text-white',
    divider: 'border-[#CEEFE0]',
    accentText: 'text-[#24664B]',
    swatchBg: 'bg-[#C4F0DC]',
  },
  pastelSage: {
    label: 'Pastel Hijau Sage',
    group: 'pastel',
    cardBg: 'bg-[#EFF6EE]',
    cardBorder: 'border-[#D7E7D5]',
    iconBg: 'bg-[#7EB07D]',
    iconText: 'text-white',
    divider: 'border-[#D7E7D5]',
    accentText: 'text-[#355E35]',
    swatchBg: 'bg-[#CEE3CC]',
  },
  pastelVanilla: {
    label: 'Pastel Vanilla Cream',
    group: 'pastel',
    cardBg: 'bg-[#FFF9E6]',
    cardBorder: 'border-[#F7E9BC]',
    iconBg: 'bg-[#E2BA5A]',
    iconText: 'text-white',
    divider: 'border-[#F7E9BC]',
    accentText: 'text-[#785C1C]',
    swatchBg: 'bg-[#FCECB8]',
  },
  pastelApricot: {
    label: 'Pastel Apricot Susu',
    group: 'pastel',
    cardBg: 'bg-[#FFF2EA]',
    cardBorder: 'border-[#FBDCC9]',
    iconBg: 'bg-[#EA9A73]',
    iconText: 'text-white',
    divider: 'border-[#FBDCC9]',
    accentText: 'text-[#82492E]',
    swatchBg: 'bg-[#FDD4BC]',
  },
  pastelSakura: {
    label: 'Pastel Sakura Lembut',
    group: 'pastel',
    cardBg: 'bg-[#FFF0F6]',
    cardBorder: 'border-[#FAD5E5]',
    iconBg: 'bg-[#E68BB2]',
    iconText: 'text-white',
    divider: 'border-[#FAD5E5]',
    accentText: 'text-[#803356]',
    swatchBg: 'bg-[#FCC9DF]',
  },
  pastelPowderRose: {
    label: 'Pastel Powder Rose',
    group: 'pastel',
    cardBg: 'bg-[#FDF1F2]',
    cardBorder: 'border-[#F5D6D9]',
    iconBg: 'bg-[#DE868E]',
    iconText: 'text-white',
    divider: 'border-[#F5D6D9]',
    accentText: 'text-[#7D363D]',
    swatchBg: 'bg-[#F5C6CB]',
  },
  pastelLilac: {
    label: 'Pastel Lilac Susu',
    group: 'pastel',
    cardBg: 'bg-[#F5F1FF]',
    cardBorder: 'border-[#E2D6FD]',
    iconBg: 'bg-[#A18BE6]',
    iconText: 'text-white',
    divider: 'border-[#E2D6FD]',
    accentText: 'text-[#4D3B85]',
    swatchBg: 'bg-[#D9CAFC]',
  },
  pastelCloud: {
    label: 'Pastel Awan Biru',
    group: 'pastel',
    cardBg: 'bg-[#F1F5FC]',
    cardBorder: 'border-[#D9E3F5]',
    iconBg: 'bg-[#7A96D4]',
    iconText: 'text-white',
    divider: 'border-[#D9E3F5]',
    accentText: 'text-[#314A7A]',
    swatchBg: 'bg-[#CCD9F2]',
  },
  pastelSand: {
    label: 'Pastel Oat & Latte',
    group: 'pastel',
    cardBg: 'bg-[#FAF5EE]',
    cardBorder: 'border-[#EBDCCB]',
    iconBg: 'bg-[#C49B74]',
    iconText: 'text-white',
    divider: 'border-[#EBDCCB]',
    accentText: 'text-[#6E4F33]',
    swatchBg: 'bg-[#E8D2BC]',
  },
};

export const ICON_OPTIONS: { key: IconKey; label: string }[] = [
  { key: 'Baby', label: 'Tumbuh Kembang' },
  { key: 'TrendingUp', label: 'Cuan & Bisnis' },
  { key: 'BookOpen', label: 'E-Learning / Modul' },
  { key: 'Wallet', label: 'Keuangan Keluarga' },
  { key: 'Sparkles', label: 'Kreatif & Konten' },
  { key: 'HeartHandshake', label: 'Parenting' },
  { key: 'GraduationCap', label: 'Edukasi Anak' },
  { key: 'Video', label: 'Live & Video' },
  { key: 'ShoppingBag', label: 'Produk Digital' },
  { key: 'CalendarHeart', label: 'Jadwal & MPASI' },
  { key: 'Palette', label: 'Desain & Canva' },
  { key: 'Rocket', label: 'Affiliate Cepat' },
  { key: 'Heart', label: 'Kasih & Keluarga' },
  { key: 'Star', label: 'Unggulan / VIP' },
  { key: 'Gift', label: 'Bonus & Hadiah' },
  { key: 'Camera', label: 'Foto & Konten' },
  { key: 'Music', label: 'Audio & Lagu Anak' },
  { key: 'Calculator', label: 'Kalkulator Cuan' },
  { key: 'BookMarked', label: 'E-Book & Panduan' },
  { key: 'Store', label: 'Toko Online' },
  { key: 'Info', label: 'Info & Panduan' },
  { key: 'Users', label: 'Komunitas' },
  { key: 'Headphones', label: 'Konsultasi' },
  { key: 'Handshake', label: 'Program Affiliate' },
  { key: 'FileText', label: 'Syarat & Dokumen' },
  { key: 'ImageIcon', label: 'Cover & Gambar' },
];

export const QUICK_EMOJI_ICONS: string[] = [
  '🍼',
  '🧸',
  '💰',
  '📚',
  '🎨',
  '🚀',
  '🛍️',
  '🌟',
  '💡',
  '🎀',
  '🥗',
  '📱',
];

export const DEFAULT_PORTAL_SETTINGS: PortalSettings = {
  brandName: 'MOMDADPINTAR GROWS DIGITAL',
  tagline: 'Portal Digital Tumbuh Kembang Anak & Solusi Cuan Produk Digital untuk IRT',
  creatorCredit: 'Created by MomDadPintar Studio',
  welcomeGreeting: 'Halo! Say Hello di MomDadPintar',
  adminName: 'Admin MomDadPintar',
  adminBio: 'Mendampingi orang tua memantau tumbuh kembang anak secara digital sekaligus memberdayakan Ibu Rumah Tangga meraih penghasilan mandiri dari produk digital.',
  whatsappUrl: 'https://wa.me/6281234567890',
  communityUrl: 'https://t.me/momdadpintar_community',
  elearningUrl: 'https://momdadpintar.id/elearning',
  coverAssetsUrl: 'https://momdadpintar.id/assets',
  affiliateUrl: 'https://momdadpintar.id/affiliate',
  liveGuideUrl: 'https://momdadpintar.id/live-guide',
  storeTemplateUrl: 'https://lynk.id',
  seeded: false,
};

export interface StarterAppSeed {
  id: string;
  title: string;
  developer: string;
  category: AppCategory;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  url: string;
  iconName: IconKey;
  pastelTheme: PastelTheme;
  accessType: 'gratis' | 'berbayar';
  accessNote: string;
  version: string;
}

export const STARTER_APPS_SEED: StarterAppSeed[] = [
  {
    id: 'tracker_tumbuh_kembang',
    title: 'KembangAnak Tracker',
    developer: 'MomDadPintar Studio',
    category: 'Tumbuh Kembang',
    shortDescription: 'Pantau berat badan, tinggi badan, lingkar kepala, dan milestone motorik si kecil sesuai kurva WHO.',
    fullDescription:
      'KembangAnak Tracker membantu Ayah & Bunda mencatat perkembangan fisik dan motorik anak usia 0–5 tahun secara rutin. Dilengkapi panduan stimulasi harian, pengingat jadwal imunisasi, serta ringkasan grafik pertumbuhan yang mudah dibagikan ke dokter anak.',
    features: [
      'Pencatatan tinggi, berat badan, dan lingkar kepala berkala',
      'Checklist milestone bicara, motorik kasar, dan motorik halus',
      'Pengingat jadwal imunisasi & vitamin anak',
      'Rekomendasi aktivitas stimulasi sesuai rentang usia',
    ],
    url: 'https://www.who.int/tools/child-growth-standards',
    iconName: 'Baby',
    pastelTheme: 'sky',
    accessType: 'gratis',
    accessNote: 'Akses Sepuasnya',
    version: 'v2.1.0',
  },
  {
    id: 'irt_cuan_studio',
    title: 'IRT Cuan Digital Studio',
    developer: 'MomDadPintar Studio',
    category: 'Cuan IRT',
    shortDescription: 'Kumpulan template produk digital siap jual, kalkulator margin, dan roadmap jualan dari rumah.',
    fullDescription:
      'Dirancang khusus untuk Ibu Rumah Tangga yang ingin mulai membangun penghasilan mandiri dari rumah. Berisi alur pembuatan produk digital (e-book, worksheet anak, planner keluarga), template desain siap pakai, dan strategi penjualan organik.',
    features: [
      'Katalog ide produk digital laris untuk niche keluarga & anak',
      'Kalkulator harga jual & target penghasilan bulanan IRT',
      'Checklist peluncuran produk digital dalam 7 hari',
      'Panduan optimasi bio link & katalog Lynk.id',
    ],
    url: 'https://lynk.id',
    iconName: 'TrendingUp',
    pastelTheme: 'mint',
    accessType: 'gratis',
    accessNote: 'Akses Sepuasnya',
    version: 'v1.8.0',
  },
  {
    id: 'mpasi_planner_pintar',
    title: 'MPASI & Gizi Harian',
    developer: 'MomDadPintar Studio',
    category: 'Parenting',
    shortDescription: 'Susun jadwal menu MPASI bergizi seimbang, catatan alergi, dan daftar belanja mingguan praktis.',
    fullDescription:
      'Bantu orang tua merencanakan menu MPASI 6–24 bulan dan bekal balita tanpa bingung setiap pagi. Lengkap dengan ide menu tinggi zat besi, pengatur tekstur sesuai usia, dan catatan reaksi makanan anak.',
    features: [
      'Planner menu mingguan MPASI & balita lengkap',
      'Panduan tekstur dan porsi makan sesuai usia',
      'Catatan riwayat alergi dan makanan favorit anak',
      'Daftar belanja bahan dapur otomatis lebih hemat',
    ],
    url: 'https://ayosehat.kemkes.go.id',
    iconName: 'CalendarHeart',
    pastelTheme: 'peach',
    accessType: 'gratis',
    accessNote: 'Akses Sepuasnya',
    version: 'v1.4.2',
  },
  {
    id: 'affiliate_mom_kit',
    title: 'Affiliate Mom Kit',
    developer: 'MomDadPintar Studio',
    category: 'Konten & Affiliate',
    shortDescription: 'Skrip konten pendek, ide hook video parenting, dan kalender posting affiliate untuk pemula.',
    fullDescription:
      'Alat bantu praktis bagi IRT dan kreator parenting untuk konsisten membuat konten affiliate produk bayi, mainan edukasi, dan produk digital. Tinggal pilih tema konten, ikuti kerangka skrip, dan jadwalkan unggahan.',
    features: [
      '50+ ide hook dan skrip video review produk keluarga',
      'Kalender konten 30 hari khusus kreator IRT sibuk',
      'Panduan alur live streaming yang ramah pemula',
      'Pelacak tautan komisi dan produk terlaris',
    ],
    url: 'https://www.canva.com',
    iconName: 'Rocket',
    pastelTheme: 'blush',
    accessType: 'gratis',
    accessNote: 'Akses Sepuasnya',
    version: 'v2.0.1',
  },
  {
    id: 'worksheet_anak_pintar',
    title: 'Worksheet Edukasi Anak',
    developer: 'MomDadPintar Studio',
    category: 'Edukasi Anak',
    shortDescription: 'Lembar aktivitas belajar membaca, berhitung, dan mewarnai siap cetak untuk anak usia PAUD–TK.',
    fullDescription:
      'Koleksi aktivitas bermain sambil belajar bebas layar (screen-free) untuk melatih fokus, logika, dan kreativitas anak di rumah. Cocok digunakan orang tua sehari-hari maupun sebagai referensi produk digital printable.',
    features: [
      'Aktivitas tracing huruf, angka, dan bentuk dasar',
      'Permainan logika & pencocokan warna untuk balita',
      'Siap cetak ukuran A4 dan ramah tinta rumahan',
      'Panduan pendampingan belajar menyenangkan tanpa stres',
    ],
    url: 'https://www.canva.com/worksheets/templates/',
    iconName: 'GraduationCap',
    pastelTheme: 'lavender',
    accessType: 'berbayar',
    accessNote: 'Eksklusif Member',
    version: 'v1.5.0',
  },
  {
    id: 'dompet_keluarga_cerdas',
    title: 'Dompet Keluarga Cerdas',
    developer: 'MomDadPintar Studio',
    category: 'Keuangan Keluarga',
    shortDescription: 'Atur pos belanja rumah tangga, dana pendidikan anak, dan pencatatan omzet produk digital IRT.',
    fullDescription:
      'Pisahkan uang belanja harian rumah tangga dan hasil cuan produk digital dengan rapi. Membantu keluarga merencanakan dana darurat, tabungan pendidikan anak, serta evaluasi arus kas bulanan secara transparan.',
    features: [
      'Template pembagian pos keuangan rumah tangga',
      'Catatan pemasukan khusus bisnis digital IRT',
      'Simulasi target tabungan dana pendidikan anak',
      'Ringkasan evaluasi bulanan yang mudah dipahami',
    ],
    url: 'https://docs.google.com/spreadsheets',
    iconName: 'Wallet',
    pastelTheme: 'butter',
    accessType: 'gratis',
    accessNote: 'Akses Sepuasnya',
    version: 'v1.2.0',
  },
];

export const DEFAULT_ADMIN_ACCESS_CODE = 'AZZA123';

export const DEFAULT_VERIFICATION_CODE = {
  code: 'MEMBER123',
  label: 'Kode Akses Member Default',
  active: true,
  maxUses: 0,
};

export interface StarterNavMenuSeed {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  pastelTheme: PastelTheme;
  actionType: NavMenuActionType;
  url: string;
  modalTitle: string;
  modalBody: string;
  actionLabel: string;
  order: number;
}

export const STARTER_NAV_MENUS: StarterNavMenuSeed[] = [
  {
    id: 'nav_tentang',
    title: 'Tentang / Panduan',
    subtitle: 'Identitas & petunjuk penggunaan',
    iconName: 'Info',
    pastelTheme: 'butter',
    actionType: 'modal',
    url: '',
    modalTitle: 'Tentang & Panduan MomDadPintar Grows Digital',
    modalBody:
      'Cara menggunakan portal: Klik "Buka Katalog Aplikasi" untuk melihat seluruh aplikasi tumbuh kembang anak dan alat bantu cuan digital untuk IRT. Klik kartu aplikasi untuk membaca detail, lalu tekan "Buka Aplikasi".\n\nSetiap pembukaan aplikasi tercatat otomatis di Riwayat Saya sehingga Ayah & Bunda mudah menemukan kembali aplikasi favorit.',
    actionLabel: 'Lihat Katalog Aplikasi',
    order: 1,
  },
  {
    id: 'nav_elearning',
    title: 'Materi E-Learning',
    subtitle: 'Modul & panduan belajar lengkap',
    iconName: 'BookOpen',
    pastelTheme: 'pastelBabyBlue',
    actionType: 'modal',
    url: 'https://momdadpintar.id/elearning',
    modalTitle: 'Materi E-Learning Parenting & Produk Digital',
    modalBody:
      'Pelajari modul langkah demi langkah seputar stimulasi tumbuh kembang anak usia dini serta kelas praktis membuat dan menjual produk digital dari rumah.\n\nSemua materi dirancang ringkas agar mudah dipelajari di sela aktivitas mengasuh buah hati.',
    actionLabel: 'Buka Portal E-Learning',
    order: 2,
  },
  {
    id: 'nav_cover',
    title: 'Cover Produk',
    subtitle: 'Akses file & aset digital pilihan',
    iconName: 'ImageIcon',
    pastelTheme: 'pastelSakura',
    actionType: 'modal',
    url: 'https://momdadpintar.id/assets',
    modalTitle: 'Akses Cover Produk & Aset Digital',
    modalBody:
      'Koleksi template cover e-book, mockup produk digital, dan aset visual pastel siap edit untuk membantu IRT tampil profesional saat memasarkan produk digital.',
    actionLabel: 'Buka Folder Aset Cover',
    order: 3,
  },
  {
    id: 'nav_komunitas',
    title: 'Grup Komunitas',
    subtitle: 'Forum diskusi & jejaring mitra',
    iconName: 'Users',
    pastelTheme: 'pastelMintCream',
    actionType: 'modal',
    url: 'https://t.me/momdadpintar_community',
    modalTitle: 'Grup Komunitas MomDadPintar',
    modalBody:
      'Bergabung bersama ribuan orang tua dan ibu rumah tangga produktif. Saling berbagi perkembangan anak, tips MPASI, hingga sharing strategi cuan produk digital setiap pekan.',
    actionLabel: 'Gabung Grup Komunitas',
    order: 4,
  },
  {
    id: 'nav_konsultasi',
    title: 'Konsultasi',
    subtitle: 'Layanan tanya jawab langsung',
    iconName: 'Headphones',
    pastelTheme: 'pastelApricot',
    actionType: 'modal',
    url: 'https://wa.me/6281234567890',
    modalTitle: 'Layanan Konsultasi & Bantuan Admin',
    modalBody:
      'Butuh bantuan memilih aplikasi yang cocok untuk usia anak Anda, mengalami kendala akses kode verifikasi, atau ingin bertanya seputar produk digital IRT? Tim Admin siap membantu.',
    actionLabel: 'Hubungi Admin via WhatsApp',
    order: 5,
  },
  {
    id: 'nav_testimoni',
    title: 'Testimoni',
    subtitle: 'Ulasan dan kisah sukses',
    iconName: 'Star',
    pastelTheme: 'pastelVanilla',
    actionType: 'modal',
    url: '',
    modalTitle: 'Kisah Nyata Orang Tua & IRT MomDadPintar',
    modalBody:
      '"Sejak pakai KembangAnak Tracker dan MPASI Planner, catatan tumbuh kembang anak kedua jauh lebih rapi dan gampang dibawa kontrol ke dokter anak." — Bunda Nadya, Bandung.\n\n"Lewat panduan IRT Cuan Digital Studio dan Affiliate Mom Kit, bulan pertama sudah tembus 42 penjualan worksheet anak." — Bunda Sari, Surabaya.',
    actionLabel: 'Lihat Katalog Aplikasi',
    order: 6,
  },
  {
    id: 'nav_live',
    title: 'Panduan Live Streaming',
    subtitle: 'Materi Live dan Alur Bisnis',
    iconName: 'Video',
    pastelTheme: 'pastelLilac',
    actionType: 'modal',
    url: 'https://momdadpintar.id/live-guide',
    modalTitle: 'Panduan Live Streaming Ramah IRT',
    modalBody:
      'Susunan skrip live 30 menit, tata letak pencahayaan sederhana di rumah, serta teknik soft-selling produk digital dan affiliate keluarga tanpa mengganggu jadwal anak.',
    actionLabel: 'Pelajari Panduan Live',
    order: 7,
  },
  {
    id: 'nav_affiliate',
    title: 'Program Affiliate',
    subtitle: 'Dapatkan komisi & panduan',
    iconName: 'Handshake',
    pastelTheme: 'pastelSage',
    actionType: 'modal',
    url: 'https://momdadpintar.id/affiliate',
    modalTitle: 'Program Affiliate MomDadPintar',
    modalBody:
      'Bagikan manfaat portal MomDadPintar Grows Digital dan koleksi produk edukasi anak kepada sesama orang tua untuk mendapatkan komisi berkelanjutan dari setiap pendaftaran member baru.',
    actionLabel: 'Daftar Program Affiliate',
    order: 8,
  },
  {
    id: 'nav_toko',
    title: 'Tampilan Toko Lynk.id',
    subtitle: 'Klaim aset pendukung & bonus',
    iconName: 'Store',
    pastelTheme: 'pastelPowderRose',
    actionType: 'modal',
    url: 'https://lynk.id',
    modalTitle: 'Tampilan Toko Lynk.id & Copywriting Deskripsi',
    modalBody:
      'Gunakan paket tata letak halaman bio link Lynk.id bernuansa pastel serta contoh deskripsi produk digital yang persuasif dan ramah pembeli.',
    actionLabel: 'Buka Referensi Toko',
    order: 9,
  },
  {
    id: 'nav_syarat',
    title: 'Syarat & Ketentuan',
    subtitle: 'Kebijakan portal',
    iconName: 'FileText',
    pastelTheme: 'pastelCloud',
    actionType: 'modal',
    url: '',
    modalTitle: 'Syarat & Ketentuan Portal MomDadPintar',
    modalBody:
      '1. Kode verifikasi bersifat pribadi dan diberikan oleh Admin kepada member terdaftar. Dilarang menyebarluaskan kode akses ke publik tanpa izin.\n2. Seluruh tautan aplikasi di dalam katalog dapat diakses sesuai kategori.\n3. Data aktivitas pembukaan aplikasi dicatat untuk peningkatan layanan dan statistik real-time portal.',
    actionLabel: 'Mengerti & Lihat Katalog',
    order: 10,
  },
];
