import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Printer, Trophy } from 'lucide-react';
import { formatIndonesianDate, formatRupiah } from '../data/seedData';
import type { Booking, ToastMessage } from '../types/arena';

export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#006c49" />
      <rect x="6" y="8" width="28" height="24" rx="3" stroke="#6ffbbe" strokeWidth="2" />
      <line x1="20" y1="8" x2="20" y2="32" stroke="#6ffbbe" strokeWidth="1.75" />
      <circle cx="20" cy="20" r="4.5" stroke="#6ffbbe" strokeWidth="1.75" />
      <path d="M6 15H10V25H6" stroke="#ffffff" strokeWidth="1.75" />
      <path d="M34 15H30V25H34" stroke="#ffffff" strokeWidth="1.75" />
    </svg>
  );
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-inverse-surface to-primary text-inverse-on-surface p-4 text-center ${className}`}
      >
        <Trophy className="w-8 h-8 text-primary-fixed mb-1.5" />
        <span className="font-display text-xs font-bold leading-snug line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const Icon =
          t.variant === 'error'
            ? AlertCircle
            : t.variant === 'info'
              ? Info
              : CheckCircle2;
        const iconColor =
          t.variant === 'error'
            ? 'text-error-container'
            : t.variant === 'info'
              ? 'text-secondary-fixed'
              : 'text-primary-fixed';

        return (
          <div
            key={t.id}
            className="pointer-events-auto bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-xl flex items-center justify-between gap-3 border border-white/10"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} />
              <span className="text-sm font-medium leading-snug">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="p-1 rounded-lg hover:bg-white/10 text-inverse-on-surface/70 hover:text-white transition-colors shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ThermalReceiptModal({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  if (!booking) return null;

  const startLabel = `${String(booking.startHour).padStart(2, '0')}:00`;
  const endLabel = `${String(booking.startHour + booking.durationHours).padStart(2, '0')}:00`;
  const remaining = Math.max(0, booking.totalAmount - booking.paidAmount);

  return (
    <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-inverse-surface text-inverse-on-surface px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-primary-fixed" />
            <div>
              <h3 className="font-display text-base font-bold">Struk Reservasi ArenaFutsal</h3>
              <p className="text-xs text-inverse-on-surface/70 font-mono tabular-nums">
                {booking.bookingCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Tutup struk"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-surface-container-low rounded-xl p-4 font-mono text-xs space-y-2 border border-outline-variant/40">
            <div className="text-center pb-2 border-b border-dashed border-outline-variant">
              <div className="font-bold text-sm text-on-surface">ARENAFUTSAL STADIUM</div>
              <div className="text-on-surface-variant">Jl. Kemang Sport Hub No. 18, Jakarta</div>
            </div>

            <div className="flex justify-between">
              <span className="text-on-surface-variant">Kode Booking</span>
              <span className="font-bold text-on-surface">{booking.bookingCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Tanggal</span>
              <span className="text-on-surface">{formatIndonesianDate(booking.date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Lapangan</span>
              <span className="font-semibold text-on-surface text-right">{booking.courtName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Jam Main</span>
              <span className="font-bold text-primary tabular-nums">
                {startLabel} - {endLabel} ({booking.durationHours} Jam)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Tim / PIC</span>
              <span className="text-on-surface">
                {booking.teamName} ({booking.picName})
              </span>
            </div>
            {booking.addons.length > 0 && (
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Tambahan</span>
                <span className="text-on-surface text-right">{booking.addons.join(', ')}</span>
              </div>
            )}

            <div className="border-t border-dashed border-outline-variant pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Total Tagihan</span>
                <span className="font-bold text-on-surface tabular-nums">
                  {formatRupiah(booking.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Dibayar ({booking.paymentMethod})</span>
                <span className="font-bold text-primary tabular-nums">
                  {formatRupiah(booking.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Sisa Tagihan</span>
                <span
                  className={`font-bold tabular-nums ${
                    remaining > 0 ? 'text-error' : 'text-primary'
                  }`}
                >
                  {remaining > 0 ? formatRupiah(remaining) : 'LUNAS'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary hover:text-on-primary-container text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
