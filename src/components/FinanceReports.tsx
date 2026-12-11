import React, { useMemo, useState } from 'react';
import { Download, Printer, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { formatIndonesianDate, formatRupiah } from '../data/seedData';
import type { Booking } from '../types/arena';
import { ThermalReceiptModal } from './BrandMark';

export function FinanceReports() {
  const { bookings, courts, showToast } = useArena();
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'dp'>('all');
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.matchStatus !== 'cancelled'),
    [bookings],
  );

  const filtered = useMemo(() => {
    if (statusFilter === 'paid') return activeBookings.filter((b) => b.paymentStatus === 'paid');
    if (statusFilter === 'dp') {
      return activeBookings.filter(
        (b) => b.paymentStatus === 'dp_verified' || b.paymentStatus === 'pending_verification',
      );
    }
    return activeBookings;
  }, [activeBookings, statusFilter]);

  const totalCollected = activeBookings.reduce((s, b) => s + b.paidAmount, 0);
  const totalReceivable = activeBookings.reduce(
    (s, b) => s + Math.max(0, b.totalAmount - b.paidAmount),
    0,
  );
  const totalContracted = activeBookings.reduce((s, b) => s + b.totalAmount, 0);

  const revenueByCourt = useMemo(() => {
    return courts.map((c) => {
      const sum = activeBookings
        .filter((b) => b.courtId === c.id)
        .reduce((acc, b) => acc + b.paidAmount, 0);
      return { court: c, sum };
    });
  }, [activeBookings, courts]);

  const maxCourtRev = Math.max(1, ...revenueByCourt.map((r) => r.sum));

  const exportCsv = () => {
    const header = ['Kode', 'Tanggal', 'Tim', 'Lapangan', 'Metode', 'Status', 'Dibayar', 'Total'];
    const rows = filtered.map((b) => [
      b.bookingCode,
      b.date,
      `"${b.teamName}"`,
      `"${b.courtName}"`,
      `"${b.paymentMethod}"`,
      b.paymentStatus,
      String(b.paidAmount),
      String(b.totalAmount),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-keuangan-arenafutsal.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Laporan transaksi CSV berhasil diunduh.', 'success');
  };

  return (
    <div className="flex flex-col w-full max-w-[1440px] mx-auto gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-primary">Akuntansi &amp; Kasir Arena</span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Laporan &amp; Keuangan Transaksi
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Rekapitulasi kas masuk (QRIS, Transfer Bank, EDC/Tunai) serta piutang pelunasan DP lapangan.
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container text-xs font-bold"
          >
            <Printer className="w-4 h-4" /> Cetak Laporan
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Total Kas Masuk</span>
            <div className="font-display text-2xl font-extrabold text-primary mt-1 tabular-nums">
              {formatRupiah(totalCollected)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Piutang Sisa DP</span>
            <div className="font-display text-2xl font-extrabold text-error mt-1 tabular-nums">
              {formatRupiah(totalReceivable)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-error-container flex items-center justify-center text-on-error-container">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-on-surface-variant block">Nilai Kontrak Reservasi</span>
            <div className="font-display text-2xl font-extrabold text-on-surface mt-1 tabular-nums">
              {formatRupiah(totalContracted)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Revenue by Court */}
      <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-on-surface">
          Kontribusi Pendapatan per Lapangan
        </h2>
        <div className="space-y-3">
          {revenueByCourt.map(({ court, sum }) => (
            <div key={court.id} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-on-surface">{court.name}</span>
                <span className="text-primary tabular-nums">{formatRupiah(sum)}</span>
              </div>
              <div className="w-full h-2.5 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-container rounded-full transition-all"
                  style={{ width: `${Math.round((sum / maxCourtRev) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-surface-container-lowest p-5 rounded-xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-on-surface">
            Buku Besar Transaksi Reservasi
          </h2>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'paid', label: 'Lunas' },
                { id: 'dp', label: 'DP / Verifikasi' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  statusFilter === f.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-container-low text-xs font-bold">
              <tr>
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Tim</th>
                <th className="py-3 px-4">Kanal Bayar</th>
                <th className="py-3 px-4 text-right">Masuk</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Struk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-surface-container-low/50">
                  <td className="py-3 px-4 font-mono font-bold text-primary">{b.bookingCode}</td>
                  <td className="py-3 px-4 text-on-surface-variant">
                    {formatIndonesianDate(b.date)}
                  </td>
                  <td className="py-3 px-4 font-semibold">{b.teamName}</td>
                  <td className="py-3 px-4 text-on-surface-variant">{b.paymentMethod}</td>
                  <td className="py-3 px-4 text-right font-bold text-primary tabular-nums">
                    {formatRupiah(b.paidAmount)}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatRupiah(b.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setReceiptBooking(b)}
                      className="px-2.5 py-1 rounded bg-surface-container text-xs font-semibold hover:bg-surface-container-high"
                    >
                      Lihat
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ThermalReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
    </div>
  );
}
