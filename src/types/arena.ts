export type AppRoute =
  | 'dashboard-operasional'
  | 'jadwal-dan-reservasi'
  | 'master-data-lapangan-dan-tarif'
  | 'katalog-lapangan-dan-booking-pelanggan'
  | 'laporan-dan-transaksi';

export type CustomerSubTab = 'katalog' | 'reservasi-saya' | 'aturan';

export type FloorCategory = 'vinyl' | 'rumput' | 'interlock';
export type CourtStatus = 'active' | 'maintenance';

export interface Court {
  id: string;
  code: string;
  name: string;
  floorCategory: FloorCategory;
  floorLabel: string;
  dimensions: string;
  lightingSpec: string;
  conditionLabel: string;
  regularRate: number;
  peakRate: number;
  weekendSurcharge: number;
  status: CourtStatus;
  maintenanceNote?: string;
  maintenanceEta?: string;
  rating: number;
  reviewCount: number;
  facilities: string[];
  imageUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PricingTierType = 'happy_hour' | 'regular' | 'peak' | 'weekend';

export interface PricingRule {
  id: string;
  name: string;
  timeRange: string;
  ruleLabel: string;
  baselineRate: number;
  statusLabel: string;
  tierType: PricingTierType;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RentalAddon {
  id: string;
  name: string;
  subtitle: string;
  badgeLabel: string;
  price: number;
  unitLabel: string;
  footerLabel: string;
  iconName: string;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingSettings {
  id: string;
  minDpPolicy: 'dp50' | 'full100';
  holdMinutes: number;
  rescheduleRule: string;
  updatedAt?: string;
}

export type PaymentType = 'dp' | 'full' | 'pending';
export type PaymentStatus = 'pending_verification' | 'dp_verified' | 'paid' | 'unpaid';
export type MatchStatus = 'upcoming' | 'playing' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  bookingCode: string;
  courtId: string;
  courtName: string;
  date: string;
  startHour: number;
  durationHours: number;
  teamName: string;
  picName: string;
  picPhone: string;
  addons: string[];
  totalAmount: number;
  paidAmount: number;
  paymentType: PaymentType;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  matchStatus: MatchStatus;
  recordedBy: string;
  ownerUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SlotLockStatus = 'booked' | 'dp' | 'playing' | 'pending' | 'maintenance';

export interface AvailabilitySlot {
  id: string;
  courtId: string;
  date: string;
  hour: number;
  status: SlotLockStatus;
  bookingId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}
