import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  INITIAL_AUDIT_LOGS,
  INITIAL_COURTS,
  INITIAL_PRICING_RULES,
  INITIAL_RENTAL_ADDONS,
  INITIAL_SETTINGS,
  buildInitialBookings,
  buildSlotsFromBookings,
  getTodayDateISO,
} from '../data/seedData';
import type {
  AppRoute,
  AuditLogEntry,
  AvailabilitySlot,
  Booking,
  BookingSettings,
  Court,
  CustomerSubTab,
  PricingRule,
  RentalAddon,
  ToastMessage,
} from '../types/arena';

interface CreateBookingInput {
  courtId: string;
  date: string;
  startHour: number;
  durationHours: number;
  teamName: string;
  picName: string;
  picPhone: string;
  addons: string[];
  totalAmount: number;
  paidAmount: number;
  paymentType: 'dp' | 'full' | 'pending';
  paymentMethod: string;
  paymentStatus: 'pending_verification' | 'dp_verified' | 'paid' | 'unpaid';
  recordedBy: string;
}

interface ArenaContextValue {
  route: AppRoute;
  setRoute: (r: AppRoute) => void;
  customerSubTab: CustomerSubTab;
  setCustomerSubTab: (tab: CustomerSubTab) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  cloudSeeded: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedCloudData: () => Promise<void>;

  courts: Court[];
  pricingRules: PricingRule[];
  rentalAddons: RentalAddon[];
  bookingSettings: BookingSettings;
  bookings: Booking[];
  slots: AvailabilitySlot[];
  auditLogs: AuditLogEntry[];
  toasts: ToastMessage[];

  showToast: (message: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;

  createBooking: (input: CreateBookingInput) => Promise<Booking | null>;
  confirmBookingPayment: (bookingId: string) => Promise<void>;
  rejectBooking: (bookingId: string) => Promise<void>;
  settleBookingCashier: (bookingId: string) => Promise<void>;
  checkInBooking: (bookingId: string) => Promise<void>;
  extendBookingHour: (bookingId: string) => Promise<void>;
  addEquipmentToBooking: (bookingId: string, itemLabel: string, cost: number) => Promise<void>;
  cancelBooking: (bookingId: string) => Promise<void>;

  toggleCourtStatus: (courtId: string) => Promise<void>;
  upsertCourt: (court: Omit<Court, 'createdAt' | 'updatedAt'>) => Promise<void>;
  upsertPricingRule: (rule: Omit<PricingRule, 'createdAt' | 'updatedAt'>) => Promise<void>;
  upsertRentalAddon: (addon: Omit<RentalAddon, 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateBookingSettings: (settings: Omit<BookingSettings, 'updatedAt'>) => Promise<void>;
}

const ArenaContext = createContext<ArenaContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'item_1';
}

export function ArenaProvider({ children }: { children: React.ReactNode }) {
  const today = useMemo(() => getTodayDateISO(), []);

  const [route, setRoute] = useState<AppRoute>('dashboard-operasional');
  const [customerSubTab, setCustomerSubTab] = useState<CustomerSubTab>('katalog');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudSeeded, setCloudSeeded] = useState(false);

  const [courts, setCourts] = useState<Court[]>(INITIAL_COURTS);
  const [pricingRules, setPricingRules] = useState<PricingRule[]>(INITIAL_PRICING_RULES);
  const [rentalAddons, setRentalAddons] = useState<RentalAddon[]>(INITIAL_RENTAL_ADDONS);
  const [bookingSettings, setBookingSettings] = useState<BookingSettings>(INITIAL_SETTINGS);
  const [bookings, setBookings] = useState<Booking[]>(() => buildInitialBookings(today));
  const [slots, setSlots] = useState<AvailabilitySlot[]>(() =>
    buildSlotsFromBookings(buildInitialBookings(today), today),
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified);

  const showToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushAudit = useCallback((actor: string, action: string, detail: string) => {
    const nowLabel = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setAuditLogs((prev) => [
      {
        id: `log_${Date.now()}`,
        timestamp: `Hari Ini, ${nowLabel} WIB`,
        actor,
        action,
        detail,
      },
      ...prev,
    ]);
  }, []);

  // Auth listener & startup connection test
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public catalog & slot locks initial fetch
  useEffect(() => {
    let active = true;
    async function loadPublicCatalog() {
      try {
        const [courtsSnap, rulesSnap, addonsSnap, settingsSnap, slotsSnap] = await Promise.all([
          getDocs(query(collection(db, 'courts'), limit(20))),
          getDocs(query(collection(db, 'pricingRules'), limit(20))),
          getDocs(query(collection(db, 'rentalAddons'), limit(20))),
          getDocs(query(collection(db, 'bookingSettings'), limit(5))),
          getDocs(query(collection(db, 'availabilitySlots'), limit(200))),
        ]);

        if (!active) return;

        if (!courtsSnap.empty) {
          setCloudSeeded(true);
          const loadedCourts = courtsSnap.docs.map((d) => ({
            ...(d.data() as Omit<Court, 'id'>),
            id: d.id,
          }));
          loadedCourts.sort((a, b) => a.code.localeCompare(b.code));
          setCourts(loadedCourts);
        }

        if (!rulesSnap.empty) {
          setPricingRules(
            rulesSnap.docs.map((d) => ({
              ...(d.data() as Omit<PricingRule, 'id'>),
              id: d.id,
            })),
          );
        }

        if (!addonsSnap.empty) {
          setRentalAddons(
            addonsSnap.docs.map((d) => ({
              ...(d.data() as Omit<RentalAddon, 'id'>),
              id: d.id,
            })),
          );
        }

        if (!settingsSnap.empty) {
          const doc0 = settingsSnap.docs[0];
          setBookingSettings({
            ...(doc0.data() as Omit<BookingSettings, 'id'>),
            id: doc0.id,
          });
        }

        if (!slotsSnap.empty) {
          setSlots(
            slotsSnap.docs.map((d) => ({
              ...(d.data() as Omit<AvailabilitySlot, 'id'>),
              id: d.id,
            })),
          );
        }
      } catch (err) {
        // Public reads should work; log diagnostics without crashing unauthenticated preview
        console.warn('Public catalog sync warning:', err);
      }
    }
    void loadPublicCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Scoped live listener for bookings when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    if (!user.emailVerified) return;

    const bookingsPath = 'bookings';
    const q = isAdmin
      ? query(collection(db, bookingsPath), limit(100))
      : query(collection(db, bookingsPath), where('ownerUid', '==', user.uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...(d.data() as Omit<Booking, 'id'>),
            id: d.id,
          }));
          list.sort((a, b) => (b.bookingCode > a.bookingCode ? 1 : -1));
          setBookings(list);
        } else if (cloudSeeded) {
          setBookings([]);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, bookingsPath);
      },
    );

    return unsubscribe;
  }, [authReady, user, isAdmin, cloudSeeded]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Masuk sebagai ${cred.user.displayName || cred.user.email}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      showToast(msg, 'error');
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Sesi akun keluar. Kembali ke mode pratinjau.', 'info');
  }, [showToast]);

  const seedCloudData = useCallback(async () => {
    if (!isAdmin) {
      showToast('Masuk sebagai Facility Manager untuk sinkronisasi master data cloud.', 'info');
      return;
    }
    try {
      const batch = writeBatch(db);
      INITIAL_COURTS.forEach((court) => {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = court;
        batch.set(doc(db, 'courts', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      INITIAL_PRICING_RULES.forEach((rule) => {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = rule;
        batch.set(doc(db, 'pricingRules', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      INITIAL_RENTAL_ADDONS.forEach((addon) => {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = addon;
        batch.set(doc(db, 'rentalAddons', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      const { id: settingId, updatedAt: _su, ...settingsRest } = INITIAL_SETTINGS;
      batch.set(doc(db, 'bookingSettings', settingId), {
        ...settingsRest,
        updatedAt: serverTimestamp(),
      });

      const seedBookings = buildInitialBookings(today).slice(0, 10);
      seedBookings.forEach((bk) => {
        const { id, createdAt: _c, updatedAt: _u, ...rest } = bk;
        batch.set(doc(db, 'bookings', id), {
          ...rest,
          ownerUid: user?.uid || 'admin_seed',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        for (let i = 0; i < bk.durationHours; i++) {
          const hr = bk.startHour + i;
          const slotId = `${bk.courtId}_${bk.date}_${hr}`;
          batch.set(doc(db, 'availabilitySlots', slotId), {
            courtId: bk.courtId,
            date: bk.date,
            hour: hr,
            status:
              bk.matchStatus === 'playing'
                ? 'playing'
                : bk.paymentStatus === 'dp_verified'
                  ? 'dp'
                  : bk.paymentStatus === 'paid'
                    ? 'booked'
                    : 'pending',
            bookingId: id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      await batch.commit();
      setCloudSeeded(true);
      showToast('Data awal ArenaFutsal berhasil disimpan ke Firestore.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'courts/seed');
    }
  }, [isAdmin, showToast, today, user]);

  const createBooking = useCallback(
    async (input: CreateBookingInput): Promise<Booking | null> => {
      const court = courts.find((c) => c.id === input.courtId);
      if (!court) {
        showToast('Lapangan tidak ditemukan.', 'error');
        return null;
      }

      const id = `bk_${Date.now().toString(36)}`;
      const numSuffix = String(Math.floor(100 + Math.random() * 900));
      const bookingCode = `#AF-${input.date.replace(/-/g, '')}-${numSuffix}`;

      const effectivePaymentStatus =
        user && !isAdmin ? 'pending_verification' : input.paymentStatus;

      const newBooking: Booking = {
        id,
        bookingCode,
        courtId: court.id,
        courtName: court.name,
        date: input.date,
        startHour: input.startHour,
        durationHours: Math.max(1, Math.min(6, input.durationHours)),
        teamName: input.teamName.trim().slice(0, 80),
        picName: input.picName.trim().slice(0, 80),
        picPhone: input.picPhone.trim().slice(0, 24),
        addons: input.addons.slice(0, 5),
        totalAmount: Math.max(0, input.totalAmount),
        paidAmount: Math.min(input.totalAmount, Math.max(0, input.paidAmount)),
        paymentType: input.paymentType,
        paymentMethod: input.paymentMethod.slice(0, 60),
        paymentStatus: effectivePaymentStatus,
        matchStatus: 'upcoming',
        recordedBy: input.recordedBy.slice(0, 60),
        ownerUid: user?.uid || 'local_preview',
      };

      const slotStatus: AvailabilitySlot['status'] =
        effectivePaymentStatus === 'paid'
          ? 'booked'
          : effectivePaymentStatus === 'dp_verified'
            ? 'dp'
            : 'pending';

      const newSlots: AvailabilitySlot[] = [];
      for (let i = 0; i < newBooking.durationHours; i++) {
        const hr = newBooking.startHour + i;
        newSlots.push({
          id: `${newBooking.courtId}_${newBooking.date}_${hr}`,
          courtId: newBooking.courtId,
          date: newBooking.date,
          hour: hr,
          status: slotStatus,
          bookingId: id,
        });
      }

      if (user && user.emailVerified && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          const { id: _bid, ...bookingPayload } = newBooking;
          batch.set(doc(db, 'bookings', id), {
            ...bookingPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          newSlots.forEach((slot) => {
            const { id: sid, ...slotPayload } = slot;
            batch.set(doc(db, 'availabilitySlots', sid), {
              ...slotPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `bookings/${id}`);
        }
      }

      setBookings((prev) => [newBooking, ...prev]);
      setSlots((prev) => {
        const filtered = prev.filter((s) => !newSlots.some((ns) => ns.id === s.id));
        return [...filtered, ...newSlots];
      });
      pushAudit(input.recordedBy, 'Reservasi Baru', `${bookingCode} - ${newBooking.teamName}`);
      return newBooking;
    },
    [cloudSeeded, courts, isAdmin, pushAudit, showToast, user],
  );

  const confirmBookingPayment = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      const nextStatus: Booking['paymentStatus'] =
        target.paymentType === 'dp' ? 'dp_verified' : 'paid';
      const nextPaid = target.paymentType === 'dp' ? target.paidAmount : target.totalAmount;

      if (isAdmin && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            paymentStatus: nextStatus,
            paidAmount: nextPaid,
            updatedAt: serverTimestamp(),
          });
          for (let i = 0; i < target.durationHours; i++) {
            const hr = target.startHour + i;
            batch.update(doc(db, 'availabilitySlots', `${target.courtId}_${target.date}_${hr}`), {
              status: nextStatus === 'paid' ? 'booked' : 'dp',
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, paymentStatus: nextStatus, paidAmount: nextPaid } : b,
        ),
      );
      setSlots((prev) =>
        prev.map((s) =>
          s.bookingId === bookingId
            ? { ...s, status: nextStatus === 'paid' ? 'booked' : 'dp' }
            : s,
        ),
      );
      pushAudit('Bambang Pratama', 'Verifikasi Pembayaran', `${target.bookingCode} dikonfirmasi.`);
      showToast(`Pembayaran ${target.teamName} (${target.bookingCode}) dikonfirmasi.`, 'success');
    },
    [bookings, cloudSeeded, isAdmin, pushAudit, showToast],
  );

  const rejectBooking = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      if (isAdmin && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            matchStatus: 'cancelled',
            updatedAt: serverTimestamp(),
          });
          for (let i = 0; i < target.durationHours; i++) {
            const hr = target.startHour + i;
            batch.delete(doc(db, 'availabilitySlots', `${target.courtId}_${target.date}_${hr}`));
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, matchStatus: 'cancelled' } : b)),
      );
      setSlots((prev) => prev.filter((s) => s.bookingId !== bookingId));
      pushAudit('Bambang Pratama', 'Pembatalan Slot', `${target.bookingCode} dibatalkan.`);
      showToast(`Slot ${target.bookingCode} dilepas & dibatalkan.`, 'info');
    },
    [bookings, cloudSeeded, isAdmin, pushAudit, showToast],
  );

  const settleBookingCashier = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      if (isAdmin && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            paymentStatus: 'paid',
            paymentType: 'full',
            paidAmount: target.totalAmount,
            updatedAt: serverTimestamp(),
          });
          for (let i = 0; i < target.durationHours; i++) {
            const hr = target.startHour + i;
            batch.update(doc(db, 'availabilitySlots', `${target.courtId}_${target.date}_${hr}`), {
              status: target.matchStatus === 'playing' ? 'playing' : 'booked',
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, paymentStatus: 'paid', paymentType: 'full', paidAmount: target.totalAmount }
            : b,
        ),
      );
      setSlots((prev) =>
        prev.map((s) =>
          s.bookingId === bookingId
            ? { ...s, status: target.matchStatus === 'playing' ? 'playing' : 'booked' }
            : s,
        ),
      );
      showToast(`Pelunasan kasir ${target.teamName} tercatat lunas 100%.`, 'success');
    },
    [bookings, cloudSeeded, isAdmin, showToast],
  );

  const checkInBooking = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      if (isAdmin && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            matchStatus: 'playing',
            updatedAt: serverTimestamp(),
          });
          for (let i = 0; i < target.durationHours; i++) {
            const hr = target.startHour + i;
            batch.update(doc(db, 'availabilitySlots', `${target.courtId}_${target.date}_${hr}`), {
              status: 'playing',
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, matchStatus: 'playing' } : b)),
      );
      setSlots((prev) =>
        prev.map((s) => (s.bookingId === bookingId ? { ...s, status: 'playing' } : s)),
      );
      showToast(`Check-in ${target.teamName} berhasil. Status lapangan: MATCH ON.`, 'success');
    },
    [bookings, cloudSeeded, isAdmin, showToast],
  );

  const extendBookingHour = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      if (target.startHour + target.durationHours >= 24 || target.durationHours >= 6) {
        showToast('Durasi maksimal atau batas jam tutup arena (24:00) tercapai.', 'error');
        return;
      }

      const nextDuration = target.durationHours + 1;
      const addedRate = Math.round(target.totalAmount / target.durationHours);
      const nextTotal = target.totalAmount + addedRate;
      const newHour = target.startHour + target.durationHours;
      const newSlotId = `${target.courtId}_${target.date}_${newHour}`;

      if (isAdmin && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            durationHours: nextDuration,
            totalAmount: nextTotal,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'availabilitySlots', newSlotId), {
            courtId: target.courtId,
            date: target.date,
            hour: newHour,
            status: 'playing',
            bookingId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, durationHours: nextDuration, totalAmount: nextTotal }
            : b,
        ),
      );
      setSlots((prev) => [
        ...prev,
        {
          id: newSlotId,
          courtId: target.courtId,
          date: target.date,
          hour: newHour,
          status: 'playing',
          bookingId,
        },
      ]);
      showToast(`Durasi ${target.teamName} ditambah +1 jam (sampai ${newHour + 1}:00).`, 'success');
    },
    [bookings, cloudSeeded, isAdmin, showToast],
  );

  const addEquipmentToBooking = useCallback(
    async (bookingId: string, itemLabel: string, cost: number) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;
      const nextAddons = [...target.addons, itemLabel].slice(0, 5);
      const nextTotal = target.totalAmount + cost;

      if (isAdmin && cloudSeeded) {
        try {
          await updateDoc(doc(db, 'bookings', bookingId), {
            addons: nextAddons,
            totalAmount: nextTotal,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, addons: nextAddons, totalAmount: nextTotal } : b,
        ),
      );
      showToast(`Tambahan "${itemLabel}" dicatat ke tagihan ${target.teamName}.`, 'success');
    },
    [bookings, cloudSeeded, isAdmin, showToast],
  );

  const cancelBooking = useCallback(
    async (bookingId: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      if (user && user.emailVerified && cloudSeeded) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'bookings', bookingId), {
            matchStatus: 'cancelled',
            updatedAt: serverTimestamp(),
          });
          for (let i = 0; i < target.durationHours; i++) {
            const hr = target.startHour + i;
            batch.delete(doc(db, 'availabilitySlots', `${target.courtId}_${target.date}_${hr}`));
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
        }
      }

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, matchStatus: 'cancelled' } : b)),
      );
      setSlots((prev) => prev.filter((s) => s.bookingId !== bookingId));
      showToast(`Reservasi ${target.bookingCode} berhasil dibatalkan.`, 'info');
    },
    [bookings, cloudSeeded, showToast, user],
  );

  const toggleCourtStatus = useCallback(
    async (courtId: string) => {
      const target = courts.find((c) => c.id === courtId);
      if (!target) return;
      const nextStatus: Court['status'] = target.status === 'active' ? 'maintenance' : 'active';
      const nextCondition = nextStatus === 'active' ? 'Sangat Baik' : 'Maintenance';

      if (isAdmin && cloudSeeded) {
        try {
          await updateDoc(doc(db, 'courts', courtId), {
            status: nextStatus,
            conditionLabel: nextCondition,
            maintenanceNote:
              nextStatus === 'maintenance' ? 'Perawatan Rutin Lapangan' : '',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `courts/${courtId}`);
        }
      }

      setCourts((prev) =>
        prev.map((c) =>
          c.id === courtId
            ? {
                ...c,
                status: nextStatus,
                conditionLabel: nextCondition,
                maintenanceNote:
                  nextStatus === 'maintenance'
                    ? c.maintenanceNote || 'Perawatan Rutin Lapangan'
                    : '',
              }
            : c,
        ),
      );
      pushAudit(
        'Bambang Pratama',
        'Toggle Status Lapangan',
        `${target.name} diubah ke ${nextStatus === 'active' ? 'Aktif Publik' : 'Maintenance'}.`,
      );
      showToast(
        `${target.name} kini berstatus ${nextStatus === 'active' ? 'Aktif Publik' : 'Maintenance'}.`,
        'info',
      );
    },
    [cloudSeeded, courts, isAdmin, pushAudit, showToast],
  );

  const upsertCourt = useCallback(
    async (courtInput: Omit<Court, 'createdAt' | 'updatedAt'>) => {
      const id = sanitizeId(courtInput.id);
      const exists = courts.some((c) => c.id === id);

      if (isAdmin && cloudSeeded) {
        try {
          const { id: _id, ...payload } = courtInput;
          if (exists) {
            await updateDoc(doc(db, 'courts', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'courts', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `courts/${id}`);
        }
      }

      setCourts((prev) => {
        if (exists) {
          return prev.map((c) => (c.id === id ? { ...c, ...courtInput } : c));
        }
        return [...prev, { ...courtInput, id }];
      });
      pushAudit('Bambang Pratama', exists ? 'Edit Lapangan' : 'Tambah Lapangan', courtInput.name);
      showToast(`Master data "${courtInput.name}" berhasil disimpan.`, 'success');
    },
    [cloudSeeded, courts, isAdmin, pushAudit, showToast],
  );

  const upsertPricingRule = useCallback(
    async (ruleInput: Omit<PricingRule, 'createdAt' | 'updatedAt'>) => {
      const id = sanitizeId(ruleInput.id);
      const exists = pricingRules.some((r) => r.id === id);

      if (isAdmin && cloudSeeded) {
        try {
          const { id: _id, ...payload } = ruleInput;
          if (exists) {
            await updateDoc(doc(db, 'pricingRules', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'pricingRules', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `pricingRules/${id}`);
        }
      }

      setPricingRules((prev) =>
        exists
          ? prev.map((r) => (r.id === id ? { ...r, ...ruleInput } : r))
          : [...prev, { ...ruleInput, id }],
      );
      pushAudit('Bambang Pratama', 'Update Matriks Tarif', `${ruleInput.name} (${ruleInput.timeRange})`);
      showToast(`Aturan tarif "${ruleInput.name}" diperbarui.`, 'success');
    },
    [cloudSeeded, isAdmin, pricingRules, pushAudit, showToast],
  );

  const upsertRentalAddon = useCallback(
    async (addonInput: Omit<RentalAddon, 'createdAt' | 'updatedAt'>) => {
      const id = sanitizeId(addonInput.id);
      const exists = rentalAddons.some((a) => a.id === id);

      if (isAdmin && cloudSeeded) {
        try {
          const { id: _id, ...payload } = addonInput;
          if (exists) {
            await updateDoc(doc(db, 'rentalAddons', id), {
              ...payload,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'rentalAddons', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `rentalAddons/${id}`);
        }
      }

      setRentalAddons((prev) =>
        exists
          ? prev.map((a) => (a.id === id ? { ...a, ...addonInput } : a))
          : [...prev, { ...addonInput, id }],
      );
      showToast(`Item sewa "${addonInput.name}" disimpan.`, 'success');
    },
    [cloudSeeded, isAdmin, rentalAddons, showToast],
  );

  const updateBookingSettings = useCallback(
    async (settingsInput: Omit<BookingSettings, 'updatedAt'>) => {
      const id = sanitizeId(settingsInput.id || 'default');
      if (isAdmin && cloudSeeded) {
        try {
          const { id: _id, ...payload } = settingsInput;
          await setDoc(doc(db, 'bookingSettings', id), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `bookingSettings/${id}`);
        }
      }
      setBookingSettings({ ...settingsInput, id });
      pushAudit(
        'Bambang Pratama',
        'Update Kebijakan Deposit',
        `Skema: ${settingsInput.minDpPolicy === 'dp50' ? 'Min. DP 50%' : 'Lunas 100%'}, Hold ${settingsInput.holdMinutes} mnt.`,
      );
      showToast('Kebijakan deposit & reschedule berhasil disimpan.', 'success');
    },
    [cloudSeeded, isAdmin, pushAudit, showToast],
  );

  const value: ArenaContextValue = {
    route,
    setRoute,
    customerSubTab,
    setCustomerSubTab,
    selectedDate,
    setSelectedDate,
    searchQuery,
    setSearchQuery,
    authReady,
    user,
    isAdmin,
    cloudSeeded,
    signInWithGoogle,
    signOutUser,
    seedCloudData,
    courts,
    pricingRules,
    rentalAddons,
    bookingSettings,
    bookings,
    slots,
    auditLogs,
    toasts,
    showToast,
    dismissToast,
    createBooking,
    confirmBookingPayment,
    rejectBooking,
    settleBookingCashier,
    checkInBooking,
    extendBookingHour,
    addEquipmentToBooking,
    cancelBooking,
    toggleCourtStatus,
    upsertCourt,
    upsertPricingRule,
    upsertRentalAddon,
    updateBookingSettings,
  };

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>;
}

export function useArena(): ArenaContextValue {
  const ctx = useContext(ArenaContext);
  if (!ctx) {
    throw new Error('useArena must be used within ArenaProvider');
  }
  return ctx;
}
