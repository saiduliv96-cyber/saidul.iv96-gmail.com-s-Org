export type DressType = 
  | 'jubba'            // জুব্বা
  | 'arabian'          // এরাবিয়ান
  | 'fara_punjabi'     // ফারা পাঞ্জাবি
  | 'madani'           // মাদানী
  | 'pant_pajama'      // প্যান্ট কাটিং পায়জামা
  | 'selwar'           // সেলোয়ার
  | 'pant'             // প্যান্ট
  | 'shirt'            // শার্ট
  | 'koti'             // কটি
  | 'court'            // কোর্ট
  | 'kabli_set'        // কাবলি সেট
  | 'fotua'            // ফতুয়া
  // Backward compatibility types:
  | 'punjabi'
  | 'jubba_arabian'
  | 'pajama'
  | 'delwar'
  | 'kabli'
  | 'safari';

export const PRIMARY_DRESS_TYPES: { type: DressType; label: string }[] = [
  { type: 'jubba', label: 'জুব্বা' },
  { type: 'arabian', label: 'এরাবিয়ান' },
  { type: 'fara_punjabi', label: 'ফারা পাঞ্জাবি' },
  { type: 'madani', label: 'মাদানী' },
  { type: 'pant_pajama', label: 'প্যান্ট কাটিং পায়জামা' },
  { type: 'selwar', label: 'সেলোয়ার' },
  { type: 'pant', label: 'প্যান্ট' },
  { type: 'shirt', label: 'শার্ট' },
  { type: 'koti', label: 'কটি' },
  { type: 'court', label: 'কোর্ট' },
  { type: 'kabli_set', label: 'কাবলি সেট' },
  { type: 'fotua', label: 'ফতুয়া' },
];

export const DRESS_TYPE_LABELS: Record<string, string> = {
  jubba: 'জুব্বা',
  arabian: 'এরাবিয়ান',
  fara_punjabi: 'ফারা পাঞ্জাবি',
  madani: 'মাদানী',
  pant_pajama: 'প্যান্ট কাটিং পায়জামা',
  selwar: 'সেলোয়ার',
  pant: 'প্যান্ট',
  shirt: 'শার্ট',
  koti: 'কটি',
  court: 'কোর্ট',
  kabli_set: 'কাবলি সেট',
  fotua: 'ফতুয়া',
  // Backward compatibility aliases
  punjabi: 'ফারা পাঞ্জাবি',
  jubba_arabian: 'এরাবিয়ান',
  pajama: 'প্যান্ট কাটিং পায়জামা',
  delwar: 'সেলোয়ার',
  kabli: 'কাবলি সেট',
  safari: 'কোর্ট',
};

export interface PunjabiMeasurements {
  length: string;       // লম্বা
  chest: string;        // বুক / ছাতি
  chestLoose?: string;  // বুকের লুজ
  flare?: string;       // ঘের
  shoulder: string;     // পুট / শোল্ডার
  sleeve?: string;      // হাতার লম্বা
  cuff: string;         // মুহুরী / কফ
  collar: string;       // কলার / গলা
  collarLoose?: string; // কলারের লুজ
  waist?: string;       // পেটের মাপ / কোমর
  hip?: string;         // হিপ
  armhole?: string;     // বগল
}

export interface PajamaMeasurements {
  length: string;       // লম্বা
  waist: string;        // কোমর
  hip?: string;         // হিপ
  crotch: string;       // হাই / রানিং
  thigh: string;        // রান / থাই
  bottom: string;       // পায়ের মুহুরী
  beltOrElastic: 'ফিতা' | 'ইলাস্টিক' | 'বেল্ট';
}

export interface ShirtMeasurements {
  length: string;       // লম্বা
  chest: string;        // বুক
  chestLoose?: string;  // বুকের লুজ
  flare?: string;       // ঘের
  shoulder: string;     // পুট
  sleeve?: string;      // হাতা
  cuff: string;         // মুহুরী / কফ
  collar: string;       // কলার
  collarLoose?: string; // কলারের লুজ
  waist?: string;       // কোমর
}

export interface PantMeasurements {
  length: string;       // লম্বা
  waist: string;        // কোমর
  hip: string;          // হিপ
  thigh: string;        // রান
  bottom: string;       // মুহুরী
  crotch: string;       // হাই
  knee?: string;        // হাঁটু
  beltOrElastic?: 'ফিতা' | 'ইলাস্টিক' | 'বেল্ট';
}

export interface GenericMeasurements {
  [key: string]: string;
}

export interface DressStyleDetails {
  collarStyle?: string;     // ১.১ শেরওয়ানি কলার, ১.২ ১-১/৪ ইঞ্চি কলার, ১.৩ ১-১/২ ইঞ্চি কলার, ১.৪ ২ইঞ্চি কলার, ১.৫ ডাবল প্লেট, ১.৬ শার্ট কলার, ১.৭ গোল গলা, ১.৮ চেন কলার
  pocketStyle?: string;     // ২.১ বুকপকেট, ২.২ বগলে পকেট ভিতরে পকেট
  sleeveStyle?: string;     // ৩.১ প্লেন হাতা, ৩.২ চেন হাতা, ৩.৩ কপ্লিন হাতা, ৩.৪ শার্ট হাতা
  zipperStyle?: string;     // ৪.১ পকেটে চেন, ৪.২ চেন ছাড়া, ৪.৩ হাই/সামনে চেন
  buttonStyle?: string;     // ৫.১ ম্যাচিং সাধারণ বোতাম, ৫.২ টিপবোতাম, ৫.৩ স্পেশাল বোতাম, ৫.৪ চেন ও স্পেশাল বোতাম
  pattiStyle?: string;      // চিকন পটি / চওড়া পটি
  bottomCut?: string;       // গোল ঘের / সোজা ঘের
  cuffStyle?: string;       // কাফ
  fabricColor?: string;     // ফ্যাব্রিকের রঙ
  fabricType?: string;      // ফ্যাব্রিকের ধরন (যেমন: সুতি, সিল্ক, কাতান, লিনেন)
  fitStyle?: 'ফিটিং' | 'মিডিয়াম' | 'লুজ' | ''; // পোশাকের ফিটিং ধরন (একক নির্বাচন)
  extraDesigns?: string[];  // টিক মার্ক যুক্ত অতিরিক্ত ডিজাইনসমূহ
  stickerDesigns?: string[]; // স্টিকার অপশন (স্বাভাবিক অবস্থায় ফাঁকা, টিক মার্ক যুক্ত)
  backPocket?: boolean;     // পিছনে পকেট (টিক মার্ক)
  backPocketCount?: number; // পিছনে পকেটের সংখ্যা (সর্বনিম্ন ১, সর্বোচ্চ ২)
  specialNotes?: string;
}

export const FIT_STYLE_OPTIONS = ['ফিটিং', 'মিডিয়াম', 'লুজ'] as const;

export const EXTRA_DESIGN_CHECKBOX_OPTIONS = [
  'ব্যান্ডে কালো কাপড়',
  'সিঙ্গেল পাইপিং',
  'ডাবল পাইপিং',
  'কল্লীতে ডাবল সেলাই',
  'কলিদার',
  'তিরা এবং মোহরায় ডাবল সেলাই',
  'ডাবল প্লেট',
] as const;

export const STICKER_DESIGN_CHECKBOX_OPTIONS = [
  'বুক পকেটে স্টিকার',
  'কলারে স্টিকার',
  'প্লেটে স্টিকার',
  'হাতায় স্টিকার',
  'স্টিকার সেট',
] as const;

export interface DressItem {
  id: string;
  dressType: DressType;
  title: string;
  quantity: number;
  makingRate: number;        // কাস্টমার থেকে গৃহীত মজুরি প্রতি পিস
  clothSource: 'customer' | 'shop'; // কাপড়ের উৎস
  clothDetails?: string;     // কাপড়ের সুনির্দিষ্ট বিবরণ / রঙ / কোড
  sampleTagNo?: string;      // স্যাম্পল পিন ট্যাগ নং (যেমন: #১, ট্যাগ-A, নীল ফিতা)
  measurements: Record<string, string>;
  styleDetails: DressStyleDetails;
  assignedKarigorId?: string;
  assignedKarigorName?: string;
  karigorWage?: number;      // কারিগরের কাজের মূল্য / কারিগর মজুরি প্রতি পিস
  karigorWorkDate?: string;  // কারিগরের কাজ জমা / বরাদ্দের তারিখ (YYYY-MM-DD)
  karigorStatus?: 'cutting' | 'sewing' | 'completed'; // কারিগর কাজের স্ট্যাটাস
}

export interface KarigorPayment {
  id: string;
  karigorId: string;
  karigorName: string;
  amount: number;
  paymentDate: string;       // YYYY-MM-DD
  paymentMethod: 'cash' | 'bkash' | 'nagad' | 'bank';
  billPeriod?: string;       // যেমন: 'সাপ্তাহিক বিল', 'সেপ্টেম্বর মাসিক বিল'
  notes?: string;
  createdAt: string;
}

export type OrderStatus = 'received' | 'cutting' | 'sewing' | 'ready' | 'delivered' | 'cancelled';
export type PaymentStatus = 'paid' | 'partial' | 'due';

export interface Order {
  id: string;
  tokenNo: number;           // টোকেন বা সিরিয়াল নম্বর
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  orderDate: string;         // YYYY-MM-DD
  deliveryDate: string;      // YYYY-MM-DD
  items: DressItem[];
  totalAmount: number;       // মোট বিল
  advancePaid: number;       // অগ্রিম জমা
  dueAmount: number;         // বকেয়া টাকা
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  isUrgent: boolean;         // জরুরি ডেলিভারি
  assignedKarigorId?: string;
  assignedKarigorName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Karigor {
  id: string;
  name: string;
  phone: string;
  role: string;              // যেমন: কাটিং মাস্টার, পাঞ্জাবি কারিগর, জুব্বা স্পেশালিস্ট, ট্রাউজার কারিগর
  ratePerPiece: number;      // গড় মজুরি
  activePieces: number;      // রানিং কাজ
  completedPieces: number;   // সম্পন্ন কাজ
  totalEarned: number;       // মোট আয়
  totalPaid: number;         // দেওয়া হয়েছে
  dueBalance: number;        // অবশিষ্ট পাওনা
  notes?: string;
  isActive?: boolean;        // true বা undefined = সক্রিয়, false = খাতা বন্ধ / কাজ ছেড়েছেন
  status?: 'active' | 'closed'; // 'active' = সক্রিয়, 'closed' = খাতা বন্ধ
  closedAt?: string;         // খাতা বন্ধের তারিখ
  closureReason?: string;    // খাতা বন্ধের কারণ (যেমন: কাজ ছেড়ে চলে গেছেন, ব্যক্তিগত ছুটি ইত্যাদি)
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  altPhone?: string;
  address?: string;
  savedMeasurements?: {
    punjabi?: PunjabiMeasurements;
    pajama?: PajamaMeasurements;
    shirt?: ShirtMeasurements;
    pant?: PantMeasurements;
    generic?: Record<string, string>;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShopProfile {
  name: string;
  proprietor: string;
  phones: string[];
  phone?: string;
  altPhone?: string;
  address: string;
  specialty: string;
  tagline: string;
  logoUrl?: string;
}

export type AppThemeId = 'default_light' | 'monochrome_soft' | 'emerald_nature' | 'warm_sepia';

export interface AppThemeConfig {
  id: AppThemeId;
  name: string;
  description: string;
  previewBg: string;
  previewPrimary: string;
  bgClass: string;
  cardClass: string;
  primaryClass: string;
}

export interface CustomDressCategory {
  id: string;
  label: string;
  type: string;
  defaultRate: number;
  defaultKarigorWage: number;
  category: 'upper' | 'lower' | 'suit';
}

export interface DesignOptionSettings {
  collars: string[];
  pockets: string[];
  sleeves: string[];
  zippers: string[];
  buttons: string[];
}

export interface CatalogItem {
  id: string;
  title: string;
  category: 'পাঞ্জাবি' | 'পায়জামা' | 'জুব্বা' | 'কটি' | 'শার্ট' | 'অন্যান্য';
  dressType: DressType;
  imageUrl: string;
  estimatedPrice: number;
  description?: string;
  tags?: string[];
  createdAt: string;
}

export const DEFAULT_BASE_MAKING_RATES: Record<string, number> = {
  fara_punjabi: 450,
  jubba: 650,
  arabian: 750,
  madani: 800,
  pant_pajama: 220,
  selwar: 200,
  pant: 400,
  shirt: 350,
  koti: 500,
  court: 1200,
  kabli_set: 750,
  fotua: 350,
  // Aliases
  punjabi: 450,
  jubba_arabian: 750,
  pajama: 220,
  delwar: 200,
  kabli: 750,
  safari: 1200,
};

export const DEFAULT_DESIGN_SURCHARGES: Record<string, number> = {
  // ১. কলার ডিজাইন
  'শেরওয়ানি কলার': 0,
  '১-১/৪ ইঞ্চি কলার': 0,
  '১-১/২ ইঞ্চি কলার': 20,
  'ডাবল প্লেট': 50,
  'শার্ট কলার': 30,
  'গোল গলা': 0,
  'চেন কলার': 70,

  // ২. পকেট ডিজাইন
  'বুকপকেট': 0,
  'বগলে পকেট ভিতরে পকেট': 40,
  'বুকপকেট ও বগলে পকেট উভয়ই': 40,
  'ডাবল বুকপকেট': 50,

  // ৩. হাতা ডিজাইন
  'প্লেন হাতা': 0,
  'চেন হাতা': 60,
  'কপ্লিন হাতা': 50,
  'শার্ট হাতা': 40,
  'কফ হাতা': 50,

  // ৪. জিপার ও কাটিং
  'পকেটে চেন': 50,
  'সামনে চেন': 80,
  'হাই/সামনে চেন (Fly Zipper)': 100,

  // ৫. বোতাম ডিজাইন
  'ম্যাচিং সাধারণ বোতাম': 0,
  'টিপবোতাম': 30,
  'স্পেশাল বোতাম': 80,
  'চেন ও স্পেশাল বোতাম': 120,
  'স্নাপ বোতাম': 40,
};

// কন্ডিশন অনুযায়ী কারিগর মজুরি: পোশাক ভিত্তিক মূল মূল্য
export const DEFAULT_KARIGOR_BASE_RATES: Record<string, number> = {
  jubba: 185,
  arabian: 185,
  fara_punjabi: 185,
  madani: 185,
  pant_pajama: 110,
  selwar: 110,
  pant: 200,
  shirt: 135,
  koti: 300,
  court: 850,
  kabli_set: 220,
  fotua: 120,
  // Aliases
  punjabi: 185,
  jubba_arabian: 185,
  pajama: 110,
  delwar: 110,
  kabli: 220,
  safari: 850,
};

// কন্ডিশন অনুযায়ী কারিগর মজুরি: ডিজাইন যুক্ত হলে অতিরিক্ত মূল্য
export const DEFAULT_KARIGOR_DESIGN_RATES: Record<string, number> = {
  'কল্লীতে ডাবল সেলাই': 20,
  'সিঙ্গেল পাইপিং': 20,
  'ডাবল পাইপিং': 20,
  'কলিদার': 20,
  'তিরা এবং মোহরায় ডাবল সেলাই': 20,
  'চেন কলার': 40,
  'শার্ট কলার': 20,
};

export const DEFAULT_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'CAT-1',
    title: 'রাজকীয় সুতি-সিল্ক এমব্রয়ডারি পাঞ্জাবি',
    category: 'পাঞ্জাবি',
    dressType: 'fara_punjabi',
    imageUrl: '/src/assets/images/punjabi_royal_1791005703865.jpg',
    estimatedPrice: 650,
    description: 'প্রিমিয়াম সুতি-সিল্ক কাপড়ে নিখুঁত হ্যান্ড-এমব্রয়ডারি কলার ও বাটন প্লেট। আরামদায়ক ও আভিজাত্যপূর্ণ।',
    tags: ['এমব্রয়ডারি', 'সিল্ক', 'উৎসব', 'শেরওয়ানি কলার'],
    createdAt: '2026-10-01'
  },
  {
    id: 'CAT-2',
    title: 'লাক্সারি হোয়াইট সুতি ডিজাইনার পাঞ্জাবি',
    category: 'পাঞ্জাবি',
    dressType: 'fara_punjabi',
    imageUrl: '/src/assets/images/punjabi_white_embroid_1791005823910.jpg',
    estimatedPrice: 700,
    description: 'নিখুঁত হোয়াইট প্রিমিয়াম কটন ফ্যাব্রিকে সূক্ষ্ম গোল্ডেন কলার এমব্রয়ডারি। মার্জিত ও আধুনিক লুক।',
    tags: ['হোয়াইট কটন', 'গোল্ডেন কলার', 'এক্সক্লুসিভ', 'হাতে তৈরি'],
    createdAt: '2026-10-02'
  },
  {
    id: 'CAT-3',
    title: 'এক্সক্লুসিভ নেভি ব্লু উৎসব পাঞ্জাবি',
    category: 'পাঞ্জাবি',
    dressType: 'fara_punjabi',
    imageUrl: '/src/assets/images/punjabi_festive_1791005717302.jpg',
    estimatedPrice: 750,
    description: 'গাঢ় নেভি ব্লু প্রিমিয়াম সিল্কে গোল্ডেন জিওমেট্রিক সুতার কাজ। ঈদ ও বিবাহ অনুষ্ঠানের জন্য বিশেষ কাটিং।',
    tags: ['সিল্ক', 'গোল্ডেন কাজ', 'পার্টি কাটিং', 'লেটেস্ট'],
    createdAt: '2026-10-01'
  },
  {
    id: 'CAT-4',
    title: 'প্রিমিয়াম ফিটিংস প্যান্ট কাটিং পায়জামা',
    category: 'পায়জামা',
    dressType: 'pant_pajama',
    imageUrl: '/src/assets/images/pajama_pantcut_1791005731945.jpg',
    estimatedPrice: 250,
    description: 'নিখুঁত শার্প ক্রিস ও স্ট্রেট প্যান্ট ফিটিংস। ইলাস্টিক বা ফিতা সুবিধা সহ আরামদায়ক ফেব্রিক।',
    tags: ['প্যান্ট কাটিং', 'কটন', 'স্মার্ট ফিট', 'পকেট'],
    createdAt: '2026-10-01'
  },
  {
    id: 'CAT-5',
    title: 'প্রিমিয়াম ফাইন কটন আলিগড় পায়জামা',
    category: 'পায়জামা',
    dressType: 'pant_pajama',
    imageUrl: '/src/assets/images/pajama_cotton_white_1791005835510.jpg',
    estimatedPrice: 220,
    description: '১০০% সফট ফাইন কটনে তৈরি ঐতিহ্যবাহী আলিগড় আরামদায়ক পায়জামা। ড্রস্ট্রিং ও নিখুঁত ফিনিশিং।',
    tags: ['১০০% কটন', 'আলিগড় পায়জামা', 'আরামদায়ক', 'ক্লাসিক'],
    createdAt: '2026-10-02'
  },
  {
    id: 'CAT-6',
    title: 'মডার্ন মিনিমালিস্ট এমারেল্ড এরাবিয়ান জুব্বা',
    category: 'জুব্বা',
    dressType: 'arabian',
    imageUrl: '/src/assets/images/jubba_arabian_1791005744136.jpg',
    estimatedPrice: 850,
    description: 'আভিজাত্যপূর্ণ এমারেল্ড গ্রিন কাপড়ে লুকায়িত ফ্রন্ট প্লাকেট ও শার্প শার্ট কলার সহ আধুনিক এরাবিয়ান স্টাইল।',
    tags: ['এরাবিয়ান', 'জুব্বা', 'মিনিমালিস্ট', 'হাইড বোতাম'],
    createdAt: '2026-10-01'
  }
];

export interface AppSettings {
  shopInfo: ShopProfile;
  theme: AppThemeId;
  customDresses: CustomDressCategory[];
  designOptions: DesignOptionSettings;
  baseMakingRates?: Record<string, number>;
  designSurcharges?: Record<string, number>;
  karigorBaseRates?: Record<string, number>;
  karigorDesignRates?: Record<string, number>;
  hiddenKarigorDesigns?: string[];
  hiddenDressTypes?: string[];
  catalog?: CatalogItem[];
}

export const DEFAULT_DESIGN_OPTIONS: DesignOptionSettings = {
  collars: [
    'শেরওয়ানি কলার',
    '১-১/৪ ইঞ্চি কলার',
    '১-১/২ ইঞ্চি কলার',
    'শার্ট কলার',
    'গোল গলা',
    'চেন কলার'
  ],
  pockets: [
    'বুকপকেট',
    'বগলে পকেট ভিতরে পকেট',
    'বুকপকেট ও বগলে পকেট উভয়ই',
    'ডাবল বুকপকেট'
  ],
  sleeves: [
    'প্লেন হাতা',
    'চেন হাতা',
    'কপ্লিন হাতা',
    'শার্ট হাতা',
    'কফ হাতা'
  ],
  zippers: [
    'পকেটে চেন',
    'সামনে চেন',
    'হাই/সামনে চেন (Fly Zipper)'
  ],
  buttons: [
    'ম্যাচিং সাধারণ বোতাম',
    'টিপবোতাম',
    'স্পেশাল বোতাম',
    'চেন ও স্পেশাল বোতাম',
    'স্নাপ বোতাম'
  ]
};

export const SHOP_INFO: ShopProfile = {
  name: 'আই.ভি টেইলার্স',
  proprietor: 'মো: আজিজার রহমান',
  phones: ['01716576690', '01860-691601'],
  address: 'সুলতান মোড় (মোবাইল টাওয়ার সংলগ্ন) বদরগঞ্জ রোড, রংপুর',
  specialty: 'লেটেস্ট পাঞ্জাবি স্পেশালিস্ট',
  tagline: 'সুলভ মূল্যে নিখুঁত কাটিং ও আধুনিক ফিটিংস এর বিশ্বস্ত প্রতিষ্ঠান',
  logoUrl: '/logo.png',
};

export type PrintPaperSize = 'auto' | 'A4' | 'A5' | 'A6' | 'pos_80mm' | 'pos_58mm' | 'letter' | 'legal' | 'custom';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintMarginPreset = 'zero' | 'narrow' | 'normal' | 'wide';
export type PrintFontSize = 'small' | 'normal' | 'large';

export interface PrintSettingsConfig {
  paperSize: PrintPaperSize;
  orientation: PrintOrientation;
  customWidthMm?: number;
  customHeightMm?: number;
  margin: PrintMarginPreset;
  scalePercent: number; // e.g. 60 to 130
  fontSize: PrintFontSize;
  showShopHeader: boolean;
  showCustomerInfo: boolean;
  show2DDiagram: boolean;
  showMeasurements: boolean;
  showClothDetails: boolean;
  showStyleDetails: boolean;
  showPricing: boolean;
  showSignatures: boolean;
  showNotes: boolean;
  slipType: 'memo' | 'cutting' | 'both' | 'half_page_combo';
  bothOnSinglePage?: boolean;
  compactBlueprint?: boolean;
  showSamplePinBox: boolean; // কাপড়ের স্যাম্পল পিন/স্ট্যাপল করার ঘর
}

export const DEFAULT_PRINT_CONFIG: PrintSettingsConfig = {
  paperSize: 'A5',
  orientation: 'portrait',
  customWidthMm: 148,
  customHeightMm: 210,
  margin: 'narrow',
  scalePercent: 100,
  fontSize: 'normal',
  showShopHeader: false, // In A5 combo layout, shop branding is embedded in Customer Copy
  showCustomerInfo: false, // Embedded directly inside each section
  show2DDiagram: true,
  showMeasurements: true,
  showClothDetails: true,
  showStyleDetails: true,
  showPricing: true,
  showSignatures: false, // Disabled by default for single-page A5 fit
  showNotes: true,
  slipType: 'half_page_combo',
  bothOnSinglePage: true,
  compactBlueprint: true,
  showSamplePinBox: true,
};

