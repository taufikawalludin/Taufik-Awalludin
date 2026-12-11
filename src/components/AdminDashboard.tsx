import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  Hourglass,
  PieChart,
  PlusCircle,
  Printer,
  Radio,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import {
  formatIndonesianDate,
  formatRupiah,
  formatShortK,
  getHourlyRateForCourt,
} from '../data/seedData';
import type { Booking } from '../types/arena';
import { ThermalReceiptModal } from './BrandMark';

const TIMELINE_HOURS = Array.from({ length: 16 }, (_, idx) => 8 + idx); // 08:00 - 23:00

export function AdminDashboard() {
  const {
    courts,
    bookings,
    slots,
    selectedDate,
    searchQuery,
    showToast,
    createBooking,
    confirmBookingPayment,
    rejectBooking,
    settleBookingCashier,
    checkInBooking,
    extendBookingHour,
    addEquipmentToBooking,
  } = useArena();

  const [queueFilter, setQueueFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [sensorSyncing, setSensorSyncing] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [proofBooking, setProofBooking] = useState<Booking | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);

  // Live countdown tick (every 30s)
  const [tickMinute, setTickMinute] = useState(38);
  useEffect(() => {
    const id = window.setInterval(() => {
      setTickMinute((m) => (m > 1 ? m - 1 : 45));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  // Walk-in Modal State
  const [wiTeam, setWiTeam] = useState('');
  const [wiPhone, setWiPhone] = useState('');
  const [wiCourtId, setWiCourtId] = useState('crt_04');
  const [wiHour, setWiHour] = useState(19);
  const [wiDuration, setWiDuration] = useState(1);
  const [wiPayMethod, setWiPayMethod] = useState('Tunai Kasir (Lunas)');
  const [wiAddBibs, setWiAddBibs] = useState(false);
  const [wiAddBall, setWiAddBall] = useState(false);

  const todayBookings = useMemo(
    () => bookings.filter((b) => b.date === selectedDate && b.matchStatus !== 'cancelled'),
    [bookings, selectedDate],
  );

  const totalRevenueToday = useMemo(
    () => todayBookings.reduce((sum, b) => sum + b.paidAmount, 0),
    [todayBookings],
  );

  const bookedHoursToday = useMemo(
    () => todayBookings.reduce((sum, b) => sum + b.durationHours, 0),
    [todayBookings],
  );

  const totalCapacityHours = Math.max(1, courts.filter((c) => c.status === 'active').length * 16);
  const occupancyPct = Math.min(100, Math.round((bookedHoursToday / totalCapacityHours) * 1000) / 10);

  const activePlayingBookings = useMemo(
    () => todayBookings.filter((b) => b.matchStatus === 'playing'),
    [todayBookings],
  );

  const pendingVerificationBookings = useMemo(
    () => bookings.filter((b) => b.paymentStatus === 'pending_verification' && b.matchStatus !== 'cancelled'),
    [bookings],
  );

  const filteredQueueBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => b.matchStatus !== 'cancelled')
      .filter((b) => {
        if (queueFilter === 'pending') return b.paymentStatus === 'pending_verification' || b.paymentStatus === 'unpaid';
        if (queueFilter === 'paid') return b.paymentStatus === 'paid' || b.paymentStatus === 'dp_verified';
        return true;
      })
      .filter((b) => {
        if (!q) return true;
        return (
          b.bookingCode.toLowerCase().includes(q) ||
          b.teamName.toLowerCase().includes(q) ||
          b.picName.toLowerCase().includes(q) ||
          b.courtName.toLowerCase().includes(q)
        );
      });
  }, [bookings, queueFilter, searchQuery]);

  const wiCourt = courts.find((c) => c.id === wiCourtId) || courts[0];
  const wiEstimateTotal = useMemo(() => {
    if (!wiCourt) return 0;
    let total = 0;
    for (let i = 0; i < wiDuration; i++) {
      total += getHourlyRateForCourt(wiCourt, wiHour + i, selectedDate);
    }
    if (wiAddBibs) total += 20000;
    if (wiAddBall) total += 15000;
    return total;
  }, [selectedDate, wiAddBall, wiAddBibs, wiCourt, wiDuration, wiHour]);

  const handleOpenWalkIn = (courtId?: string, hour?: number) => {
    if (courtId) setWiCourtId(courtId);
    if (hour) setWiHour(hour);
    setWalkInOpen(true);
  };

  const handleSubmitWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wiCourt) return;
    const isDp = wiPayMethod.includes('DP 50%');
    const paidAmount = isDp ? Math.round(wiEstimateTotal / 2) : wiEstimateTotal;
    const addons: string[] = [];
    if (wiAddBibs) addons.push('Rompi (2 Tim)');
    if (wiAddBall) addons.push('Bola Tambahan');

    const created = await createBooking({
      courtId: wiCourt.id,
      date: selectedDate,
      startHour: wiHour,
      durationHours: wiDuration,
      teamName: wiTeam || 'Tim Walk-in Arena',
      picName: wiTeam || 'Tamu Loket',
      picPhone: wiPhone || '0812-0000-0000',
      addons,
      totalAmount: wiEstimateTotal,
      paidAmount,
      paymentType: isDp ? 'dp' : 'full',
      paymentMethod: wiPayMethod,
      paymentStatus: isDp ? 'dp_verified' : 'paid',
      recordedBy: 'Kasir Bambang',
    });

    setWalkInOpen(false);
    setWiTeam('');
    setWiPhone('');
    setWiAddBibs(false);
    setWiAddBall(false);
    if (created) {
      showToast(`Booking walk-in ${created.bookingCode} berhasil dicatat & slot dikunci.`, 'success');
      setReceiptBooking(created);
    }
  };

  const handleSyncSensors = () => {
    setSensorSyncing(true);
    window.setTimeout(() => {
      setSensorSyncing(false);
      showToast('Sensor lampu LED & akses pintu 4 lapangan tersinkronisasi.', 'success');
    }, 600);
  };

  return (
    <div className="flex flex-col w-full gap-6 max-w-[1440px] mx-auto">
      {/* Top Command & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-6 rounded-xl shadow-sm relative overflow-hidden">
        <div className="flex flex-col gap-1 z-10">
          <div className="flex items-center gap-2 text-primary text-xs font-bold tracking-wider">
            <Radio className="w-4 h-4" />
            <span>Pusat Kendali Live Arena · Shift Pagi–Malam</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Dashboard Operasional Lapangan
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Pantau utilisasi {courts.length} lapangan, status timer match aktif, dan kelola kasir reservasi walk-in secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap z-10">
          <button
            type="button"
            onClick={handleSyncSensors}
            className="inline-flex items-center gap-2 bg-surface-container-low hover:bg-surface-container text-on-surface px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${sensorSyncing ? 'animate-spin text-primary' : ''}`} />
            <span>{sensorSyncing ? 'Menyinkronkan...' : 'Sinkronisasi Sensor'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenWalkIn('crt_04', 19)}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container px-4 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all active:scale-95 whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Input Booking Manual / Walk-in</span>
          </button>
        </div>
      </div>

      {/* Executive Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Revenue */}
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-on-surface-variant">
              Total Pendapatan Hari Ini
            </span>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="font-display text-3xl font-extrabold text-on-surface tracking-tight tabular-nums">
              {formatRupiah(totalRevenueToday)}
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-primary">
                <TrendingUp className="w-3.5 h-3.5" /> +18%
              </span>
              <span className="text-on-surface-variant">vs kemarin (Rp 4.110.000)</span>
            </div>
          </div>
          <div className="mt-4 pt-1 flex items-end gap-1 h-6 w-full opacity-75">
            <div className="flex-1 bg-surface-container h-2 rounded-t" />
            <div className="flex-1 bg-surface-container h-3 rounded-t" />
            <div className="flex-1 bg-surface-container h-2.5 rounded-t" />
            <div className="flex-1 bg-surface-container-high h-4 rounded-t" />
            <div className="flex-1 bg-primary-container h-5 rounded-t" />
            <div className="flex-1 bg-primary h-6 rounded-t" />
          </div>
        </div>

        {/* Metric 2: Occupancy */}
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-on-surface-variant">
              Okupansi Lapangan Hari Ini
            </span>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-tertiary">
              <PieChart className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold text-on-surface tracking-tight tabular-nums">
                {occupancyPct}%
              </span>
              <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                {bookedHoursToday} / {totalCapacityHours} Jam
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden mt-3">
              <div
                className="bg-primary-container h-full rounded-full transition-all duration-300"
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant">
            <span className="tabular-nums">
              Sisa slot: {Math.max(0, totalCapacityHours - bookedHoursToday)} jam
            </span>
            <span className="text-primary font-bold">Prime Time Padat</span>
          </div>
        </div>

        {/* Metric 3: Active Playing Now */}
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-on-surface-variant">
              Booking Sedang Main
            </span>
            <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <Trophy className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-extrabold text-primary tracking-tight tabular-nums">
                {activePlayingBookings.length}
              </span>
              <span className="font-display text-base font-semibold text-on-surface">
                / {courts.length} Lapangan
              </span>
            </div>
            <div className="text-xs text-on-surface-variant mt-2">
              {activePlayingBookings.length > 0
                ? activePlayingBookings.map((b) => b.courtName.split(' - ')[0]).join(' · ')
                : 'Belum ada sesi aktif'}
            </div>
          </div>
          <div className="mt-4 text-xs text-on-surface-variant flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-primary" />
            <span>
              {Math.max(0, courts.length - activePlayingBookings.length)} Lapangan Standby / Maint.
            </span>
          </div>
        </div>

        {/* Metric 4: Waiting Verification */}
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-on-surface-variant">
              Menunggu Verifikasi DP
            </span>
            <div className="w-10 h-10 rounded-xl bg-error-container flex items-center justify-center text-on-error-container">
              <Hourglass className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold text-error tracking-tight tabular-nums">
                {pendingVerificationBookings.length}
              </span>
              <span className="text-xs font-semibold text-on-surface">Reservasi Baru</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-1.5">
              Mutasi QRIS Online &amp; Transfer Bank siap dikonfirmasi operator.
            </p>
          </div>
          <div className="mt-4">
            <a
              href="#tabel-verifikasi"
              onClick={() => setQueueFilter('pending')}
              className="text-xs text-primary hover:text-primary-container font-bold inline-flex items-center gap-1"
            >
              <span>Tinjau Bukti Bayar Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Live Court Status Monitor (4 Courts) */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-bold text-on-surface">
              Status Live Lapangan
            </h2>
            <span className="text-xs text-on-surface-variant">· Diperbarui real-time</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-primary-container" /> Aktif Bermain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-surface-dim" /> Standby / Siap Main
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-error-container" /> Maintenance
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {courts.map((court, idx) => {
            const liveBooking = todayBookings.find(
              (b) => b.courtId === court.id && b.matchStatus === 'playing',
            );
            const nextBooking = todayBookings
              .filter((b) => b.courtId === court.id && b.matchStatus === 'upcoming')
              .sort((a, b) => a.startHour - b.startHour)[0];

            const remainingMins = Math.max(8, tickMinute - idx * 7);

            return (
              <div
                key={court.id}
                className="bg-surface-container-lowest rounded-xl shadow-sm p-4 flex flex-col justify-between hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-2 pb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-bold text-on-surface truncate">
                        {court.name.split(' - ')[0]}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap ${
                          liveBooking
                            ? 'bg-primary-container text-on-primary-container'
                            : court.status === 'maintenance'
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-surface-container-high text-on-surface'
                        }`}
                      >
                        {liveBooking
                          ? 'MATCH ON'
                          : court.status === 'maintenance'
                            ? 'MAINT'
                            : 'STANDBY'}
                      </span>
                    </div>
                    <span className="text-xs text-on-surface-variant block truncate mt-0.5">
                      {court.floorLabel}
                    </span>
                  </div>
                  {liveBooking ? (
                    <Radio className="w-5 h-5 text-primary shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
                  )}
                </div>

                {liveBooking ? (
                  <>
                    <div className="bg-surface-container-low rounded-xl p-3 my-2 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-on-surface-variant tabular-nums">
                          SESI {String(liveBooking.startHour).padStart(2, '0')}:00 -{' '}
                          {String(liveBooking.startHour + liveBooking.durationHours).padStart(
                            2,
                            '0',
                          )}
                          :00
                        </span>
                        <span className="text-primary font-bold inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" /> {remainingMins}m tersisa
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-on-surface truncate">
                        {liveBooking.teamName}
                      </div>
                      <div className="flex items-center justify-between text-xs text-on-surface-variant">
                        <span className="truncate">PIC: {liveBooking.picName}</span>
                        <span className="text-primary font-bold tabular-nums shrink-0">
                          {liveBooking.paymentStatus === 'paid' ? 'Lunas ' : 'DP '}
                          {formatShortK(liveBooking.paidAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="truncate">
                        {nextBooking ? (
                          <>
                            Next: {String(nextBooking.startHour).padStart(2, '0')}:00 -{' '}
                            <strong className="text-on-surface">{nextBooking.teamName}</strong>
                          </>
                        ) : (
                          'Belum ada jadwal berikutnya'
                        )}
                      </span>
                      {nextBooking && (
                        <span className="text-[11px] font-bold text-secondary shrink-0 ml-2">
                          {nextBooking.paymentStatus === 'paid' ? 'Lunas' : 'DP 50%'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (nextBooking) {
                            void checkInBooking(nextBooking.id);
                          } else {
                            showToast(
                              `${liveBooking.teamName} sudah berstatus Check-in aktif.`,
                              'info',
                            );
                          }
                        }}
                        className="py-2 px-1 text-center rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[11px] font-bold transition-colors whitespace-nowrap"
                      >
                        Check-In
                      </button>
                      <button
                        type="button"
                        onClick={() => void extendBookingHour(liveBooking.id)}
                        className="py-2 px-1 text-center rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[11px] font-bold transition-colors whitespace-nowrap"
                      >
                        +1 Jam
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void addEquipmentToBooking(liveBooking.id, 'Rompi & Bola', 35000)
                        }
                        className="py-2 px-1 text-center rounded-lg bg-primary-fixed hover:bg-primary-fixed-dim text-on-primary-fixed text-[11px] font-bold transition-colors whitespace-nowrap"
                      >
                        + Rompi/Bola
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-surface-container-low rounded-xl p-4 my-2 flex flex-col gap-1 justify-center items-center text-center">
                      <Trophy className="w-7 h-7 text-primary mb-1" />
                      <span className="text-sm font-bold text-on-surface">
                        {court.status === 'maintenance' ? 'Dalam Maintenance' : 'Lapangan Kosong'}
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        {court.status === 'maintenance'
                          ? court.maintenanceNote || 'Perawatan jaring & lampu'
                          : 'Siap dipakai atau input reservasi walk-in'}
                      </span>
                    </div>

                    <div className="pt-1 flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="truncate">
                        {nextBooking ? (
                          <>
                            Next: {String(nextBooking.startHour).padStart(2, '0')}:00 -{' '}
                            <strong className="text-on-surface">{nextBooking.teamName}</strong>
                          </>
                        ) : (
                          'Slot tersedia sepanjang sore'
                        )}
                      </span>
                      {nextBooking && (
                        <span className="text-[11px] font-bold text-secondary shrink-0 ml-2">
                          {nextBooking.paymentStatus === 'paid' ? 'Lunas' : 'DP 50%'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => handleOpenWalkIn(court.id, 19)}
                        className="py-2 px-2 text-center rounded-lg bg-primary text-on-primary text-[11px] font-bold hover:bg-primary-container hover:text-on-primary-container transition-colors whitespace-nowrap"
                      >
                        + Isi Walk-in
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            `Pengecekan LED (${court.lightingSpec}) & jaring ${court.name.split(' - ')[0]}: Normal.`,
                            'info',
                          )
                        }
                        className="py-2 px-2 text-center rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[11px] font-bold transition-colors whitespace-nowrap"
                      >
                        Cek Lampu &amp; Jaring
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-time Daily Schedule Gantt/Timeline (08:00 - 23:00) */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-on-surface">
              Timeline Slot Harian (08:00 - 24:00)
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Visualisasi jadwal real-time {courts.length} lapangan ·{' '}
              {formatIndonesianDate(selectedDate)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-primary-fixed" /> Tersedia
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-primary" /> Terisi Lunas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-tertiary-fixed" /> Booking DP / Pending
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-surface-container-highest" /> Maint.
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[980px] flex flex-col gap-2">
            {/* Time Header */}
            <div className="grid grid-cols-[150px_repeat(16,1fr)] items-center text-center text-xs font-semibold text-on-surface-variant py-2 bg-surface-container-low rounded-lg tabular-nums">
              <div className="text-left pl-3 font-bold text-on-surface">Lapangan</div>
              {TIMELINE_HOURS.map((hr) => (
                <div
                  key={hr}
                  className={
                    hr === 19 ? 'bg-primary/15 text-primary font-bold py-0.5 rounded mx-0.5' : ''
                  }
                >
                  {String(hr).padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {/* Court Rows */}
            {courts.map((court) => (
              <div
                key={court.id}
                className="grid grid-cols-[150px_repeat(16,1fr)] items-center gap-1 text-center text-[11px]"
              >
                <div className="text-left font-semibold text-on-surface pl-3 truncate">
                  {court.name.split(' - ')[0]}
                </div>
                {TIMELINE_HOURS.map((hr) => {
                  const slot = slots.find(
                    (s) => s.courtId === court.id && s.date === selectedDate && s.hour === hr,
                  );
                  const linkedBooking = slot?.bookingId
                    ? bookings.find((b) => b.id === slot.bookingId)
                    : undefined;

                  if (slot?.status === 'maintenance') {
                    return (
                      <div
                        key={hr}
                        className="bg-surface-container-highest text-on-surface-variant py-2 rounded font-medium truncate px-1"
                        title="Pembersihan / Maintenance"
                      >
                        Maint.
                      </div>
                    );
                  }

                  if (linkedBooking) {
                    const isPlaying = linkedBooking.matchStatus === 'playing';
                    const isDpOrPending =
                      linkedBooking.paymentStatus === 'dp_verified' ||
                      linkedBooking.paymentStatus === 'pending_verification' ||
                      linkedBooking.paymentStatus === 'unpaid';

                    return (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => setReceiptBooking(linkedBooking)}
                        title={`${linkedBooking.teamName} (${linkedBooking.bookingCode})`}
                        className={`py-2 px-1 rounded truncate font-semibold transition-opacity hover:opacity-90 ${
                          isPlaying
                            ? 'bg-primary-container text-on-primary-container ring-2 ring-primary font-bold'
                            : isDpOrPending
                              ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                              : 'bg-primary text-on-primary'
                        }`}
                      >
                        {linkedBooking.teamName}
                      </button>
                    );
                  }

                  return (
                    <button
                      key={hr}
                      type="button"
                      onClick={() => handleOpenWalkIn(court.id, hr)}
                      title={`Klik untuk booking cepat ${court.name} jam ${hr}:00`}
                      className="bg-primary-fixed/40 hover:bg-primary-fixed text-on-primary-fixed py-2 rounded font-medium transition-colors"
                    >
                      -
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions & DP Verification Queue Table */}
      <div
        id="tabel-verifikasi"
        className="bg-surface-container-lowest rounded-xl shadow-sm p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-on-surface">
              Antrean Konfirmasi Reservasi &amp; Transaksi Terbaru
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">
              Tinjau mutasi pembayaran QRIS &amp; Transfer Bank sebelum kunci slot jadwal.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setQueueFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueFilter === 'all'
                  ? 'bg-inverse-surface text-inverse-on-surface'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              Semua ({bookings.filter((b) => b.matchStatus !== 'cancelled').length})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('pending')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueFilter === 'pending'
                  ? 'bg-error text-on-error'
                  : 'bg-error-container text-on-error-container hover:opacity-90'
              }`}
            >
              Perlu Verifikasi ({pendingVerificationBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('paid')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueFilter === 'paid'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              Lunas / DP OK
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-container-low text-xs font-bold text-on-surface tracking-wider">
              <tr>
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Pelanggan &amp; Tim</th>
                <th className="py-3 px-4">Lapangan &amp; Waktu</th>
                <th className="py-3 px-4">Nominal</th>
                <th className="py-3 px-4">Status Bayar</th>
                <th className="py-3 px-4">Bukti Mutasi</th>
                <th className="py-3 px-4 text-right">Aksi Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low text-on-surface">
              {filteredQueueBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-on-surface-variant">
                    Tidak ada transaksi yang sesuai filter atau pencarian.
                  </td>
                </tr>
              ) : (
                filteredQueueBookings.slice(0, 12).map((b) => {
                  const startLabel = `${String(b.startHour).padStart(2, '0')}:00`;
                  const endLabel = `${String(b.startHour + b.durationHours).padStart(2, '0')}:00`;
                  const remaining = Math.max(0, b.totalAmount - b.paidAmount);

                  return (
                    <tr key={b.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-primary whitespace-nowrap tabular-nums">
                        {b.bookingCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-on-surface">{b.picName}</div>
                        <div className="text-xs text-on-surface-variant">
                          {b.teamName} · {b.picPhone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-on-surface">
                          {b.courtName.split(' - ')[0]}
                        </div>
                        <div className="text-xs text-on-surface-variant tabular-nums">
                          {b.date === selectedDate ? 'Hari Ini' : b.date}, {startLabel} - {endLabel}{' '}
                          ({b.durationHours} Jam)
                        </div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="font-semibold text-on-surface">
                          {formatRupiah(b.paidAmount)}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {remaining > 0
                            ? `Sisa ${formatRupiah(remaining)} dari ${formatRupiah(b.totalAmount)}`
                            : 'Lunas 100%'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {b.paymentStatus === 'pending_verification' || b.paymentStatus === 'unpaid' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-error-container text-on-error-container font-bold">
                            <Hourglass className="w-3.5 h-3.5" />
                            {b.paymentStatus === 'unpaid' ? 'Belum Bayar' : b.paymentMethod}
                          </span>
                        ) : b.paymentStatus === 'dp_verified' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-tertiary-fixed text-on-tertiary-fixed font-bold">
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            DP Terverifikasi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-primary-fixed text-on-primary-fixed font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Lunas
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {b.paymentMethod.includes('Kasir') || b.paymentMethod.includes('Tunai') ? (
                          <span className="text-xs text-on-surface-variant font-medium">
                            {b.paymentMethod}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setProofBooking(b)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" /> Cek Bukti
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {b.paymentStatus === 'pending_verification' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void confirmBookingPayment(b.id)}
                              className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-bold transition-colors shadow-xs"
                            >
                              Konfirmasi
                            </button>
                            <button
                              type="button"
                              onClick={() => void rejectBooking(b.id)}
                              className="px-2.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error text-xs font-bold transition-colors"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : b.paymentStatus === 'dp_verified' || b.paymentStatus === 'unpaid' ? (
                          <button
                            type="button"
                            onClick={() => void settleBookingCashier(b.id)}
                            className="px-3 py-1.5 rounded bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim text-xs font-bold transition-colors"
                          >
                            Pelunasan Kasir
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReceiptBooking(b)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-xs font-semibold transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak Struk
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Manual Walk-in Booking */}
      {walkInOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-2xl w-full max-w-2xl p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-6 h-6 text-primary" />
                <div>
                  <h3 className="font-display text-lg font-bold text-on-surface">
                    Input Reservasi Manual / Walk-in
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Kasir loket operasional · Tiket cetak otomatis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWalkIn} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">Nama Pemesan / Tim</label>
                  <input
                    type="text"
                    required
                    value={wiTeam}
                    onChange={(e) => setWiTeam(e.target.value)}
                    placeholder="Contoh: Coach Budi / FC Sparta"
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">Nomor WhatsApp PIC</label>
                  <input
                    type="tel"
                    required
                    value={wiPhone}
                    onChange={(e) => setWiPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">Pilih Lapangan</label>
                  <select
                    value={wiCourtId}
                    onChange={(e) => setWiCourtId(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {courts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({formatRupiah(c.peakRate)}/jam)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface">Jam Mulai</label>
                    <select
                      value={wiHour}
                      onChange={(e) => setWiHour(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {TIMELINE_HOURS.map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, '0')}:00
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-on-surface">Durasi</label>
                    <select
                      value={wiDuration}
                      onChange={(e) => setWiDuration(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value={1}>1 Jam</option>
                      <option value={2}>2 Jam</option>
                      <option value={3}>3 Jam</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">Tipe Pembayaran</label>
                  <select
                    value={wiPayMethod}
                    onChange={(e) => setWiPayMethod(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option>Tunai Kasir (Lunas)</option>
                    <option>QRIS Statis Kasir (Lunas)</option>
                    <option>Debit BCA / Mandiri EDC</option>
                    <option>DP 50% Tunai</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">Tambahan Sewa Alat</label>
                  <div className="flex items-center gap-4 pt-2 text-sm text-on-surface">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wiAddBibs}
                        onChange={(e) => setWiAddBibs(e.target.checked)}
                        className="accent-primary w-4 h-4"
                      />
                      <span>Rompi (+20k)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wiAddBall}
                        onChange={(e) => setWiAddBall(e.target.checked)}
                        className="accent-primary w-4 h-4"
                      />
                      <span>Bola (+15k)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-surface-container-low rounded-xl flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface-variant">
                  Estimasi Total Tagihan Kasir:
                </span>
                <span className="font-display text-xl font-extrabold text-primary tabular-nums">
                  {formatRupiah(wiEstimateTotal)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setWalkInOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-sm font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container text-sm font-bold shadow-sm transition-colors"
                >
                  Cetak Tiket &amp; Konfirmasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Bukti Mutasi Pembayaran */}
      {proofBooking && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-primary" />
                <h3 className="font-display text-base font-bold text-on-surface">
                  Verifikasi Mutasi Pembayaran
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setProofBooking(null)}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Kode Booking</span>
                <span className="font-mono font-bold text-primary">{proofBooking.bookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Pengirim</span>
                <span className="font-semibold text-on-surface">{proofBooking.picName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Kanal Mutasi</span>
                <span className="font-semibold text-on-surface">{proofBooking.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Nominal Masuk</span>
                <span className="font-bold text-primary text-sm tabular-nums">
                  {formatRupiah(proofBooking.paidAmount)}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-outline-variant/40 text-on-surface-variant">
                Ref Transaksi: <span className="font-mono text-on-surface">TRX-QRIS-{proofBooking.id.toUpperCase()}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  void rejectBooking(proofBooking.id);
                  setProofBooking(null);
                }}
                className="px-3.5 py-2 rounded-lg bg-error-container text-on-error-container text-xs font-bold hover:bg-error hover:text-on-error transition-colors"
              >
                Tolak &amp; Lepas Slot
              </button>
              <button
                type="button"
                onClick={() => {
                  void confirmBookingPayment(proofBooking.id);
                  setProofBooking(null);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container hover:text-on-primary-container transition-colors"
              >
                Konfirmasi Sah &amp; Kunci Slot
              </button>
            </div>
          </div>
        </div>
      )}

      <ThermalReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
    </div>
  );
}
