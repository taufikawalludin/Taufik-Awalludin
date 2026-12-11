import React from 'react';
import { ArenaProvider, useArena } from './context/ArenaContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminLayout } from './components/AdminLayout';
import { AdminDashboard } from './components/AdminDashboard';
import { ScheduleManager } from './components/ScheduleManager';
import { MasterDataManager } from './components/MasterDataManager';
import { CustomerPortal } from './components/CustomerPortal';
import { FinanceReports } from './components/FinanceReports';
import { ToastStack } from './components/BrandMark';

function ArenaRouter() {
  const { route, toasts, dismissToast } = useArena();

  return (
    <>
      {route === 'katalog-lapangan-dan-booking-pelanggan' ? (
        <CustomerPortal />
      ) : (
        <AdminLayout>
          {route === 'dashboard-operasional' && <AdminDashboard />}
          {route === 'jadwal-dan-reservasi' && <ScheduleManager />}
          {route === 'master-data-lapangan-dan-tarif' && <MasterDataManager />}
          {route === 'laporan-dan-transaksi' && <FinanceReports />}
        </AdminLayout>
      )}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ArenaProvider>
        <ArenaRouter />
      </ArenaProvider>
    </ErrorBoundary>
  );
}
