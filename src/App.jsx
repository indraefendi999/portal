import React, { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { invalidateCachePrefix } from './lib/cache';
import Navbar from './components/Navbar';
import KaryaModal from './components/KaryaModal';
import BerandaPage from './pages/BerandaPage';
import MadingPage from './pages/MadingPage';
import SpmbPage from './pages/SpmbPage';
import CekStatusPage from './pages/CekStatusPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('beranda');
  const [portalConfig, setPortalConfig] = useState(null);
  const [selectedKarya, setSelectedKarya] = useState(null);
  const [refreshSignal, setRefreshSignal] = useState(0);

  useEffect(() => {
    loadPortalConfig();
  }, []);

  async function loadPortalConfig() {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('pengaturanportal')
      .select('*')
      .eq('id', 1)
      .single();
    if (data) setPortalConfig(data);
  }

  function handleLikeSuccess(karyaId, newCount) {
    invalidateCachePrefix('beranda_');
    invalidateCachePrefix('mading_');
    setSelectedKarya((prev) =>
      prev && prev.id === karyaId ? { ...prev, jumlahlike: newCount } : prev
    );
    setRefreshSignal((s) => s + 1);
  }

  // Khusus Panel Admin: menggunakan Dashboard EdTech Biru (SidebarLayout)
  if (activeTab === 'admin') {
    return (
      <AdminPage
        portalConfig={portalConfig}
        onPortalConfigUpdated={loadPortalConfig}
        onBackToPublic={() => setActiveTab('beranda')}
      />
    );
  }

  // Tampilan Publik: tetap gaya Mading Kreatif Hangat (#FAF8F5)
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-slate-800">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        portalConfig={portalConfig}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {!isSupabaseConfigured && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Koneksi Supabase Belum Dikonfigurasi</p>
              <p className="mt-0.5 text-xs text-amber-800">
                Salin file <code>.env.example</code> menjadi <code>.env.local</code> (atau atur
                Environment Variables di Vercel) dengan <code>VITE_SUPABASE_URL</code> dan{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>, lalu jalankan <code>supabase/schema.sql</code>{' '}
                di SQL Editor Supabase.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'beranda' && (
          <BerandaPage
            portalConfig={portalConfig}
            onNavigate={setActiveTab}
            onSelectKarya={setSelectedKarya}
          />
        )}
        {activeTab === 'mading' && (
          <MadingPage
            onSelectKarya={setSelectedKarya}
            refreshSignal={refreshSignal}
          />
        )}
        {activeTab === 'spmb' && <SpmbPage portalConfig={portalConfig} />}
        {activeTab === 'cekstatus' && <CekStatusPage />}
      </main>

      <footer className="border-t border-stone-200 bg-white/80 py-5 text-center text-xs text-slate-500">
        <p>
          &copy; {new Date().getFullYear()}{' '}
          {portalConfig?.namasekolah || 'Portal Mading Digital & SPMB'} &bull; Akses Mudah dari HP
          &amp; Laptop
        </p>
      </footer>

      {selectedKarya && (
        <KaryaModal
          karya={selectedKarya}
          onClose={() => setSelectedKarya(null)}
          onLikeSuccess={handleLikeSuccess}
        />
      )}
    </div>
  );
}
