import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  History,
  Info,
  Lightbulb,
  Maximize2,
  Moon,
  Package,
  Plus,
  PlusCircle,
  Save,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  Sun,
  TrendingUp,
  Trophy,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { formatRupiah } from '../data/seedData';
import type { Court, FloorCategory, PricingRule, RentalAddon } from '../types/arena';
import { ImageWithFallback } from './BrandMark';

export function MasterDataManager() {
  const {
    courts,
    pricingRules,
    rentalAddons,
    bookingSettings,
    auditLogs,
    bookings,
    showToast,
    toggleCourtStatus,
    upsertCourt,
    upsertPricingRule,
    upsertRentalAddon,
    updateBookingSettings,
  } = useArena();

  const [floorFilter, setFloorFilter] = useState<'all' | FloorCategory>('all');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Court Add/Edit Modal
  const [courtModalOpen, setCourtModalOpen] = useState(false);
  const [editingCourtId, setEditingCourtId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cFloorCat, setCFloorCat] = useState<FloorCategory>('vinyl');
  const [cDimensions, setCDimensions] = useState('25m x 15m');
  const [cRegularRate, setCRegularRate] = useState(180000);
  const [cPeakRate, setCPeakRate] = useState(250000);
  const [cLighting, setCLighting] = useState('500 Lux LED');
  const [cActive, setCActive] = useState(true);

  // Pricing Rule Edit Modal
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [ruleTimeRange, setRuleTimeRange] = useState('');
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleBaseRate, setRuleBaseRate] = useState(0);

  // Addon Add/Edit Modal
  const [addonModalOpen, setAddonModalOpen] = useState(false);
  const [editingAddonId, setEditingAddonId] = useState<string | null>(null);
  const [aName, setAName] = useState('');
  const [aSubtitle, setASubtitle] = useState('');
  const [aPrice, setAPrice] = useState(20000);
  const [aUnit, setAUnit] = useState('/ match');
  const [aBadge, setABadge] = useState('Tersedia');

  // Booking Policy Local Form State
  const [dpPolicy, setDpPolicy] = useState<'dp50' | 'full100'>(bookingSettings.minDpPolicy);
  const [holdMinutes, setHoldMinutes] = useState<number>(bookingSettings.holdMinutes);
  const [rescheduleRule, setRescheduleRule] = useState<string>(bookingSettings.rescheduleRule);

  // History & Audit Modals
  const [historyCourt, setHistoryCourt] = useState<Court | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);

  const filteredCourts = useMemo(() => {
    if (floorFilter === 'all') return courts;
    return courts.filter((c) => c.floorCategory === floorFilter);
  }, [courts, floorFilter]);

  const activeCount = courts.filter((c) => c.status === 'active').length;
  const maintCount = courts.filter((c) => c.status === 'maintenance').length;
  const avgPeakK = Math.round(
    courts.reduce((sum, c) => sum + c.peakRate, 0) / Math.max(1, courts.length) / 1000,
  );
  const operationalPct = Math.round((activeCount / Math.max(1, courts.length)) * 100);

  const openNewCourtModal = () => {
    setEditingCourtId(null);
    setCName('');
    setCFloorCat('vinyl');
    setCDimensions('25m x 15m');
    setCRegularRate(180000);
    setCPeakRate(250000);
    setCLighting('500 Lux LED');
    setCActive(true);
    setCourtModalOpen(true);
  };

  const openEditCourtModal = (court: Court) => {
    setEditingCourtId(court.id);
    setCName(court.name);
    setCFloorCat(court.floorCategory);
    setCDimensions(court.dimensions);
    setCRegularRate(court.regularRate);
    setCPeakRate(court.peakRate);
    setCLighting(court.lightingSpec);
    setCActive(court.status === 'active');
    setCourtModalOpen(true);
  };

  const handleSaveCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingCourtId ? courts.find((c) => c.id === editingCourtId) : undefined;
    const nextNum = courts.length + 1;
    const id = existing?.id || `crt_0${nextNum}_${Date.now().toString(36).slice(-3)}`;
    const code = existing?.code || `CRT-0${nextNum}`;
    const floorLabel =
      cFloorCat === 'vinyl'
        ? 'Vinyl Taraflex Standar FIFA'
        : cFloorCat === 'rumput'
          ? 'Rumput Sintetis Monofilament'
          : 'Modular Interlock Polypropylene';

    await upsertCourt({
      id,
      code,
      name: cName.trim(),
      floorCategory: cFloorCat,
      floorLabel,
      dimensions: cDimensions.trim(),
      lightingSpec: cLighting.trim(),
      conditionLabel: cActive ? 'Sangat Baik' : 'Maintenance',
      regularRate: Number(cRegularRate),
      peakRate: Number(cPeakRate),
      weekendSurcharge: existing?.weekendSurcharge ?? 25000,
      status: cActive ? 'active' : 'maintenance',
      maintenanceNote: cActive ? '' : 'Maintenance Terjadwal',
      maintenanceEta: cActive ? '' : 'Estimasi selesai hari ini',
      rating: existing?.rating ?? 4.8,
      reviewCount: existing?.reviewCount ?? 12,
      facilities: existing?.facilities ?? ['Locker Room', 'Free 1 Galon Mineral'],
      imageUrl:
        existing?.imageUrl ||
        (cFloorCat === 'rumput'
          ? '/src/assets/images/court_synthetic_turf_1796988022121.jpg'
          : cFloorCat === 'interlock'
            ? '/src/assets/images/court_interlock_modular_1796988022512.jpg'
            : '/src/assets/images/court_vinyl_pro_1796988022272.jpg'),
    });
    setCourtModalOpen(false);
  };

  const handleOpenEditRule = (rule: PricingRule) => {
    setEditingRule(rule);
    setRuleTimeRange(rule.timeRange);
    setRuleLabel(rule.ruleLabel);
    setRuleBaseRate(rule.baselineRate);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    await upsertPricingRule({
      ...editingRule,
      timeRange: ruleTimeRange,
      ruleLabel,
      baselineRate: Number(ruleBaseRate),
    });
    setEditingRule(null);
  };

  const openNewAddonModal = () => {
    setEditingAddonId(null);
    setAName('');
    setASubtitle('');
    setAPrice(25000);
    setAUnit('/ match');
    setABadge('Tersedia');
    setAddonModalOpen(true);
  };

  const openEditAddonModal = (addon: RentalAddon) => {
    setEditingAddonId(addon.id);
    setAName(addon.name);
    setASubtitle(addon.subtitle);
    setAPrice(addon.price);
    setAUnit(addon.unitLabel);
    setABadge(addon.badgeLabel);
    setAddonModalOpen(true);
  };

  const handleSaveAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingAddonId
      ? rentalAddons.find((a) => a.id === editingAddonId)
      : undefined;
    await upsertRentalAddon({
      id: existing?.id || `addon_${Date.now().toString(36)}`,
      name: aName.trim(),
      subtitle: aSubtitle.trim(),
      badgeLabel: aBadge.trim(),
      price: Number(aPrice),
      unitLabel: aUnit.trim(),
      footerLabel: existing?.footerLabel || 'Ready In-Stock Sewa',
      iconName: existing?.iconName || 'Package',
      isAvailable: true,
    });
    setAddonModalOpen(false);
  };

  const handleExportCsv = () => {
    const header = ['Kode', 'Nama Lapangan', 'Jenis Lantai', 'Dimensi', 'Tarif Reguler', 'Tarif Peak', 'Status'];
    const rows = courts.map((c) => [
      c.code,
      `"${c.name}"`,
      c.floorCategory,
      c.dimensions,
      String(c.regularRate),
      String(c.peakRate),
      c.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'master-data-lapangan-arenafutsal.csv';
    link.click();
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    showToast('File CSV Master Data Lapangan berhasil diunduh.', 'success');
  };

  return (
    <div className="flex flex-col w-full max-w-[1440px] mx-auto gap-6">
      {/* Top Bar / Management Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-primary text-xs font-bold tracking-wider">
            <Sliders className="w-4 h-4" />
            <span>Konfigurasi Fasilitas &amp; Harga</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Master Data Lapangan &amp; Tarif
          </h1>
          <p className="text-sm text-on-surface-variant max-w-2xl">
            Kelola spesifikasi teknis lapangan, matriks tarif jam operasional dinamis, kebijakan booking, dan katalog sewa perlengkapan matchday.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap no-print">
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 bg-surface-container-low hover:bg-surface-container text-on-surface text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-xs whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Data</span>
            </button>
            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 p-1.5 z-30">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full text-left px-3 py-2 text-on-surface hover:bg-surface-container-low rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-primary" /> Ekspor CSV (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    window.print();
                  }}
                  className="w-full text-left px-3 py-2 text-on-surface hover:bg-surface-container-low rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-error" /> Cetak / PDF
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openNewCourtModal}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container text-sm font-bold px-4 py-2.5 rounded-xl transition-all shadow-md whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tambah Lapangan Baru</span>
          </button>
        </div>
      </div>

      {/* Operational Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Total Kapasitas Arena</span>
            <div className="font-display text-3xl font-extrabold text-on-surface mt-1 tabular-nums">
              {courts.length} <span className="text-sm font-medium text-on-surface-variant">Pitches</span>
            </div>
            <span className="text-xs text-primary font-semibold mt-1.5 block tabular-nums">
              {activeCount} Aktif Komersial
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Rata-rata Tarif Peak Hour</span>
            <div className="font-display text-3xl font-extrabold text-on-surface mt-1 tabular-nums">
              {avgPeakK}
              <span className="text-sm font-medium text-on-surface-variant">k/jam</span>
            </div>
            <span className="text-xs text-tertiary font-semibold mt-1.5 inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Termasuk Surcharge Weekend
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-tertiary">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Status Lapangan</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-display text-3xl font-extrabold text-primary tabular-nums">
                {operationalPct}%
              </span>
              <span className="text-xs text-on-surface-variant">Operasional</span>
            </div>
            <span className="text-xs text-error font-semibold mt-1.5 block tabular-nums">
              {maintCount} Dalam Perawatan
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-secondary">
            <Wrench className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Item Perlengkapan Match</span>
            <div className="font-display text-3xl font-extrabold text-on-surface mt-1 tabular-nums">
              {rentalAddons.length}{' '}
              <span className="text-sm font-medium text-on-surface-variant">Kategori</span>
            </div>
            <span className="text-xs text-primary font-semibold mt-1.5 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Ready In-Stock Sewa
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-primary-container">
            <Package className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="bg-surface-container-lowest p-3 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          <span className="text-xs font-bold text-on-surface-variant px-2 whitespace-nowrap">
            Filter Lantai:
          </span>
          {(
            [
              { id: 'all', label: `Semua (${courts.length})` },
              {
                id: 'vinyl',
                label: `Vinyl Taraflex (${courts.filter((c) => c.floorCategory === 'vinyl').length})`,
              },
              {
                id: 'rumput',
                label: `Rumput Sintetis (${courts.filter((c) => c.floorCategory === 'rumput').length})`,
              },
              {
                id: 'interlock',
                label: `Interlock Modular (${courts.filter((c) => c.floorCategory === 'interlock').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFloorFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                floorFilter === tab.id
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-on-surface-variant hidden md:inline">
          Toggle instan di tiap kartu untuk buka/tutup slot publik
        </span>
      </div>

      {/* Court Inventory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {filteredCourts.map((court) => {
          const isActive = court.status === 'active';
          return (
            <div
              key={court.id}
              className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden hover:shadow-md transition-all"
            >
              <div className={`relative h-44 overflow-hidden ${!isActive ? 'grayscale-[40%]' : ''}`}>
                <ImageWithFallback
                  src={court.imageUrl}
                  alt={court.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/85 via-inverse-surface/25 to-transparent" />
                <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-surface-container-lowest/95 px-2.5 py-1 rounded-md shadow-xs text-[11px] font-bold">
                  <span
                    className={isActive ? 'text-primary' : 'text-error'}
                  >
                    {isActive ? 'Publik / Aktif' : 'Maintenance'}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className="bg-surface-container-highest/90 text-on-surface text-[11px] font-mono font-bold px-2 py-0.5 rounded">
                    {court.code}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-[11px] text-primary-fixed font-semibold block">
                    {court.floorLabel}
                  </span>
                  <h2 className="font-display text-base font-bold leading-snug truncate">
                    {court.name}
                  </h2>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                {isActive ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 bg-surface-container-low p-2.5 rounded-lg text-xs text-on-surface">
                      <div className="flex items-center gap-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="tabular-nums">{court.dimensions}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{court.lightingSpec}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="capitalize">{court.floorCategory}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-primary font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{court.conditionLabel}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant inline-flex items-center gap-1">
                          <Sun className="w-3.5 h-3.5" /> Reguler Siang
                        </span>
                        <span className="font-bold text-on-surface tabular-nums">
                          {formatRupiah(court.regularRate)}/j
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant inline-flex items-center gap-1">
                          <Moon className="w-3.5 h-3.5" /> Malam / Weekend
                        </span>
                        <span className="font-bold text-primary tabular-nums">
                          {formatRupiah(court.peakRate)}/j
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-error-container/45 p-3 rounded-lg text-xs">
                      <div className="flex items-start gap-2">
                        <Wrench className="w-4 h-4 text-error shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-error">
                            {court.maintenanceNote || 'Perawatan Rutin Lapangan'}
                          </div>
                          <div className="text-on-surface-variant mt-0.5">
                            {court.maintenanceEta || 'Sedang dikerjakan teknisi arena'}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs opacity-70">
                      <div className="flex justify-between">
                        <span>Reguler Siang</span>
                        <span className="line-through tabular-nums">
                          {formatRupiah(court.regularRate)}/j
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Prime Night / Wknd</span>
                        <span className="line-through tabular-nums">
                          {formatRupiah(court.peakRate)}/j
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between bg-surface-container-low -mx-4 -mb-4 px-4 py-2.5">
                  <label className="inline-flex items-center cursor-pointer gap-2">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={() => void toggleCourtStatus(court.id)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-outline-variant rounded-full peer peer-checked:bg-primary relative after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                    <span className="text-xs font-semibold text-on-surface">
                      {isActive ? 'Buka Slot' : 'Nonaktif'}
                    </span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditCourtModal(court)}
                      className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                      title="Edit Rincian"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isActive ? setHistoryCourt(court) : void toggleCourtStatus(court.id)
                      }
                      className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                      title={isActive ? 'Lihat Riwayat Pemakaian' : 'Selesaikan Maintenance'}
                    >
                      {isActive ? (
                        <History className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Operational Pricing Rules Matrix & Deposit Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-outline-variant/25">
            <div>
              <span className="text-xs font-bold text-primary">Dynamic Pricing Tier</span>
              <h2 className="font-display text-xl font-bold text-on-surface">
                Matriks Tarif &amp; Jam Operasional
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleOpenEditRule(pricingRules[0])}
              className="inline-flex items-center gap-1.5 text-primary bg-surface-container-low hover:bg-primary-container hover:text-on-primary-container text-xs font-bold px-3.5 py-2 rounded-lg transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <Sliders className="w-4 h-4" />
              <span>Atur Skema Jam</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-container-low text-on-surface text-xs font-bold">
                  <th className="py-3 px-4 rounded-l-lg">Zona Waktu / Paket</th>
                  <th className="py-3 px-4">Rentang Jam</th>
                  <th className="py-3 px-4">Aturan Harga</th>
                  <th className="py-3 px-4">Tarif Baseline</th>
                  <th className="py-3 px-4 text-right rounded-r-lg">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-on-surface">
                {pricingRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold">{rule.name}</td>
                    <td className="py-3.5 px-4 text-on-surface-variant tabular-nums">
                      {rule.timeRange}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-surface-container-high text-on-secondary-container px-2 py-0.5 rounded text-xs font-semibold">
                        {rule.ruleLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-primary tabular-nums">
                      {rule.tierType === 'weekend' ? '+' : ''}
                      {formatRupiah(rule.baselineRate)}
                      <span className="text-xs font-normal text-on-surface-variant">/jam</span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEditRule(rule)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Ubah
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 p-3 bg-surface-container-low rounded-xl flex items-center gap-2 text-xs text-on-surface-variant">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>
              Perubahan matriks tarif langsung berlaku pada perhitungan booking baru di Portal Pelanggan dan Kasir Walk-in.
            </span>
          </div>
        </div>

        {/* Booking Deposit & Policy */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-primary">Kebijakan Booking</span>
              <h2 className="font-display text-xl font-bold text-on-surface mt-0.5">
                Deposit &amp; Garansi Booking
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Atur skema uang muka (DP) untuk meminimalkan no-show pada jam prime.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-surface-container-low rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-on-surface">Skema Minimal DP</span>
                  <span className="text-[11px] font-bold text-primary">Aktif</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 p-2 bg-surface-container-lowest rounded-lg cursor-pointer text-xs font-semibold">
                    <input
                      type="radio"
                      name="dp_policy"
                      checked={dpPolicy === 'dp50'}
                      onChange={() => setDpPolicy('dp50')}
                      className="accent-primary"
                    />
                    <span>Min. DP 50%</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 bg-surface-container-lowest rounded-lg cursor-pointer text-xs font-semibold">
                    <input
                      type="radio"
                      name="dp_policy"
                      checked={dpPolicy === 'full100'}
                      onChange={() => setDpPolicy('full100')}
                      className="accent-primary"
                    />
                    <span>Lunas 100%</span>
                  </label>
                </div>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-on-surface">
                    Batas Waktu Hold Pembayaran
                  </span>
                  <select
                    value={holdMinutes}
                    onChange={(e) => setHoldMinutes(Number(e.target.value))}
                    className="bg-surface-container-lowest rounded px-2 py-0.5 text-xs font-bold text-primary focus:outline-none"
                  >
                    <option value={10}>10 Menit</option>
                    <option value={15}>15 Menit</option>
                    <option value={30}>30 Menit</option>
                  </select>
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  Slot dirilis otomatis jika pembayaran kedaluwarsa.
                </p>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl">
                <label className="text-xs font-bold text-on-surface block mb-1">
                  Reschedule Match Policy
                </label>
                <input
                  type="text"
                  value={rescheduleRule}
                  onChange={(e) => setRescheduleRule(e.target.value)}
                  className="w-full bg-surface-container-lowest rounded-lg px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void updateBookingSettings({
                id: bookingSettings.id,
                minDpPolicy: dpPolicy,
                holdMinutes,
                rescheduleRule,
              })
            }
            className="w-full bg-inverse-surface hover:bg-primary text-inverse-on-surface hover:text-on-primary text-sm font-bold py-2.5 rounded-xl transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Perubahan Kebijakan</span>
          </button>
        </div>
      </div>

      {/* Rental Add-ons Section */}
      <div className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-xs font-bold text-primary">Inventory Sewa &amp; Jasa</span>
            <h2 className="font-display text-xl font-bold text-on-surface">
              Fasilitas Tambahan &amp; Master Item Sewa
            </h2>
            <p className="text-xs text-on-surface-variant">
              Katalog perlengkapan pertandingan yang dapat ditambahkan penyewa saat checkout reservasi.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewAddonModal}
            className="inline-flex items-center gap-1.5 bg-surface-container-low hover:bg-primary-container text-on-surface hover:text-on-primary-container text-xs font-bold px-4 py-2 rounded-xl transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Item Sewa</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {rentalAddons.map((addon) => (
            <div
              key={addon.id}
              className="bg-surface-container-low p-4 rounded-xl flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs">
                    <Package className="w-5 h-5" />
                  </div>
                  <span className="bg-primary-container/20 text-on-primary-container text-[11px] font-bold px-2 py-0.5 rounded">
                    {addon.badgeLabel}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-on-surface">{addon.name}</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">{addon.subtitle}</p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-lg font-extrabold text-primary tabular-nums">
                    {formatRupiah(addon.price)}
                  </span>
                  <span className="text-xs text-on-surface-variant">{addon.unitLabel}</span>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-outline-variant/25 flex items-center justify-between">
                <span className="text-xs text-primary font-medium">{addon.footerLabel}</span>
                <button
                  type="button"
                  onClick={() => openEditAddonModal(addon)}
                  className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg transition-colors"
                  title="Edit Item"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Safe Deletion Guard & Audit Log Bar */}
      <div className="bg-surface-container-low rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-on-surface">
              Perlindungan Master Data Lapangan (Safe Deletion Guard)
            </div>
            <div className="text-xs text-on-surface-variant">
              Lapangan dengan riwayat reservasi aktif tidak dapat dihapus permanen. Gunakan toggle nonaktif untuk maintenance.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAuditModalOpen(true)}
          className="text-on-surface text-xs font-bold px-3.5 py-2 rounded-lg bg-surface-container-lowest shadow-xs hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
        >
          Log Perubahan Tarif
        </button>
      </div>

      {/* Modal: Tambah / Edit Lapangan */}
      {courtModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/45 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-xl w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-outline-variant/25">
              <div>
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                  Formulir Master Data
                </span>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  {editingCourtId ? 'Edit Data Lapangan' : 'Tambah Lapangan Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCourtModalOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourt} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  Nama Lapangan
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Contoh: Lapangan 5 - Vinyl Pro Supreme"
                  className="w-full px-3.5 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-on-surface block mb-1">
                    Jenis Lantai
                  </label>
                  <select
                    value={cFloorCat}
                    onChange={(e) => setCFloorCat(e.target.value as FloorCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="vinyl">Vinyl Taraflex Standar FIFA</option>
                    <option value="rumput">Rumput Sintetis Monofilament</option>
                    <option value="interlock">Interlock Polypropylene</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface block mb-1">
                    Dimensi Lapangan
                  </label>
                  <input
                    type="text"
                    required
                    value={cDimensions}
                    onChange={(e) => setCDimensions(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-on-surface block mb-1">
                    Tarif Reguler (Rp/Jam)
                  </label>
                  <input
                    type="number"
                    required
                    min={50000}
                    value={cRegularRate}
                    onChange={(e) => setCRegularRate(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface block mb-1">
                    Tarif Peak / Malam (Rp/Jam)
                  </label>
                  <input
                    type="number"
                    required
                    min={50000}
                    value={cPeakRate}
                    onChange={(e) => setCPeakRate(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  Spesifikasi Pencahayaan
                </label>
                <input
                  type="text"
                  required
                  value={cLighting}
                  onChange={(e) => setCLighting(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="p-3 bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface">
                  Status Publikasi Instan (Aktif)
                </span>
                <label className="inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cActive}
                    onChange={(e) => setCActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-outline-variant rounded-full peer peer-checked:bg-primary relative after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCourtModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container-low text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container text-sm font-bold shadow-sm"
                >
                  Simpan Master Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Pricing Rule */}
      {editingRule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/45 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                Edit Aturan Tarif: {editingRule.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRule} className="space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1">Rentang Jam</label>
                <input
                  type="text"
                  required
                  value={ruleTimeRange}
                  onChange={(e) => setRuleTimeRange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Label Aturan</label>
                <input
                  type="text"
                  required
                  value={ruleLabel}
                  onChange={(e) => setRuleLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Tarif Baseline (Rp)</label>
                <input
                  type="number"
                  required
                  value={ruleBaseRate}
                  onChange={(e) => setRuleBaseRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="px-4 py-2 rounded-lg bg-surface-container text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold"
                >
                  Simpan Tarif
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Addon */}
      {addonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/45 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                {editingAddonId ? 'Edit Item Sewa' : 'Tambah Item Sewa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setAddonModalOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAddon} className="space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1">Nama Item / Layanan</label>
                <input
                  type="text"
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Keterangan Singkat</label>
                <input
                  type="text"
                  required
                  value={aSubtitle}
                  onChange={(e) => setASubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Harga Sewa (Rp)</label>
                  <input
                    type="number"
                    required
                    value={aPrice}
                    onChange={(e) => setAPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Satuan</label>
                  <input
                    type="text"
                    required
                    value={aUnit}
                    onChange={(e) => setAUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Status Ketersediaan</label>
                <input
                  type="text"
                  required
                  value={aBadge}
                  onChange={(e) => setABadge(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddonModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-surface-container text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold"
                >
                  Simpan Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Court Usage History */}
      {historyCourt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/45 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                Riwayat Pemakaian · {historyCourt.name.split(' - ')[0]}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryCourt(null)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {bookings
                .filter((b) => b.courtId === historyCourt.id)
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-lg bg-surface-container-low flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-on-surface">{b.teamName}</div>
                      <div className="text-on-surface-variant tabular-nums">
                        {b.date} · {String(b.startHour).padStart(2, '0')}:00 ({b.durationHours} Jam)
                      </div>
                    </div>
                    <span className="font-bold text-primary tabular-nums">
                      {formatRupiah(b.totalAmount)}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Audit Log */}
      {auditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/45 backdrop-blur-xs p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-on-surface">
                Log Perubahan Tarif &amp; Master Data
              </h3>
              <button
                type="button"
                onClick={() => setAuditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-lg bg-surface-container-low text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-primary">{log.action}</span>
                    <span className="text-on-surface-variant">{log.timestamp}</span>
                  </div>
                  <p className="text-on-surface">{log.detail}</p>
                  <span className="text-[11px] text-on-surface-variant block">
                    Oleh: {log.actor}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
