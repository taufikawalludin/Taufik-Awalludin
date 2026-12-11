import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  Landmark,
  LogIn,
  MapPin,
  MessageCircle,
  QrCode,
  Receipt,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trophy,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import {
  MANAGER_AVATAR,
  addDaysISO,
  formatIndonesianDate,
  formatRupiah,
  formatShortK,
  getHourlyRateForCourt,
  getTodayDateISO,
} from '../data/seedData';
import type { Booking, FloorCategory } from '../types/arena';
import { BrandLogo, ImageWithFallback, ThermalReceiptModal } from './BrandMark';

const PORTAL_HOURS = [8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

export function CustomerPortal() {
  const {
    courts,
    slots,
    bookings,
    rentalAddons,
    bookingSettings,
    selectedDate,
    setSelectedDate,
    customerSubTab,
    setCustomerSubTab,
    setRoute,
    user,
    signInWithGoogle,
    createBooking,
    cancelBooking,
    showToast,
  } = useArena();

  const today = useMemo(() => getTodayDateISO(), []);
  const tomorrow = useMemo(() => addDaysISO(today, 1), [today]);
  const dayAfter = useMemo(() => addDaysISO(today, 2), [today]);

  const [floorFilter, setFloorFilter] = useState<'all' | FloorCategory>('all');
  const [timeOfDay, setTimeOfDay] = useState<'all' | 'pagi' | 'siang' | 'malam'>('all');

  // Selected court & hours in sticky drawer
  const [selectedCourtId, setSelectedCourtId] = useState<string>('crt_01');
  const [selectedHours, setSelectedHours] = useState<number[]>([21]);
  const [addonIds, setAddonIds] = useState<string[]>(['addon_bibs']);
  const [teamName, setTeamName] = useState('Garuda Muda FC');
  const [picName, setPicName] = useState('Rizky Pratama');
  const [waNumber, setWaNumber] = useState('81288992020');
  const [payType, setPayType] = useState<'dp' | 'full'>(
    bookingSettings.minDpPolicy === 'full100' ? 'full' : 'dp',
  );
  const [payChannel, setPayChannel] = useState<'qris' | 'bca' | 'mandiri'>('qris');

  // Checkout Modal & Countdown
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [countdownSec, setCountdownSec] = useState(bookingSettings.holdMinutes * 60);
  const [confirmedTicket, setConfirmedTicket] = useState<Booking | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!checkoutOpen) return;
    setCountdownSec(bookingSettings.holdMinutes * 60);
    const id = window.setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [bookingSettings.holdMinutes, checkoutOpen]);

  const activeCourts = useMemo(() => {
    return courts
      .filter((c) => c.status === 'active')
      .filter((c) => (floorFilter === 'all' ? true : c.floorCategory === floorFilter));
  }, [courts, floorFilter]);

  const selectedCourt =
    courts.find((c) => c.id === selectedCourtId) || activeCourts[0] || courts[0];

  const visibleHours = useMemo(() => {
    if (timeOfDay === 'pagi') return PORTAL_HOURS.filter((h) => h >= 8 && h < 12);
    if (timeOfDay === 'siang') return PORTAL_HOURS.filter((h) => h >= 12 && h < 18);
    if (timeOfDay === 'malam') return PORTAL_HOURS.filter((h) => h >= 18);
    return PORTAL_HOURS;
  }, [timeOfDay]);

  const handleToggleSlot = (courtId: string, hour: number) => {
    if (selectedCourtId !== courtId) {
      setSelectedCourtId(courtId);
      setSelectedHours([hour]);
      return;
    }

    setSelectedHours((prev) => {
      if (prev.includes(hour)) {
        const next = prev.filter((h) => h !== hour);
        return next.length > 0 ? next : [hour];
      }
      const next = [...prev, hour].sort((a, b) => a - b);
      // Keep selection contiguous or up to 4 hours
      if (next.length > 4) {
        return [hour];
      }
      return next;
    });
  };

  const toggleAddon = (id: string) => {
    setAddonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const sortedHours = useMemo(() => [...selectedHours].sort((a, b) => a - b), [selectedHours]);
  const pitchCost = useMemo(() => {
    if (!selectedCourt) return 0;
    return sortedHours.reduce(
      (sum, h) => sum + getHourlyRateForCourt(selectedCourt, h, selectedDate),
      0,
    );
  }, [selectedCourt, selectedDate, sortedHours]);

  const addonsCost = useMemo(() => {
    return addonIds.reduce((sum, id) => {
      const item = rentalAddons.find((a) => a.id === id);
      return sum + (item ? item.price : 0);
    }, 0);
  }, [addonIds, rentalAddons]);

  const grandTotal = pitchCost + addonsCost;
  const dpAmount = Math.round(grandTotal / 2);
  const dueNow = payType === 'dp' ? dpAmount : grandTotal;

  const handleConfirmMockPayment = async () => {
    if (!selectedCourt || sortedHours.length === 0) return;
    const selectedAddonNames = addonIds
      .map((id) => rentalAddons.find((a) => a.id === id)?.name)
      .filter((x): x is string => Boolean(x));

    const methodLabel =
      payChannel === 'qris'
        ? 'QRIS Instan'
        : payChannel === 'bca'
          ? 'BCA Virtual Account'
          : 'Mandiri / BRI VA';

    const created = await createBooking({
      courtId: selectedCourt.id,
      date: selectedDate,
      startHour: sortedHours[0],
      durationHours: sortedHours.length,
      teamName: teamName || 'Tim Futsal',
      picName: picName || 'Pemesan Online',
      picPhone: `+62 ${waNumber}`,
      addons: selectedAddonNames,
      totalAmount: grandTotal,
      paidAmount: dueNow,
      paymentType: payType,
      paymentMethod: methodLabel,
      paymentStatus: 'pending_verification',
      recordedBy: 'Portal Pelanggan',
    });

    setCheckoutOpen(false);
    if (created) {
      setConfirmedTicket(created);
      showToast(
        `E-Tiket ${created.bookingCode} terbit! Masuk antrean verifikasi operator.`,
        'success',
      );
    }
  };

  const myReservations = useMemo(() => {
    if (user) {
      return bookings.filter((b) => b.ownerUid === user.uid || b.recordedBy === 'Portal Pelanggan');
    }
    return bookings.filter((b) => b.recordedBy === 'Portal Pelanggan');
  }, [bookings, user]);

  const mm = String(Math.floor(countdownSec / 60)).padStart(2, '0');
  const ss = String(countdownSec % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="fixed top-0 w-full z-40 bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 w-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single Brand Wordmark */}
          <button
            type="button"
            onClick={() => setCustomerSubTab('katalog')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <BrandLogo className="w-8 h-8" />
            <span className="font-display text-lg font-bold text-on-surface tracking-tight">
              ArenaFutsal
            </span>
          </button>

          {/* Zone 2: Clean Typography Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setCustomerSubTab('katalog')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                customerSubTab === 'katalog'
                  ? 'text-primary border-primary'
                  : 'text-on-surface-variant border-transparent hover:text-on-surface'
              }`}
            >
              Katalog Lapangan
            </button>
            <button
              type="button"
              onClick={() => setCustomerSubTab('reservasi-saya')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                customerSubTab === 'reservasi-saya'
                  ? 'text-primary border-primary'
                  : 'text-on-surface-variant border-transparent hover:text-on-surface'
              }`}
            >
              Reservasi Saya
            </button>
            <button
              type="button"
              onClick={() => setCustomerSubTab('aturan')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                customerSubTab === 'aturan'
                  ? 'text-primary border-primary'
                  : 'text-on-surface-variant border-transparent hover:text-on-surface'
              }`}
            >
              Aturan &amp; Fasilitas
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (Switch Mode) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setRoute('dashboard-operasional')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-primary hover:text-on-primary text-primary text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Mode Admin</span>
            </button>
            {user ? (
              <ImageWithFallback
                src={user.photoURL || MANAGER_AVATAR}
                alt={user.displayName || 'Pelanggan'}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-container hidden sm:block"
              />
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-bold transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full pt-16 flex-1">
        {/* Subtle Tactical Banner */}
        <div className="w-full bg-surface-container-high py-2 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
            <div>
              <strong className="text-on-surface">Jadwal Real-Time:</strong> Slot terpilih diamankan selama{' '}
              {bookingSettings.holdMinutes} menit saat pembayaran.
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1 text-primary font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> {bookingSettings.rescheduleRule}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-primary" /> E-Tiket Instan WhatsApp
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Sub-nav */}
        <div className="md:hidden bg-surface-container-lowest border-b border-outline-variant/30 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'katalog', label: 'Katalog Lapangan' },
              { id: 'reservasi-saya', label: 'Reservasi Saya' },
              { id: 'aturan', label: 'Aturan & Fasilitas' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCustomerSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                customerSubTab === t.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {customerSubTab === 'katalog' && (
          <>
            {/* Hero & Fast Search Filter Strip */}
            <section className="w-full bg-surface-container-low px-4 sm:px-6 py-8 shadow-xs">
              <div className="max-w-7xl mx-auto flex flex-col gap-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="text-xs font-bold text-primary mb-2">
                      Portal Reservasi Resmi ArenaFutsal
                    </div>
                    <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-on-surface tracking-tight text-balance">
                      Cari &amp; Booking Lapangan Futsal Favoritmu Tanpa Ribet
                    </h1>
                    <p className="text-sm sm:text-base text-secondary mt-2 max-w-2xl">
                      Pilih jenis lantai standar turnamen, tentukan jam tanding, bayar DP 50% atau lunas via QRIS otomatis. E-tiket &amp; barcode akses terbit instan.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="bg-surface-container-lowest px-4 py-2.5 rounded-xl shadow-xs text-center">
                      <div className="font-display text-xl font-extrabold text-primary tabular-nums">
                        {activeCourts.length}
                      </div>
                      <div className="text-[11px] text-secondary font-semibold">
                        Lapangan Aktif
                      </div>
                    </div>
                    <div className="bg-surface-container-lowest px-4 py-2.5 rounded-xl shadow-xs text-center">
                      <div className="font-display text-xl font-extrabold text-tertiary tabular-nums">
                        100%
                      </div>
                      <div className="text-[11px] text-secondary font-semibold">Standar FIFA</div>
                    </div>
                  </div>
                </div>

                {/* Quick Filter Bar */}
                <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-secondary uppercase">
                      Pilih Tanggal Main
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {[
                        { date: today, label: 'Hari Ini' },
                        { date: tomorrow, label: 'Besok' },
                        { date: dayAfter, label: 'Lusa' },
                      ].map((d) => (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => setSelectedDate(d.date)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            selectedDate === d.date
                              ? 'bg-primary text-on-primary shadow-xs'
                              : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          {d.label} ({d.date.slice(5)})
                        </button>
                      ))}
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                        className="px-3 py-2 bg-surface-container rounded-lg text-xs font-semibold text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-secondary uppercase">
                      Jenis Lapangan
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'all', label: 'Semua Jenis' },
                          { id: 'vinyl', label: 'Vinyl Pro' },
                          { id: 'rumput', label: 'Rumput Sintetis' },
                          { id: 'interlock', label: 'Interlock Modular' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFloorFilter(t.id)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            floorFilter === t.id
                              ? 'bg-primary-container text-on-primary-container'
                              : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-[170px]">
                    <label className="text-[11px] font-bold text-secondary uppercase">
                      Rentang Waktu
                    </label>
                    <select
                      value={timeOfDay}
                      onChange={(e) =>
                        setTimeOfDay(e.target.value as 'all' | 'pagi' | 'siang' | 'malam')
                      }
                      className="bg-surface-container px-3 py-2 rounded-lg text-xs font-semibold text-on-surface focus:outline-none"
                    >
                      <option value="all">Sepanjang Hari (08-24)</option>
                      <option value="pagi">Pagi (08:00 - 12:00)</option>
                      <option value="siang">Siang (12:00 - 18:00)</option>
                      <option value="malam">Malam Prime (18:00 - 24:00)</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Booking Workspace (12-Col System) */}
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 8 Cols: Court Cards & Interactive Slot Matrix */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest p-3.5 rounded-xl shadow-xs">
                    <span className="text-xs font-bold text-on-surface">
                      Petunjuk Pemilihan Slot Jam:
                    </span>
                    <div className="flex items-center gap-4 text-xs text-secondary flex-wrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded bg-surface-container-lowest border border-outline-variant" />{' '}
                        Tersedia (Klik Jam)
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
                        <span className="w-3.5 h-3.5 rounded bg-primary-container" /> Dipilih
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded bg-surface-container-highest" /> Terisi
                      </span>
                    </div>
                  </div>

                  {activeCourts.map((court) => {
                    const isCourtSelected = selectedCourt?.id === court.id;
                    return (
                      <div
                        key={court.id}
                        className={`bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm transition-all ${
                          isCourtSelected ? 'ring-2 ring-primary' : 'hover:shadow-md'
                        }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                          <div className="md:col-span-5 relative min-h-[220px]">
                            <ImageWithFallback
                              src={court.imageUrl}
                              alt={court.name}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                              <span className="font-semibold">{court.floorLabel}</span>
                              <span className="inline-flex items-center gap-1 bg-black/50 px-2 py-0.5 rounded font-bold tabular-nums">
                                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                {court.rating} ({court.reviewCount})
                              </span>
                            </div>
                          </div>

                          <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h2 className="font-display text-lg font-bold text-on-surface">
                                    {court.name}
                                  </h2>
                                  <p className="text-xs text-secondary mt-0.5">
                                    Ukuran {court.dimensions} · {court.lightingSpec}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-display text-lg font-bold text-primary tabular-nums">
                                    {formatRupiah(court.peakRate)}
                                  </div>
                                  <div className="text-[11px] text-secondary">/ jam malam</div>
                                </div>
                              </div>

                              <div className="mt-3 text-xs text-on-surface-variant leading-relaxed">
                                {court.facilities.join(' · ')}
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-xs text-secondary pt-2 border-t border-outline-variant/25">
                              <span>Jadwal: {formatIndonesianDate(selectedDate)}</span>
                              <span className="text-primary font-semibold">
                                Klik slot jam untuk memilih
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Time-Slot Grid Matrix */}
                        <div className="bg-surface-container-low p-4">
                          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                            {visibleHours.map((hr) => {
                              const lock = slots.find(
                                (s) =>
                                  s.courtId === court.id &&
                                  s.date === selectedDate &&
                                  s.hour === hr,
                              );
                              const isTaken = Boolean(lock);
                              const isChosen = isCourtSelected && selectedHours.includes(hr);
                              const rate = getHourlyRateForCourt(court, hr, selectedDate);

                              if (isTaken) {
                                return (
                                  <button
                                    key={hr}
                                    type="button"
                                    disabled
                                    className="p-2 rounded bg-surface-container-highest/70 text-secondary/70 text-xs font-semibold text-center cursor-not-allowed tabular-nums"
                                  >
                                    {String(hr).padStart(2, '0')}:00
                                    <span className="block text-[10px] font-normal">
                                      {lock?.status === 'maintenance' ? 'Maint.' : 'Terisi'}
                                    </span>
                                  </button>
                                );
                              }

                              return (
                                <button
                                  key={hr}
                                  type="button"
                                  onClick={() => handleToggleSlot(court.id, hr)}
                                  className={`p-2 rounded text-xs font-semibold text-center transition-all tabular-nums ${
                                    isChosen
                                      ? 'bg-primary-container text-on-primary-container font-bold ring-2 ring-primary shadow-md'
                                      : 'bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container'
                                  }`}
                                >
                                  {String(hr).padStart(2, '0')}:00
                                  <span
                                    className={`block text-[10px] font-semibold ${
                                      isChosen ? 'text-on-primary-container font-bold' : 'text-primary'
                                    }`}
                                  >
                                    {isChosen ? 'TERPILIH' : formatShortK(rate)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Assurance Cards */}
                  <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <ShieldCheck className="w-5 h-5 text-primary" />
                      <h3 className="font-display text-base font-bold text-on-surface">
                        Jaminan Booking ArenaFutsal
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-surface-container-low p-4 rounded-xl">
                        <div className="flex items-center gap-1.5 text-primary text-xs font-bold mb-1">
                          <Repeat className="w-4 h-4" /> Reschedule Gratis H-1
                        </div>
                        <p className="text-xs text-secondary leading-relaxed">
                          Lawan tanding berhalangan? Ubah jadwal maksimal 24 jam sebelum kick-off tanpa biaya tambahan.
                        </p>
                      </div>
                      <div className="bg-surface-container-low p-4 rounded-xl">
                        <div className="flex items-center gap-1.5 text-primary text-xs font-bold mb-1">
                          <ShieldCheck className="w-4 h-4" /> Slot Terkunci Otomatis
                        </div>
                        <p className="text-xs text-secondary leading-relaxed">
                          Sistem database real-time memastikan slot Anda aman dari double-booking.
                        </p>
                      </div>
                      <div className="bg-surface-container-low p-4 rounded-xl">
                        <div className="flex items-center gap-1.5 text-primary text-xs font-bold mb-1">
                          <MessageCircle className="w-4 h-4" /> Tiket WhatsApp Instan
                        </div>
                        <p className="text-xs text-secondary leading-relaxed">
                          E-invoice dan kode akses arena diterbitkan otomatis begitu pembayaran dikonfirmasi.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 4 Cols: Sticky Booking Summary & Checkout Drawer */}
                <div className="lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-4">
                  <div className="bg-surface-container-lowest rounded-xl shadow-md overflow-hidden">
                    <div className="bg-inverse-surface p-4 text-inverse-on-surface flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-5 h-5 text-primary-fixed" />
                        <h2 className="font-display text-base font-bold">Ringkasan Reservasi</h2>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-primary text-on-primary text-[11px] font-bold tabular-nums">
                        {sortedHours.length} JAM DIPILIH
                      </span>
                    </div>

                    <div className="p-5 flex flex-col gap-4">
                      {/* Pitch Details */}
                      <div className="bg-surface-container-low p-3.5 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-on-surface">
                            {selectedCourt?.name}
                          </span>
                          <Trophy className="w-4 h-4 text-primary shrink-0" />
                        </div>
                        <div className="text-xs text-secondary space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-outline" />
                            <span className="text-on-surface font-medium">
                              {formatIndonesianDate(selectedDate)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-outline" />
                            <span className="text-on-surface font-medium tabular-nums">
                              {sortedHours.map((h) => `${String(h).padStart(2, '0')}:00`).join(', ')}{' '}
                              WIB ({sortedHours.length} Jam)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-outline" />
                            <span className="text-on-surface font-medium">
                              ArenaFutsal Stadium, {selectedCourt?.code}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Add-on Extras */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-secondary uppercase tracking-wider block">
                          Peralatan &amp; Tambahan (Opsional)
                        </span>
                        {rentalAddons.slice(0, 2).map((addon) => (
                          <label
                            key={addon.id}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={addonIds.includes(addon.id)}
                                onChange={() => toggleAddon(addon.id)}
                                className="w-4 h-4 accent-primary rounded"
                              />
                              <span className="font-semibold text-on-surface">{addon.name}</span>
                            </div>
                            <span className="font-bold text-primary tabular-nums">
                              +{formatRupiah(addon.price)}
                            </span>
                          </label>
                        ))}
                      </div>

                      {/* Customer Form */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-secondary uppercase tracking-wider block">
                          Data Pemesan (Untuk Tiket WA)
                        </span>
                        <input
                          type="text"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Nama Tim / Komunitas"
                          className="w-full bg-surface-container px-3 py-2 rounded-lg text-xs text-on-surface focus:outline-none focus:bg-surface-container-highest"
                        />
                        <input
                          type="text"
                          value={picName}
                          onChange={(e) => setPicName(e.target.value)}
                          placeholder="Nama Lengkap PIC"
                          className="w-full bg-surface-container px-3 py-2 rounded-lg text-xs text-on-surface focus:outline-none focus:bg-surface-container-highest"
                        />
                        <div className="relative">
                          <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-secondary">
                            +62
                          </span>
                          <input
                            type="tel"
                            value={waNumber}
                            onChange={(e) => setWaNumber(e.target.value)}
                            placeholder="812-3456-7890"
                            className="w-full bg-surface-container pl-11 pr-3 py-2 rounded-lg text-xs text-on-surface tabular-nums focus:outline-none focus:bg-surface-container-highest"
                          />
                        </div>
                      </div>

                      {/* Price Breakdown */}
                      <div className="bg-surface-container-low p-3.5 rounded-xl space-y-1.5 text-xs">
                        <div className="flex justify-between text-secondary">
                          <span>Sewa Lapangan ({sortedHours.length} Jam)</span>
                          <span className="text-on-surface font-semibold tabular-nums">
                            {formatRupiah(pitchCost)}
                          </span>
                        </div>
                        <div className="flex justify-between text-secondary">
                          <span>Tambahan Peralatan</span>
                          <span className="text-on-surface font-semibold tabular-nums">
                            {formatRupiah(addonsCost)}
                          </span>
                        </div>
                        <div className="flex justify-between text-secondary">
                          <span>Air Mineral Galon</span>
                          <span className="text-primary font-bold">GRATIS</span>
                        </div>
                        <div className="h-px bg-outline-variant/50 my-1" />
                        <div className="flex justify-between font-display text-base font-extrabold text-on-surface">
                          <span>Total Biaya</span>
                          <span className="text-primary tabular-nums">
                            {formatRupiah(grandTotal)}
                          </span>
                        </div>
                      </div>

                      {/* Payment Mode */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-secondary uppercase tracking-wider block">
                          Opsi Pembayaran
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <label
                            className={`p-2.5 rounded-lg cursor-pointer transition-all ${
                              payType === 'dp'
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-surface-container text-on-surface'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-0.5 text-[11px] font-bold">
                              <span>Bayar DP 50%</span>
                              <input
                                type="radio"
                                name="portalPayType"
                                checked={payType === 'dp'}
                                onChange={() => setPayType('dp')}
                                className="accent-primary"
                              />
                            </div>
                            <div className="font-display text-sm font-bold tabular-nums">
                              {formatRupiah(dpAmount)}
                            </div>
                          </label>

                          <label
                            className={`p-2.5 rounded-lg cursor-pointer transition-all ${
                              payType === 'full'
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-surface-container text-on-surface'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-0.5 text-[11px] font-bold">
                              <span>Bayar Lunas</span>
                              <input
                                type="radio"
                                name="portalPayType"
                                checked={payType === 'full'}
                                onChange={() => setPayType('full')}
                                className="accent-primary"
                              />
                            </div>
                            <div className="font-display text-sm font-bold tabular-nums">
                              {formatRupiah(grandTotal)}
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Payment Channels */}
                      <div className="grid grid-cols-3 gap-2 text-center">
                        {(
                          [
                            { id: 'qris', label: 'QRIS Instan', sub: 'GoPay/OVO', icon: QrCode },
                            { id: 'bca', label: 'BCA VA', sub: 'Otomatis', icon: Landmark },
                            { id: 'mandiri', label: 'Mandiri/BRI', sub: 'Virtual Acc', icon: Wallet },
                          ] as const
                        ).map((ch) => {
                          const Icon = ch.icon;
                          const active = payChannel === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setPayChannel(ch.id)}
                              className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${
                                active
                                  ? 'bg-surface-container ring-2 ring-primary'
                                  : 'bg-surface-container hover:bg-surface-container-high'
                              }`}
                            >
                              <Icon
                                className={`w-5 h-5 ${active ? 'text-primary' : 'text-secondary'}`}
                              />
                              <span className="text-[11px] font-bold text-on-surface mt-1">
                                {ch.label}
                              </span>
                              <span className="text-[10px] text-secondary">{ch.sub}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setCheckoutOpen(true)}
                        className="w-full py-3 px-4 rounded-lg bg-primary hover:bg-on-primary-container text-on-primary font-display text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <span>
                          Lanjut ke Pembayaran ({payChannel.toUpperCase()})
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Sticky Mini Help Box */}
                  <div className="bg-surface-container-high rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Headphones className="w-6 h-6 text-primary shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-on-surface">
                          Butuh Bantuan Booking?
                        </div>
                        <div className="text-[11px] text-secondary">
                          Admin siap bantu (08:00 - 24:00 WIB)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHelpOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold shadow-xs hover:bg-surface transition-colors shrink-0"
                    >
                      Hubungi
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {customerSubTab === 'reservasi-saya' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-on-surface">
                  Reservasi Saya &amp; E-Tiket
                </h1>
                <p className="text-sm text-on-surface-variant">
                  Pantau status verifikasi DP, unduh struk akses, atau lakukan pembatalan sesuai kebijakan H-1.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomerSubTab('katalog')}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container hover:text-on-primary-container self-start"
              >
                + Booking Lapangan Lain
              </button>
            </div>

            {myReservations.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-10 text-center shadow-sm space-y-3">
                <Trophy className="w-10 h-10 text-primary mx-auto" />
                <h2 className="font-display text-lg font-bold">Belum Ada Reservasi Aktif</h2>
                <p className="text-sm text-on-surface-variant">
                  Pilih lapangan dan jam main di katalog untuk menerbitkan E-Tiket.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myReservations.map((b) => (
                  <div
                    key={b.id}
                    className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-primary">
                          {b.bookingCode}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            b.matchStatus === 'cancelled'
                              ? 'bg-error-container text-on-error-container'
                              : b.paymentStatus === 'paid'
                                ? 'bg-primary-fixed text-on-primary-fixed'
                                : 'bg-tertiary-fixed text-on-tertiary-fixed'
                          }`}
                        >
                          {b.matchStatus === 'cancelled'
                            ? 'Dibatalkan'
                            : b.paymentStatus === 'paid'
                              ? 'Lunas'
                              : b.paymentStatus === 'dp_verified'
                                ? 'DP Terverifikasi'
                                : 'Menunggu Verifikasi'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-on-surface">
                        {b.courtName}
                      </h3>
                      <div className="text-xs text-on-surface-variant tabular-nums">
                        {formatIndonesianDate(b.date)} · {String(b.startHour).padStart(2, '0')}:00
                        - {String(b.startHour + b.durationHours).padStart(2, '0')}:00 WIB
                      </div>
                      <div className="text-xs text-on-surface">
                        Tim: <strong>{b.teamName}</strong> · Total:{' '}
                        <strong className="text-primary tabular-nums">
                          {formatRupiah(b.totalAmount)}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/25">
                      <button
                        type="button"
                        onClick={() => setConfirmedTicket(b)}
                        className="flex-1 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-bold hover:bg-surface-container-high"
                      >
                        Lihat E-Tiket
                      </button>
                      {b.matchStatus !== 'cancelled' && b.matchStatus !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => void cancelBooking(b.id)}
                          className="px-3.5 py-2 rounded-lg bg-error-container text-on-error-container text-xs font-bold hover:bg-error hover:text-on-error"
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {customerSubTab === 'aturan' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-on-surface">
                Aturan Arena &amp; Fasilitas Stadion
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">
                Standar keselamatan, tata tertib pemakaian lapangan, dan fasilitas penunjang ArenaFutsal.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-primary font-display font-bold">
                  <Building2 className="w-5 h-5" /> Tata Tertib Lantai Arena
                </div>
                <ul className="text-xs text-on-surface-variant space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Wajib menggunakan sepatu futsal bersol datar (IC / Non-Marking) pada Lapangan Vinyl &amp; Interlock.</li>
                  <li>Dilarang membawa makanan, minuman berwarna, atau merokok di area dalam lapangan.</li>
                  <li>Harap tiba 15 menit sebelum jadwal kick-off untuk penukaran kunci loker.</li>
                </ul>
              </div>
              <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm space-y-2">
                <div className="flex items-center gap-2 text-primary font-display font-bold">
                  <CheckCircle2 className="w-5 h-5" /> Fasilitas Termasuk Dalam Sewa
                </div>
                <ul className="text-xs text-on-surface-variant space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Gratis 1 galon air mineral dingin untuk setiap pemesanan sesi lapangan.</li>
                  <li>Akses gratis ruang ganti, loker pribadi dengan kunci, dan shower air panas.</li>
                  <li>Kapasitas parkir mobil &amp; motor luas dengan pengawasan keamanan 24 jam.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-container-lowest py-6 border-t border-outline-variant/25 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BrandLogo className="w-6 h-6" />
            <span className="font-display text-sm font-bold text-on-surface">
              ArenaFutsal Indonesia
            </span>
          </div>
          <p className="text-xs text-on-surface-variant text-center sm:text-right">
            © 2026 ArenaFutsal Management · Standar Lapangan Futsal Internasional FIFA.
          </p>
        </div>
      </footer>

      {/* Interactive QRIS / VA Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-6 h-6 text-primary" />
                <h3 className="font-display text-lg font-bold text-on-surface">
                  Pembayaran {payChannel.toUpperCase()} Siap
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-1.5 rounded-full hover:bg-surface-container text-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-surface-container-low p-4 rounded-xl text-center flex flex-col items-center gap-1">
              <span className="text-[11px] text-secondary uppercase font-bold">
                Total yang harus dibayar
              </span>
              <span className="font-display text-3xl font-extrabold text-primary tabular-nums">
                {formatRupiah(dueNow)}
              </span>
              <span className="text-xs text-on-surface-variant">
                {payType === 'dp' ? 'Uang Muka (DP 50%)' : 'Pembayaran Lunas'} ·{' '}
                {selectedCourt?.name}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-4 bg-surface-container-lowest rounded-xl border border-surface-container">
              <div className="w-44 h-44 bg-surface-container flex items-center justify-center rounded-lg p-3">
                <QrCode className="w-36 h-36 text-on-surface" />
              </div>
              <div className="mt-3 text-xs text-secondary tabular-nums">
                Selesaikan pembayaran dalam{' '}
                <strong className="text-on-surface">
                  {mm}:{ss}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmMockPayment()}
              className="w-full py-3 rounded-lg bg-primary-container text-on-primary-container font-display text-sm font-bold shadow-sm hover:opacity-95 transition-opacity"
            >
              Simulasikan Pembayaran Berhasil
            </button>
            <p className="text-[11px] text-center text-secondary">
              Tiket akses otomatis diterbitkan untuk WhatsApp{' '}
              <strong className="text-on-surface">+62 {waNumber}</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-sm w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Pusat Bantuan ArenaFutsal</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Hubungi resepsionis arena di WhatsApp <strong>+62 811-2233-4455</strong> untuk pemesanan turnamen korporat atau reschedule jadwal mendadak.
            </p>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText('+62 811-2233-4455');
                showToast('Nomor WhatsApp Admin disalin ke clipboard.', 'info');
                setHelpOpen(false);
              }}
              className="w-full py-2 rounded-lg bg-primary text-on-primary text-xs font-bold"
            >
              Salin Nomor WhatsApp Admin
            </button>
          </div>
        </div>
      )}

      <ThermalReceiptModal booking={confirmedTicket} onClose={() => setConfirmedTicket(null)} />
    </div>
  );
}
