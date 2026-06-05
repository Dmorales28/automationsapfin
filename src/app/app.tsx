'use client';

import '@/index.css';
import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { FinancialDataProvider } from '@/app/context/FinancialDataContext';
import { FilterProvider } from '@/app/context/FilterContext';
import NavBar from '@/app/components/NavBar';
import FilterBar from '@/app/components/FilterBar';
import UploadModal from '@/app/components/UploadModal';
import DashboardPage from '@/app/pages/DashboardPage';
import RestReportPage from '@/app/pages/RestReportPage';
import TrabajoPage from '@/app/pages/TrabajoPaget';
import MatrizPage from '@/app/pages/MatrizPage';
import UsersPage from '@/app/pages/UsersPage';
import PeriodsPage from '@/app/pages/PeriodsPage';
import { useFinancialData } from '@/app/context/FinancialDataContext';

function AppShell() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const { activeSnapshot } = useFinancialData();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <NavBar onUploadClick={() => setUploadOpen(true)} />

      {/* Filter bar — shown only when data is loaded */}
      {activeSnapshot && <FilterBar />}

      <main className="flex-1 flex flex-col">
        <Routes>
          <Route path="/" element={<DashboardPage onUploadClick={() => setUploadOpen(true)} />} />
          <Route path="/rest-report" element={<RestReportPage onUploadClick={() => setUploadOpen(true)} />} />
          <Route path="/trabajo" element={<TrabajoPage onUploadClick={() => setUploadOpen(true)} />} />
          <Route path="/matriz" element={<MatrizPage onUploadClick={() => setUploadOpen(true)} />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/periods" element={<PeriodsPage onUploadClick={() => setUploadOpen(true)} />} />
        </Routes>
      </main>

      <footer className="border-t py-3 px-6 text-center text-xs text-muted-foreground">
        Integración futura: conexión directa SAP S/4Hana Cloud Private &mdash; actualmente impulsado por carga de Excel.
      </footer>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <FinancialDataProvider>
        <FilterProvider>
          <AppShell />
        </FilterProvider>
      </FinancialDataProvider>
    </BrowserRouter>
  );
}

export default App;
