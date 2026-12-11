import type {
  AuditLogEntry,
  AvailabilitySlot,
  Booking,
  BookingSettings,
  Court,
  PricingRule,
  RentalAddon,
} from '../types/arena';

export const ADMIN_EMAIL = 'taufikawall2007@gmail.com';
export const MANAGER_AVATAR = '/src/assets/images/avatar_manager_1796988024188.jpg';

export function getTodayDateISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseIso: string, delta: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatIndonesianDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRupiah(amount: number): string {
  return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
}

export function formatShortK(amount: number): string {
  return `Rp ${Math.round(amount / 1000)}k`;
}

export function getHourlyRateForCourt(court: Court, hour: number, isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  const isWeekend = day === 0 || day === 6;

  let base = court.regularRate;
  if (hour >= 8 && hour < 15) {
    base = Math.round(court.regularRate * 0.85);
  } else if (hour >= 15 && hour < 18) {
    base = court.regularRate;
  } else if (hour >= 18 && hour <= 21) {
    base = court.peakRate;
  } else if (hour >= 22) {
    base = Math.round(court.peakRate * 0.88);
  }

  return isWeekend ? base + court.weekendSurcharge : base;
}

export const INITIAL_COURTS: Court[] = [
  {
    id: 'crt_01',
    code: 'CRT-01',
    name: 'Lapangan 1 - Vinyl Pro Grand Arena',
    floorCategory: 'vinyl',
    floorLabel: 'Vinyl Taraflex Premium 7.5mm',
    dimensions: '26m x 16m',
    lightingSpec: '500 Lux LED',
    conditionLabel: 'Sangat Baik',
    regularRate: 180000,
    peakRate: 250000,
    weekendSurcharge: 25000,
    status: 'active',
    rating: 4.9,
    reviewCount: 128,
    facilities: [
      'Shower Air Panas',
      'Locker Room',
      'Tribun 100 Kursi',
      'WiFi 100 Mbps',
      'Free 1 Galon Mineral',
    ],
    imageUrl: '/src/assets/images/court_vinyl_pro_1796988022272.jpg',
  },
  {
    id: 'crt_02',
    code: 'CRT-02',
    name: 'Lapangan 2 - Rumput Sintetis Diamond',
    floorCategory: 'rumput',
    floorLabel: 'Rumput Sintetis Monofilament 50mm',
    dimensions: '26m x 16m',
    lightingSpec: '450 Lux LED',
    conditionLabel: 'Baik',
    regularRate: 160000,
    peakRate: 230000,
    weekendSurcharge: 25000,
    status: 'active',
    rating: 4.8,
    reviewCount: 94,
    facilities: [
      'Shower Air Panas',
      'Parkir Mobil Luas',
      'Kantin & Isotonik',
      'Free 1 Galon Mineral',
    ],
    imageUrl: '/src/assets/images/court_synthetic_turf_1796988022121.jpg',
  },
  {
    id: 'crt_03',
    code: 'CRT-03',
    name: 'Lapangan 3 - Interlock Tactical Arena',
    floorCategory: 'interlock',
    floorLabel: 'Modular Interlock Polypropylene',
    dimensions: '24m x 14m',
    lightingSpec: '400 Lux LED',
    conditionLabel: 'Sangat Baik',
    regularRate: 150000,
    peakRate: 220000,
    weekendSurcharge: 20000,
    status: 'active',
    rating: 4.7,
    reviewCount: 76,
    facilities: [
      'Papan Skor Digital',
      'Free Rekaman Gol (CCTV)',
      'WiFi Cepat',
      'Free 1 Galon Mineral',
    ],
    imageUrl: '/src/assets/images/court_interlock_modular_1796988022512.jpg',
  },
  {
    id: 'crt_04',
    code: 'CRT-04',
    name: 'Lapangan 4 - Semi-Outdoor Vinyl',
    floorCategory: 'vinyl',
    floorLabel: 'Semi-Outdoor Vinyl Polyflex',
    dimensions: '25m x 15m',
    lightingSpec: '420 Lux Floodlight',
    conditionLabel: 'Maintenance',
    regularRate: 150000,
    peakRate: 210000,
    weekendSurcharge: 20000,
    status: 'maintenance',
    maintenanceNote: 'Pergantian Jaring & Cek Lampu',
    maintenanceEta: 'Estimasi selesai: Hari ini pukul 17:00 WIB',
    rating: 4.6,
    reviewCount: 54,
    facilities: [
      'Sirkulasi Udara Terbuka',
      'Locker Room',
      'Free 1 Galon Mineral',
    ],
    imageUrl: '/src/assets/images/court_semi_outdoor_1796988023853.jpg',
  },
];

export const INITIAL_PRICING_RULES: PricingRule[] = [
  {
    id: 'rule_happy_hour',
    name: 'Happy Hour Pagi',
    timeRange: '08:00 - 15:00 WIB',
    ruleLabel: 'Diskon 20%',
    baselineRate: 144000,
    statusLabel: 'Terjadwal',
    tierType: 'happy_hour',
    isActive: true,
  },
  {
    id: 'rule_prime_afternoon',
    name: 'Prime Time Sore',
    timeRange: '15:00 - 18:00 WIB',
    ruleLabel: 'Tarif Normal (100%)',
    baselineRate: 180000,
    statusLabel: 'Terjadwal',
    tierType: 'regular',
    isActive: true,
  },
  {
    id: 'rule_peak_night',
    name: 'Peak Night Lighting',
    timeRange: '18:00 - 24:00 WIB',
    ruleLabel: '+ Biaya Lampu LED',
    baselineRate: 250000,
    statusLabel: 'Terjadwal',
    tierType: 'peak',
    isActive: true,
  },
  {
    id: 'rule_weekend',
    name: 'Weekend Extra Charge',
    timeRange: 'Sabtu & Minggu (All Day)',
    ruleLabel: '+Rp 25.000 / Jam Flat',
    baselineRate: 25000,
    statusLabel: 'Aktif Otomatis',
    tierType: 'weekend',
    isActive: true,
  },
];

export const INITIAL_RENTAL_ADDONS: RentalAddon[] = [
  {
    id: 'addon_bibs',
    name: 'Rompi Latihan (Bibs)',
    subtitle: '12 pcs / Set (Warna Neon)',
    badgeLabel: 'Tersedia 8 Set',
    price: 20000,
    unitLabel: '/ match',
    footerLabel: 'Bersih & Steril',
    iconName: 'Shirt',
    isAvailable: true,
  },
  {
    id: 'addon_ball',
    name: 'Bola Futsal Match Ball',
    subtitle: 'FIFA Quality Pro Spec (Low Bounce)',
    badgeLabel: 'Tersedia 12 Bola',
    price: 15000,
    unitLabel: '/ bola / jam',
    footerLabel: 'Bola Resmi Match',
    iconName: 'CircleDot',
    isAvailable: true,
  },
  {
    id: 'addon_shoes',
    name: 'Sepatu Futsal Sewa',
    subtitle: 'Outsole Non-Marking Rubber',
    badgeLabel: 'Size 39 - 44',
    price: 25000,
    unitLabel: '/ pasang',
    footerLabel: 'Gratis Kaos Kaki Baru',
    iconName: 'Footprints',
    isAvailable: true,
  },
  {
    id: 'addon_referee',
    name: 'Wasit Resmi Berlisensi',
    subtitle: 'Sertifikasi Asosiasi Futsal Daerah',
    badgeLabel: 'On Demand Call',
    price: 80000,
    unitLabel: '/ jam match',
    footerLabel: 'Booking Min H-3 Jam',
    iconName: 'Whistle',
    isAvailable: true,
  },
];

export const INITIAL_SETTINGS: BookingSettings = {
  id: 'default',
  minDpPolicy: 'dp50',
  holdMinutes: 15,
  rescheduleRule: 'Maksimal H-1 sebelum kick-off',
};

export function buildInitialBookings(today: string): Booking[] {
  const tomorrow = addDaysISO(today, 1);
  return [
    {
      id: 'bk_089',
      bookingCode: '#AF-2026-089',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 20,
      durationHours: 1,
      teamName: 'Tim Rajawali',
      picName: 'Dimas Setiawan',
      picPhone: '0812-4455-8899',
      addons: ['Rompi Latihan (Bibs)'],
      totalAmount: 250000,
      paidAmount: 125000,
      paymentType: 'dp',
      paymentMethod: 'QRIS Online',
      paymentStatus: 'pending_verification',
      matchStatus: 'upcoming',
      recordedBy: 'Portal Pelanggan',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_090',
      bookingCode: '#AF-2026-090',
      courtId: 'crt_04',
      courtName: 'Lapangan 4 - Semi-Outdoor Vinyl',
      date: today,
      startHour: 20,
      durationHours: 2,
      teamName: 'Keluarga Madani',
      picName: 'Wahyu Hidayat',
      picPhone: '0878-1290-7711',
      addons: [],
      totalAmount: 360000,
      paidAmount: 180000,
      paymentType: 'dp',
      paymentMethod: 'Transfer BCA',
      paymentStatus: 'pending_verification',
      matchStatus: 'upcoming',
      recordedBy: 'Portal Pelanggan',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_088',
      bookingCode: '#AF-2026-088',
      courtId: 'crt_03',
      courtName: 'Lapangan 3 - Interlock Tactical Arena',
      date: today,
      startHour: 19,
      durationHours: 2,
      teamName: 'Sparring Mandiri FC',
      picName: 'Satria Nugroho',
      picPhone: '0877-4433-2233',
      addons: ['Bola Futsal Match Ball'],
      totalAmount: 450000,
      paidAmount: 450000,
      paymentType: 'full',
      paymentMethod: 'Kasir EDC Tunai',
      paymentStatus: 'paid',
      matchStatus: 'playing',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_admin',
    },
    {
      id: 'bk_087',
      bookingCode: '#AF-2026-087',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 19,
      durationHours: 1,
      teamName: 'Tim Garuda vs FC Jagakarsa',
      picName: 'Reza Alamsyah',
      picPhone: '0812-9988-4411',
      addons: [],
      totalAmount: 250000,
      paidAmount: 250000,
      paymentType: 'full',
      paymentMethod: 'QRIS Midtrans',
      paymentStatus: 'paid',
      matchStatus: 'playing',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_086',
      bookingCode: '#AF-2026-086',
      courtId: 'crt_02',
      courtName: 'Lapangan 2 - Rumput Sintetis Diamond',
      date: today,
      startHour: 18,
      durationHours: 2,
      teamName: 'Komunitas Alumni ITB 19',
      picName: 'Farhan Ramadhan',
      picPhone: '0856-1122-3344',
      addons: ['Rompi Latihan (Bibs)'],
      totalAmount: 400000,
      paidAmount: 400000,
      paymentType: 'full',
      paymentMethod: 'BCA Virtual Account',
      paymentStatus: 'paid',
      matchStatus: 'playing',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_085',
      bookingCode: '#AF-2026-085',
      courtId: 'crt_02',
      courtName: 'Lapangan 2 - Rumput Sintetis Diamond',
      date: today,
      startHour: 20,
      durationHours: 2,
      teamName: 'BCA Futsal Club',
      picName: 'Budi Santoso',
      picPhone: '0812-4433-9001',
      addons: ['Wasit Resmi Berlisensi'],
      totalAmount: 460000,
      paidAmount: 460000,
      paymentType: 'full',
      paymentMethod: 'QRIS Midtrans',
      paymentStatus: 'paid',
      matchStatus: 'upcoming',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_084',
      bookingCode: '#AF-2026-084',
      courtId: 'crt_03',
      courtName: 'Lapangan 3 - Interlock Tactical Arena',
      date: today,
      startHour: 21,
      durationHours: 2,
      teamName: 'Kaskus United',
      picName: 'Eko Wijaya',
      picPhone: '0878-1928-1122',
      addons: [],
      totalAmount: 440000,
      paidAmount: 440000,
      paymentType: 'full',
      paymentMethod: 'QRIS Statis Kasir',
      paymentStatus: 'paid',
      matchStatus: 'upcoming',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_admin',
    },
    {
      id: 'bk_083',
      bookingCode: '#AF-2026-083',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 13,
      durationHours: 1,
      teamName: 'Futsal SMU 1',
      picName: 'Aldi Kurniawan',
      picPhone: '0852-1144-8890',
      addons: [],
      totalAmount: 180000,
      paidAmount: 90000,
      paymentType: 'dp',
      paymentMethod: 'Transfer BCA',
      paymentStatus: 'dp_verified',
      matchStatus: 'completed',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_082',
      bookingCode: '#AF-2026-082',
      courtId: 'crt_02',
      courtName: 'Lapangan 2 - Rumput Sintetis Diamond',
      date: today,
      startHour: 9,
      durationHours: 2,
      teamName: 'SSB Inti Jaya',
      picName: 'Coach Rian',
      picPhone: '0877-1234-9988',
      addons: [],
      totalAmount: 320000,
      paidAmount: 320000,
      paymentType: 'full',
      paymentMethod: 'Tunai Kasir',
      paymentStatus: 'paid',
      matchStatus: 'completed',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_admin',
    },
    {
      id: 'bk_081',
      bookingCode: '#AF-2026-081',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 8,
      durationHours: 2,
      teamName: 'Akademi Futsal A',
      picName: 'Hadi Wijaya',
      picPhone: '0811-9002-1234',
      addons: [],
      totalAmount: 360000,
      paidAmount: 360000,
      paymentType: 'full',
      paymentMethod: 'QRIS Online',
      paymentStatus: 'paid',
      matchStatus: 'completed',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_091',
      bookingCode: '#AF-2026-091',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 15,
      durationHours: 2,
      teamName: 'Bintang FC Junior',
      picName: 'Robby Sugiantoro',
      picPhone: '0813-8822-4411',
      addons: [],
      totalAmount: 360000,
      paidAmount: 360000,
      paymentType: 'full',
      paymentMethod: 'QRIS Online',
      paymentStatus: 'paid',
      matchStatus: 'completed',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_092',
      bookingCode: '#AF-2026-092',
      courtId: 'crt_01',
      courtName: 'Lapangan 1 - Vinyl Pro Grand Arena',
      date: today,
      startHour: 17,
      durationHours: 2,
      teamName: 'Polda Metro Jaya FC',
      picName: 'Brigadir Agus',
      picPhone: '0812-3344-5566',
      addons: ['Wasit Resmi Berlisensi'],
      totalAmount: 520000,
      paidAmount: 260000,
      paymentType: 'dp',
      paymentMethod: 'Mandiri VA',
      paymentStatus: 'pending_verification',
      matchStatus: 'upcoming',
      recordedBy: 'Portal Pelanggan',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_093',
      bookingCode: '#AF-2026-093',
      courtId: 'crt_02',
      courtName: 'Lapangan 2 - Rumput Sintetis Diamond',
      date: today,
      startHour: 14,
      durationHours: 2,
      teamName: 'Dinas PUPR United',
      picName: 'Ir. Doni',
      picPhone: '0818-7711-2200',
      addons: [],
      totalAmount: 320000,
      paidAmount: 160000,
      paymentType: 'dp',
      paymentMethod: 'Transfer BCA',
      paymentStatus: 'dp_verified',
      matchStatus: 'completed',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_094',
      bookingCode: '#AF-2026-094',
      courtId: 'crt_03',
      courtName: 'Lapangan 3 - Interlock Tactical Arena',
      date: today,
      startHour: 15,
      durationHours: 2,
      teamName: 'Telkom Runners FC',
      picName: 'Budi Pratama',
      picPhone: '0812-8877-6655',
      addons: [],
      totalAmount: 300000,
      paidAmount: 300000,
      paymentType: 'full',
      paymentMethod: 'QRIS Online',
      paymentStatus: 'paid',
      matchStatus: 'completed',
      recordedBy: 'Auto Online',
      ownerUid: 'demo_customer',
    },
    {
      id: 'bk_095',
      bookingCode: '#AF-2026-095',
      courtId: 'crt_04',
      courtName: 'Lapangan 4 - Semi-Outdoor Vinyl',
      date: today,
      startHour: 17,
      durationHours: 2,
      teamName: 'PLN Area Depok',
      picName: 'Pak Surya',
      picPhone: '0813-8890-1122',
      addons: [],
      totalAmount: 300000,
      paidAmount: 0,
      paymentType: 'pending',
      paymentMethod: 'Walk-in Hold',
      paymentStatus: 'unpaid',
      matchStatus: 'upcoming',
      recordedBy: 'Kasir Bambang',
      ownerUid: 'demo_admin',
    },
    {
      id: 'bk_096',
      bookingCode: '#AF-2026-096',
      courtId: 'crt_02',
      courtName: 'Lapangan 2 - Rumput Sintetis Diamond',
      date: tomorrow,
      startHour: 19,
      durationHours: 2,
      teamName: 'Liga Alumni UI',
      picName: 'Rahmat Hidayat',
      picPhone: '0812-9901-2200',
      addons: ['Rompi Latihan (Bibs)', 'Wasit Resmi Berlisensi'],
      totalAmount: 640000,
      paidAmount: 320000,
      paymentType: 'dp',
      paymentMethod: 'QRIS Online',
      paymentStatus: 'pending_verification',
      matchStatus: 'upcoming',
      recordedBy: 'Portal Pelanggan',
      ownerUid: 'demo_customer',
    },
  ];
}

export function buildSlotsFromBookings(bookings: Booking[], today: string): AvailabilitySlot[] {
  const slots: AvailabilitySlot[] = [];

  // Daily maintenance slot at 11:00 on Court 1 & 12:00 on others
  ['crt_01', 'crt_02', 'crt_03', 'crt_04'].forEach((courtId) => {
    slots.push({
      id: `${courtId}_${today}_12`,
      courtId,
      date: today,
      hour: 12,
      status: 'maintenance',
    });
  });

  bookings.forEach((b) => {
    if (b.matchStatus === 'cancelled') return;
    let status: AvailabilitySlot['status'] = 'booked';
    if (b.matchStatus === 'playing') status = 'playing';
    else if (b.paymentStatus === 'dp_verified') status = 'dp';
    else if (b.paymentStatus === 'pending_verification' || b.paymentStatus === 'unpaid') status = 'pending';

    for (let i = 0; i < b.durationHours; i++) {
      const hr = b.startHour + i;
      slots.push({
        id: `${b.courtId}_${b.date}_${hr}`,
        courtId: b.courtId,
        date: b.date,
        hour: hr,
        status,
        bookingId: b.id,
      });
    }
  });

  return slots;
}

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log_1',
    timestamp: 'Hari Ini, 08:15 WIB',
    actor: 'Bambang Pratama',
    action: 'Update Status Lapangan',
    detail: 'Lapangan 4 (Semi-Outdoor) dialihkan ke status Maintenance (Pergantian Jaring).',
  },
  {
    id: 'log_2',
    timestamp: 'Kemarin, 18:40 WIB',
    actor: 'Bambang Pratama',
    action: 'Penyesuaian Tarif Peak',
    detail: 'Tarif Peak Night Lapangan 1 Vinyl Pro ditetapkan Rp 250.000/jam.',
  },
  {
    id: 'log_3',
    timestamp: '22 Okt 2026, 10:05 WIB',
    actor: 'Sistem Otomatis',
    action: 'Aktivasi Weekend Surcharge',
    detail: 'Aturan +Rp 25.000/jam otomatis aktif untuk seluruh hari Sabtu & Minggu.',
  },
];
