import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  MessageSquare,
  PlusCircle,
  Printer,
  Receipt,
  Sparkles,
  Timer,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import {
  addDaysISO,
  formatIndonesianDate,
  formatRupiah,
  getHourlyRateForCourt,
  getTodayDateISO,
} from '../data/seedData';
import type { Booking } from '../types/arena';
import { ImageWithFallback, ThermalReceiptModal } from './BrandMark';

const MATRIX_HOURS = Array.from({ length: 17 }, (_, idx) => 7 + idx); // 07:00 - 23:00

export function ScheduleManager() {
  const {
    courts,
    bookings,
    slots,
    selectedDate,
    setSelectedDate,
    showToast,
    createBooking,
    checkInBooking,
    settleBookingCashier,
    cancelBooking,
  } = useArena();

  const [viewMode, setViewMode] = useState<'harian' | 'mingguan' | 'list'>('harian');
  const [courtFilter, setCourtFilter] = useState<string>('all');
  const [drawerOpen, setDrawerOpen] = useState(true);

  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickCourtId, setQuickCourtId] = useState('crt_01');
  const [quickHour, setQuickHour] = useState(7);
  const [quickDuration, setQuickDuration] = useState(1);
  const [quickTeam, setQuickTeam] = useState('');
  const [quickPic, setQuickPic] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickPayType, setQuickPayType] = useState<'lunas' | 'dp' | 'pending'>('lunas');
  const [quickAddRef, setQuickAddRef] = useState(false);
  const [quickAddBibs, setQuickAddBibs] = useState(false);
  const [quickAddWater, setQuickAddWater] = useState(false);

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);
  const [waPreview, setWaPreview] = useState<{ team: string; phone: string } | null>(null);

  const openQuickModal = (courtId: string, hour: number) => {
    setQuickCourtId(courtId);
    setQuickHour(hour);
    setQuickModalOpen(true);
  };

  // Keyboard shortcut F2
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        openQuickModal(courts[0]?.id || 'crt_01', 19);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [courts]);

  const visibleCourts = useMemo(() => {
    if (courtFilter === 'all') return courts;
    return courts.filter((c) => c.id === courtFilter);
  }, [courtFilter, courts]);

  const dateBookings = useMemo(
    () => bookings.filter((b) => b.date === selectedDate && b.matchStatus !== 'cancelled'),
    [bookings, selectedDate],
  );

  const totalHoursBooked = useMemo(
    () => dateBookings.reduce((sum, b) => sum + b.durationHours, 0),
    [dateBookings],
  );

  const estimatedOmset = useMemo(
    () => dateBookings.reduce((sum, b) => sum + b.totalAmount, 0),
    [dateBookings],
  );

  const quickCourt = courts.find((c) => c.id === quickCourtId) || courts[0];
  const quickTotal = useMemo(() => {
    if (!quickCourt) return 0;
    let total = 0;
    for (let i = 0; i < quickDuration; i++) {
      total += getHourlyRateForCourt(quickCourt, quickHour + i, selectedDate);
    }
    if (quickAddRef) total += 50000;
    if (quickAddBibs) total += 25000;
    if (quickAddWater) total += 20000;
    return total;
  }, [quickAddBibs, quickAddRef, quickAddWater, quickCourt, quickDuration, quickHour, selectedDate]);

  const handleSaveQuickBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCourt) return;
    const addons: string[] = [];
    if (quickAddRef) addons.push('Wasit');
    if (quickAddBibs) addons.push('1 Lusin Rompi');
    if (quickAddWater) addons.push('Air Galon');

    const paidAmount =
      quickPayType === 'lunas'
        ? quickTotal
        : quickPayType === 'dp'
          ? Math.round(quickTotal / 2)
          : 0;

    const created = await createBooking({
      courtId: quickCourt.id,
      date: selectedDate,
      startHour: quickHour,
      durationHours: quickDuration,
      teamName: quickTeam,
      picName: quickPic,
      picPhone: quickPhone,
      addons,
      totalAmount: quickTotal,
      paidAmount,
      paymentType: quickPayType === 'lunas' ? 'full' : quickPayType === 'dp' ? 'dp' : 'pending',
      paymentMethod:
        quickPayType === 'lunas'
          ? 'Lunas Tunai/QRIS'
          : quickPayType === 'dp'
            ? 'DP 50% Kasir'
            : 'Hold 30 Menit',
      paymentStatus:
        quickPayType === 'lunas' ? 'paid' : quickPayType === 'dp' ? 'dp_verified' : 'unpaid',
      recordedBy: 'Kasir Bambang',
    });

    setQuickModalOpen(false);
    setQuickTeam('');
    setQuickPic('');
    setQuickPhone('');
    setQuickAddRef(false);
    setQuickAddBibs(false);
    setQuickAddWater(false);
    if (created) {
      showToast(`Sukses! Booking "${created.teamName}" didaftarkan ke jadwal.`, 'success');
    }
  };

  const upcomingCheckIns = useMemo(
    () =>
      dateBookings
        .filter((b) => b.matchStatus === 'upcoming')
        .sort((a, b) => a.startHour - b.startHour)
        .slice(0, 4),
    [dateBookings],
  );

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(selectedDate, i - 1)),
    [selectedDate],
  );

  return (
    <div className="flex flex-col w-full max-w-[1440px] mx-auto gap-5">
      {/* Top Command & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-primary mb-1">
            <span>Operasional Arena</span>
            <span aria-hidden="true">·</span>
            <span className="text-secondary font-medium">Zona Waktu WIB (UTC+7)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Manajemen Reservasi &amp; Jadwal Lapangan
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap no-print">
          <button
            type="button"
            onClick={() => openQuickModal(courts[0]?.id || 'crt_01', 19)}
            className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container px-4 py-2.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Reservasi Baru (F2)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              showToast(
                `Mengirim ${upcomingCheckIns.length} pengingat WhatsApp ke PIC tim yang bermain hari ini.`,
                'info',
              )
            }
            className="inline-flex items-center gap-2 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low px-4 py-2.5 rounded-lg shadow-sm text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-primary" />
            <span>Kirim Reminder WA</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low px-4 py-2.5 rounded-lg shadow-sm text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-secondary" />
            <span>Cetak Jadwal</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-2 bg-surface-container-high text-on-surface hover:bg-surface-container px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>Ringkasan Harian</span>
          </button>
        </div>
      </div>

      {/* Operational Filter & Navigation Ribbon */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-4 flex flex-col gap-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Date Navigator + View Switch */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center bg-surface-container-low rounded-lg p-1">
              <button
                type="button"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
                className="p-1.5 rounded hover:bg-surface-container-lowest text-on-surface transition-colors"
                title="Hari Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 py-1 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="font-display text-sm sm:text-base font-bold text-on-surface whitespace-nowrap">
                  {formatIndonesianDate(selectedDate)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
                className="p-1.5 rounded hover:bg-surface-container-lowest text-on-surface transition-colors"
                title="Hari Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate(getTodayDateISO())}
              className="bg-surface-container-low text-primary hover:bg-primary hover:text-on-primary text-xs font-bold px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              Hari Ini
            </button>

            <div className="flex items-center bg-surface-container-low p-1 rounded-lg">
              {(
                [
                  { id: 'harian', label: 'Harian' },
                  { id: 'mingguan', label: 'Mingguan' },
                  { id: 'list', label: 'Timeline List' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === m.id
                      ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                      : 'text-secondary hover:text-on-surface'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Court Filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-secondary mr-1">Filter Lapangan:</span>
            <button
              type="button"
              onClick={() => setCourtFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                courtFilter === 'all'
                  ? 'bg-inverse-surface text-inverse-on-surface'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              Semua ({courts.length})
            </button>
            {courts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCourtFilter(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  courtFilter === c.id
                    ? 'bg-inverse-surface text-inverse-on-surface'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {c.name.split(' - ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Status Legend */}
        <div className="bg-surface-container-low/80 rounded-lg px-3.5 py-2 flex items-center justify-between flex-wrap gap-3 text-xs">
          <span className="font-bold text-secondary">Status Slot:</span>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-primary-container" /> Tersedia
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-inverse-surface" /> Booking Lunas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-600" /> DP Terverifikasi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-error" /> Sedang Main
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-200" /> Walk-in Pending
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-surface-container-highest" /> Maintenance
            </span>
          </div>
        </div>
      </div>

      {/* Primary Interactive Schedule Grid + Right Summary Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 items-start">
        <div
          className={`${
            drawerOpen ? 'xl:col-span-3' : 'xl:col-span-4'
          } flex flex-col bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden`}
        >
          {viewMode === 'harian' && (
            <>
              {/* Matrix Header */}
              <div className="overflow-x-auto">
                <div className="min-w-[740px]">
                  <div className="grid grid-cols-12 bg-surface-container-low text-on-surface border-b border-outline-variant/30">
                    <div className="col-span-2 p-3.5 flex flex-col justify-center">
                      <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                        Jam
                      </span>
                      <span className="text-xs font-semibold text-on-surface tabular-nums">
                        07:00 - 24:00
                      </span>
                    </div>
                    <div
                      className="col-span-10 grid gap-2 p-2"
                      style={{
                        gridTemplateColumns: `repeat(${visibleCourts.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {visibleCourts.map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg bg-surface-container-lowest flex flex-col"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-bold text-on-surface truncate">
                              {c.name.split(' - ')[0]}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed font-bold uppercase whitespace-nowrap">
                              {c.floorCategory}
                            </span>
                          </div>
                          <span className="text-[11px] text-secondary mt-0.5 tabular-nums">
                            {formatRupiah(c.regularRate)} / jam
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hour Rows */}
                  <div className="divide-y divide-surface-container-low max-h-[820px] overflow-y-auto">
                    {MATRIX_HOURS.map((hr) => {
                      const isNowHour = hr === 19;
                      const isPeak = hr >= 18 && hr <= 21;

                      return (
                        <div
                          key={hr}
                          className={`grid grid-cols-12 min-h-[76px] transition-colors ${
                            isNowHour ? 'bg-primary/5' : 'hover:bg-surface-container-low/25'
                          }`}
                        >
                          <div
                            className={`col-span-2 p-2 flex flex-col items-center justify-center font-bold tabular-nums ${
                              isNowHour
                                ? 'bg-primary-fixed/30 text-primary'
                                : 'bg-surface-container-low/40 text-secondary'
                            }`}
                          >
                            {isNowHour && (
                              <span className="text-[10px] font-extrabold text-primary tracking-wider">
                                SEKARANG
                              </span>
                            )}
                            <span className="text-sm">{String(hr).padStart(2, '0')}:00</span>
                            {isPeak && !isNowHour && (
                              <span className="text-[10px] text-primary font-bold">PEAK</span>
                            )}
                          </div>

                          <div
                            className="col-span-10 grid gap-2 p-2"
                            style={{
                              gridTemplateColumns: `repeat(${visibleCourts.length}, minmax(0, 1fr))`,
                            }}
                          >
                            {visibleCourts.map((court) => {
                              const slot = slots.find(
                                (s) =>
                                  s.courtId === court.id &&
                                  s.date === selectedDate &&
                                  s.hour === hr,
                              );
                              const linkedBooking = slot?.bookingId
                                ? bookings.find((b) => b.id === slot.bookingId)
                                : undefined;

                              if (slot?.status === 'maintenance' || court.status === 'maintenance') {
                                return (
                                  <div
                                    key={court.id}
                                    className="h-full rounded-lg bg-surface-container-high p-2 flex flex-col justify-center"
                                  >
                                    <div className="flex items-center gap-1 text-secondary text-xs font-semibold">
                                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate">Steril / Maint.</span>
                                    </div>
                                    <span className="text-[10px] text-secondary truncate">
                                      Perawatan Lapangan
                                    </span>
                                  </div>
                                );
                              }

                              if (linkedBooking) {
                                const isPlaying = linkedBooking.matchStatus === 'playing';
                                const isDp = linkedBooking.paymentStatus === 'dp_verified';
                                const isPending =
                                  linkedBooking.paymentStatus === 'pending_verification' ||
                                  linkedBooking.paymentStatus === 'unpaid';

                                const cardClass = isPlaying
                                  ? 'bg-error text-on-error'
                                  : isDp
                                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                                    : isPending
                                      ? 'bg-amber-100 text-amber-950 hover:bg-amber-200'
                                      : 'bg-inverse-surface text-inverse-on-surface hover:opacity-95';

                                const badgeLabel = isPlaying
                                  ? 'MAIN'
                                  : isDp
                                    ? 'DP 50%'
                                    : isPending
                                      ? 'PENDING'
                                      : 'LUNAS';

                                return (
                                  <button
                                    key={court.id}
                                    type="button"
                                    onClick={() => setDetailBooking(linkedBooking)}
                                    className={`h-full rounded-lg p-2 shadow-xs flex flex-col justify-between text-left transition-all ${cardClass}`}
                                  >
                                    <div className="flex items-center justify-between gap-1 w-full">
                                      <span className="text-xs font-bold truncate">
                                        {linkedBooking.teamName}
                                      </span>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 font-bold shrink-0">
                                        {badgeLabel}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] opacity-90 w-full mt-1">
                                      <span className="truncate">{linkedBooking.picName}</span>
                                      <span className="tabular-nums shrink-0">
                                        {linkedBooking.durationHours}j
                                      </span>
                                    </div>
                                  </button>
                                );
                              }

                              const rate = getHourlyRateForCourt(court, hr, selectedDate);
                              return (
                                <button
                                  key={court.id}
                                  type="button"
                                  onClick={() => openQuickModal(court.id, hr)}
                                  className="h-full rounded-lg bg-surface-container-low/60 hover:bg-primary-fixed/40 p-2 text-left flex flex-col justify-between transition-all group"
                                >
                                  <span className="text-[11px] text-secondary group-hover:text-primary font-medium">
                                    {hr >= 23 ? 'Late Night Promo' : 'Slot Tersedia'}
                                  </span>
                                  <div className="flex items-center justify-between w-full">
                                    <span className="text-[11px] font-semibold text-on-surface tabular-nums">
                                      {formatRupiah(rate)}
                                    </span>
                                    <span className="text-[11px] text-primary font-bold opacity-0 group-hover:opacity-100">
                                      + Booking
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {viewMode === 'mingguan' && (
            <div className="p-5 overflow-x-auto">
              <div className="min-w-[700px] space-y-3">
                <div className="grid grid-cols-8 gap-2 text-xs font-bold text-secondary pb-2 border-b border-outline-variant/30">
                  <div>Lapangan</div>
                  {weekDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d);
                        setViewMode('harian');
                      }}
                      className={`text-center py-1.5 rounded-lg transition-colors ${
                        d === selectedDate
                          ? 'bg-primary text-on-primary'
                          : 'hover:bg-surface-container-low text-on-surface'
                      }`}
                    >
                      {d.slice(5)}
                    </button>
                  ))}
                </div>
                {visibleCourts.map((c) => (
                  <div key={c.id} className="grid grid-cols-8 gap-2 items-center text-xs">
                    <div className="font-bold text-on-surface truncate">
                      {c.name.split(' - ')[0]}
                    </div>
                    {weekDates.map((d) => {
                      const count = bookings
                        .filter(
                          (b) =>
                            b.courtId === c.id && b.date === d && b.matchStatus !== 'cancelled',
                        )
                        .reduce((s, b) => s + b.durationHours, 0);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setSelectedDate(d);
                            setViewMode('harian');
                          }}
                          className={`p-2.5 rounded-lg text-center tabular-nums font-semibold transition-colors ${
                            count > 0
                              ? 'bg-primary-fixed/50 text-on-primary-fixed hover:bg-primary-fixed'
                              : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                          }`}
                        >
                          {count} Jam
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {viewMode === 'list' && (
            <div className="p-5 divide-y divide-surface-container-low">
              {dateBookings.length === 0 ? (
                <div className="py-12 text-center text-sm text-on-surface-variant">
                  Belum ada reservasi terjadwal untuk tanggal ini.
                </div>
              ) : (
                dateBookings
                  .slice()
                  .sort((a, b) => a.startHour - b.startHour)
                  .map((b) => (
                    <div
                      key={b.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-4">
                        <div className="px-3 py-1.5 rounded-lg bg-surface-container-low font-mono text-xs font-bold text-primary tabular-nums">
                          {String(b.startHour).padStart(2, '0')}:00 -{' '}
                          {String(b.startHour + b.durationHours).padStart(2, '0')}:00
                        </div>
                        <div>
                          <div className="font-bold text-sm text-on-surface">{b.teamName}</div>
                          <div className="text-xs text-on-surface-variant">
                            {b.courtName} · PIC: {b.picName} ({b.picPhone})
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-primary tabular-nums">
                          {formatRupiah(b.totalAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailBooking(b)}
                          className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>

        {/* Right Side Panel: Daily Summary & Check-in Checklist */}
        {drawerOpen && (
          <div className="xl:col-span-1 flex flex-col gap-5">
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold text-on-surface">
                  Ringkasan Hari Ini
                </span>
                <span className="text-xs font-bold text-primary">Live Data</span>
              </div>

              <div className="bg-surface-container-low p-3.5 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-secondary block">Total Jam Tersewa</span>
                  <span className="font-display text-2xl font-extrabold text-on-surface tabular-nums">
                    {totalHoursBooked} <span className="text-sm font-semibold text-secondary">Jam</span>
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary-container/20 flex items-center justify-center text-primary">
                  <Timer className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-surface-container-low p-3.5 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-secondary block">Estimasi Omset</span>
                  <span className="font-display text-lg font-extrabold text-primary tabular-nums">
                    {formatRupiah(estimatedOmset)}
                  </span>
                  <span className="text-[11px] text-secondary block">
                    Termasuk DP &amp; Sewa Alat
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>

              {/* Mini CCTV Pitch Preview */}
              <div className="relative rounded-xl overflow-hidden h-36 shadow-xs">
                <ImageWithFallback
                  src="/src/assets/images/court_vinyl_pro_1796988022272.jpg"
                  alt="CCTV Pitch 1 - Vinyl Pro"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/90 via-inverse-surface/30 to-transparent p-3 flex flex-col justify-end">
                  <div className="flex items-center justify-between text-white text-xs">
                    <span className="font-bold">CCTV Pitch 1 · Vinyl</span>
                    <span className="text-primary-fixed font-semibold">Kondisi Bersih</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Upcoming Check-In Checklist */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-primary" />
                  <span className="font-display text-base font-bold text-on-surface">
                    Jadwal Check-in
                  </span>
                </div>
                <span className="text-xs font-bold text-secondary tabular-nums">
                  {upcomingCheckIns.length} Antrean
                </span>
              </div>

              {upcomingCheckIns.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-4 text-center">
                  Semua tim terjadwal sudah melakukan check-in.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingCheckIns.map((b) => {
                    const remaining = Math.max(0, b.totalAmount - b.paidAmount);
                    const needsSettle = remaining > 0;
                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl flex flex-col gap-2 ${
                          needsSettle ? 'bg-amber-50' : 'bg-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-on-surface truncate">
                            {b.teamName}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-inverse-surface text-inverse-on-surface tabular-nums shrink-0">
                            {String(b.startHour).padStart(2, '0')}:00 WIB
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-on-surface-variant">
                          <span>
                            {b.courtName.split(' - ')[0]} · {b.durationHours} Jam
                          </span>
                          <span
                            className={`font-bold tabular-nums ${
                              needsSettle ? 'text-error' : 'text-primary'
                            }`}
                          >
                            {needsSettle ? `Sisa ${formatRupiah(remaining)}` : 'Lunas'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              needsSettle
                                ? void settleBookingCashier(b.id)
                                : void checkInBooking(b.id)
                            }
                            className={`flex-1 py-1.5 rounded text-xs font-bold transition-colors ${
                              needsSettle
                                ? 'bg-amber-600 text-white hover:bg-amber-700'
                                : 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container'
                            }`}
                          >
                            {needsSettle ? 'Pelunasan Kasir' : 'Proses Check-in'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setWaPreview({ team: b.teamName, phone: b.picPhone })}
                            className="p-1.5 rounded bg-surface-container text-primary hover:bg-primary-fixed transition-colors"
                            title="Pesan WhatsApp PIC"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal: Fast Walk-in / Telepon Reservation */}
      {quickModalOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-surface-container-low p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary">
                  <CircleDot className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-on-surface">
                    Reservasi Cepat Operator
                  </div>
                  <div className="text-xs text-secondary">
                    Walk-in, WhatsApp, atau Telepon Masuk
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickModalOpen(false)}
                className="p-1 rounded-lg text-secondary hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickBooking} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 bg-surface-container-low p-3 rounded-lg">
                <div>
                  <span className="text-[11px] text-secondary block">Lapangan Terpilih</span>
                  <select
                    value={quickCourtId}
                    onChange={(e) => setQuickCourtId(e.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none mt-0.5"
                  >
                    {courts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.split(' - ')[0]} ({c.floorCategory})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="text-[11px] text-secondary block">Waktu Sewa</span>
                  <select
                    value={quickHour}
                    onChange={(e) => setQuickHour(Number(e.target.value))}
                    className="w-full bg-transparent text-xs font-bold text-primary focus:outline-none mt-0.5 tabular-nums"
                  >
                    {MATRIX_HOURS.map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00 - {String(h + quickDuration).padStart(2, '0')}
                        :00 WIB
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">
                    Nama Tim / Komunitas
                  </label>
                  <input
                    type="text"
                    required
                    value={quickTeam}
                    onChange={(e) => setQuickTeam(e.target.value)}
                    placeholder="Contoh: Real Andalas FC"
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">
                    Nama PIC / Penyewa
                  </label>
                  <input
                    type="text"
                    required
                    value={quickPic}
                    onChange={(e) => setQuickPic(e.target.value)}
                    placeholder="Contoh: Bpk. Gunawan"
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">No. WhatsApp PIC</label>
                  <input
                    type="tel"
                    required
                    value={quickPhone}
                    onChange={(e) => setQuickPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Durasi Bermain</label>
                  <select
                    value={quickDuration}
                    onChange={(e) => setQuickDuration(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value={1}>1 Jam (Standar)</option>
                    <option value={2}>2 Jam (Sparring)</option>
                    <option value={3}>3 Jam (Mini Turnamen)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1.5">
                  Tambahan Layanan (Opsional)
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-surface-container-low cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quickAddRef}
                      onChange={(e) => setQuickAddRef(e.target.checked)}
                      className="accent-primary"
                    />
                    <span>Wasit (+50k)</span>
                  </label>
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-surface-container-low cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quickAddBibs}
                      onChange={(e) => setQuickAddBibs(e.target.checked)}
                      className="accent-primary"
                    />
                    <span>Rompi (+25k)</span>
                  </label>
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-surface-container-low cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quickAddWater}
                      onChange={(e) => setQuickAddWater(e.target.checked)}
                      className="accent-primary"
                    />
                    <span>Galon (+20k)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1.5">
                  Status Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs text-center">
                  {(
                    [
                      { id: 'lunas', title: 'Lunas Tunai/QRIS', sub: '100% Bayar' },
                      { id: 'dp', title: 'DP 50%', sub: 'Sisa di Lokasi' },
                      { id: 'pending', title: 'Hold / Pending', sub: 'Batas 30 Menit' },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.id}
                      className={`p-2 rounded-lg cursor-pointer transition-colors border ${
                        quickPayType === opt.id
                          ? 'bg-primary-fixed/40 border-primary text-on-surface'
                          : 'bg-surface-container-low border-transparent text-on-surface'
                      }`}
                    >
                      <input
                        type="radio"
                        name="quickPayType"
                        checked={quickPayType === opt.id}
                        onChange={() => setQuickPayType(opt.id)}
                        className="sr-only"
                      />
                      <div className="font-bold">{opt.title}</div>
                      <div className="text-[10px] text-secondary">{opt.sub}</div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-outline-variant/30">
                <div>
                  <span className="text-xs text-secondary block">Total Tagihan:</span>
                  <span className="font-display text-lg font-extrabold text-primary tabular-nums">
                    {formatRupiah(quickTotal)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container hover:text-on-primary-container shadow-sm"
                  >
                    Konfirmasi &amp; Simpan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Detail Booking */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-inverse-surface text-inverse-on-surface p-4 flex items-center justify-between">
              <div>
                <div className="font-display text-base font-bold font-mono">
                  {detailBooking.bookingCode}
                </div>
                <div className="text-xs text-secondary-fixed">Detail Reservasi Operasional</div>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <div className="text-xs font-bold text-secondary">Penyewa &amp; Tim</div>
                <div className="font-display text-lg font-bold text-on-surface">
                  {detailBooking.teamName}
                </div>
                <div className="text-xs text-secondary">
                  {detailBooking.picName} ({detailBooking.picPhone})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-surface-container-low p-3 rounded-lg text-xs">
                <div>
                  <span className="text-secondary block">Lapangan</span>
                  <span className="font-bold text-on-surface">{detailBooking.courtName}</span>
                </div>
                <div>
                  <span className="text-secondary block">Jadwal Main</span>
                  <span className="font-bold text-primary tabular-nums">
                    {String(detailBooking.startHour).padStart(2, '0')}:00 -{' '}
                    {String(detailBooking.startHour + detailBooking.durationHours).padStart(2, '0')}
                    :00
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-surface-container-low p-3 rounded-lg text-xs">
                <div>
                  <span className="text-secondary block">Status Transaksi</span>
                  <span className="font-bold text-primary">{detailBooking.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-secondary block">Total Tagihan</span>
                  <span className="font-bold text-on-surface tabular-nums">
                    {formatRupiah(detailBooking.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setReceiptBooking(detailBooking);
                    setDetailBooking(null);
                  }}
                  className="flex-1 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-bold hover:bg-surface-container-high inline-flex items-center justify-center gap-1.5"
                >
                  <Receipt className="w-4 h-4" />
                  Cetak Struk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void cancelBooking(detailBooking.id);
                    setDetailBooking(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-error-container text-on-error-container text-xs font-bold hover:bg-error hover:text-on-error inline-flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" />
                  Batalkan Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: WhatsApp Reminder Template */}
      {waPreview && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <h3 className="font-display text-base font-bold text-on-surface">
                  Kirim Pesan WhatsApp PIC
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWaPreview(null)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-surface-container-low rounded-xl p-3.5 text-xs text-on-surface leading-relaxed">
              Halo Tim <strong>{waPreview.team}</strong> ({waPreview.phone}), kami mengingatkan jadwal tanding Anda hari ini di ArenaFutsal Stadium. Harap hadir 15 menit sebelum kick-off untuk check-in loker.
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaPreview(null)}
                className="px-3.5 py-2 rounded-lg bg-surface-container text-xs font-semibold"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(
                    `Halo Tim ${waPreview.team}, pengingat jadwal tanding Anda hari ini di ArenaFutsal Stadium.`,
                  );
                  showToast(`Pesan pengingat untuk ${waPreview.team} disalin & dikirim.`, 'success');
                  setWaPreview(null);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container hover:text-on-primary-container"
              >
                Salin &amp; Kirim Notifikasi
              </button>
            </div>
          </div>
        </div>
      )}

      <ThermalReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
    </div>
  );
}
