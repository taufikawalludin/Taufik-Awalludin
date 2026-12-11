import React, { useState } from 'react';
import {
  Bell,
  CalendarDays,
  CalendarRange,
  CloudUpload,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Receipt,
  Search,
  Store,
  Trophy,
  X,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { MANAGER_AVATAR, formatShortDate } from '../data/seedData';
import type { AppRoute } from '../types/arena';
import { BrandLogo, ImageWithFallback } from './BrandMark';

interface NavItem {
  path: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { path: 'dashboard-operasional', label: 'Dashboard Operasional', icon: LayoutDashboard },
  { path: 'jadwal-dan-reservasi', label: 'Jadwal & Reservasi', icon: CalendarRange },
  { path: 'master-data-lapangan-dan-tarif', label: 'Master Data Lapangan', icon: Trophy },
  { path: 'katalog-lapangan-dan-booking-pelanggan', label: 'Portal Pelanggan', icon: Store },
  { path: 'laporan-dan-transaksi', label: 'Laporan & Keuangan', icon: Receipt },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const {
    route,
    setRoute,
    selectedDate,
    searchQuery,
    setSearchQuery,
    courts,
    bookings,
    user,
    isAdmin,
    cloudSeeded,
    signInWithGoogle,
    signOutUser,
    seedCloudData,
  } = useArena();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pendingBookings = bookings.filter(
    (b) => b.paymentStatus === 'pending_verification' && b.matchStatus !== 'cancelled',
  );
  const activeCourtsCount = courts.filter((c) => c.status === 'active').length;
  const maintenanceCount = courts.filter((c) => c.status === 'maintenance').length;

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col">
        {/* Brand Zone */}
        <div className="h-16 px-6 flex items-center justify-between bg-surface-container-lowest border-b border-outline-variant/25">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-8 h-8 shrink-0" />
            <div className="flex flex-col">
              <span className="font-display text-base font-bold text-on-surface tracking-tight leading-none whitespace-nowrap">
                ArenaFutsal
              </span>
              <span className="text-[11px] text-primary font-bold tracking-wider mt-1 whitespace-nowrap">
                Pro Management
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 py-3">
          <div className="bg-surface-container-low rounded-xl p-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-on-surface tracking-wide whitespace-nowrap">
              Mode Admin / Operator
            </span>
            <button
              type="button"
              onClick={() => {
                setRoute('katalog-lapangan-dan-booking-pelanggan');
                setMobileOpen(false);
              }}
              className="bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary text-[11px] font-bold px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 shadow-xs"
              title="Beralih ke Portal Pelanggan"
            >
              Switch
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1 px-4 mt-1" aria-label="Navigasi Admin">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setRoute(item.path);
                  setMobileOpen(false);
                }}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all text-left whitespace-nowrap ${
                  active
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Cloud Sync / Seed Utility when signed in as Admin and cloud empty */}
        {isAdmin && !cloudSeeded && (
          <div className="px-4 mt-4">
            <button
              type="button"
              onClick={() => void seedCloudData()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors whitespace-nowrap"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              <span>Simpan Data Awal ke Cloud</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Facility Summary */}
      <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/25">
        <div className="bg-surface-container-low rounded-xl p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed font-display text-base font-bold shrink-0 tabular-nums">
            {courts.length}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-on-surface truncate">
              Arena Matras Vinyl &amp; Rumput
            </span>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {activeCourtsCount} Aktif · {maintenanceCount} Maintenance
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-72 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface-container-lowest h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="lg:pl-72 print-full">
        {/* Top Bar */}
        <header className="fixed top-0 left-0 lg:left-72 right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-30">
          <div className="h-16 w-full px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Search & Date */}
            <div className="flex items-center gap-3 flex-1 max-w-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-low shrink-0"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="relative flex-1">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode booking, nama penyewa, atau tim..."
                  className="w-full pl-9 pr-4 py-2 bg-surface-container-low rounded-lg text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                />
              </div>

              <div className="hidden xl:flex items-center gap-1.5 bg-surface-container-low px-3 py-1.5 rounded-lg text-on-surface shrink-0">
                <CalendarDays className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold whitespace-nowrap tabular-nums">
                  {formatShortDate(selectedDate)}
                </span>
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
                  title="Notifikasi Verifikasi Booking"
                  aria-label="Notifikasi booking"
                >
                  <Bell className="w-5 h-5" />
                  {pendingBookings.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-error text-on-error text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {pendingBookings.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-outline-variant/30">
                      <span className="font-display text-sm font-bold text-on-surface">
                        Antrean Verifikasi DP
                      </span>
                      <span className="text-xs text-primary font-semibold tabular-nums">
                        {pendingBookings.length} Menunggu
                      </span>
                    </div>
                    {pendingBookings.length === 0 ? (
                      <p className="text-xs text-on-surface-variant py-4 text-center">
                        Semua pembayaran sudah terverifikasi.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {pendingBookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              setRoute('dashboard-operasional');
                            }}
                            className="w-full text-left p-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors"
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-on-surface">
                              <span className="truncate">{b.teamName}</span>
                              <span className="font-mono text-primary">{b.bookingCode}</span>
                            </div>
                            <div className="text-[11px] text-on-surface-variant mt-0.5">
                              {b.paymentMethod} · Jam {String(b.startHour).padStart(2, '0')}:00
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="h-6 w-px bg-surface-container-high hidden sm:block" />

              {/* Auth & Manager Profile */}
              {user ? (
                <div className="flex items-center gap-2.5">
                  <div className="hidden md:flex flex-col text-right">
                    <span className="text-xs font-bold text-on-surface leading-tight">
                      {user.displayName || 'Bambang Pratama'}
                    </span>
                    <span className="text-[11px] text-on-surface-variant leading-tight">
                      {isAdmin ? 'Facility Manager' : 'Akun Pelanggan'}
                    </span>
                  </div>
                  <ImageWithFallback
                    src={user.photoURL || MANAGER_AVATAR}
                    alt={user.displayName || 'Bambang Pratama'}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-container"
                  />
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-error transition-colors"
                    title="Keluar akun"
                    aria-label="Keluar akun"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="hidden md:flex flex-col text-right">
                    <span className="text-xs font-bold text-on-surface leading-tight">
                      Bambang Pratama
                    </span>
                    <span className="text-[11px] text-on-surface-variant leading-tight">
                      Facility Manager
                    </span>
                  </div>
                  <ImageWithFallback
                    src={MANAGER_AVATAR}
                    alt="Bambang Pratama"
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-container hidden sm:block"
                  />
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk Google</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="w-full pt-16 min-h-screen bg-surface px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
