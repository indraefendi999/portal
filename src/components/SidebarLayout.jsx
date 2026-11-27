import React, { useState } from 'react';
import {
  Home,
  LayoutGrid,
  GraduationCap,
  SearchCheck,
  MessageCircle,
  ShieldCheck,
  Search,
  Bell,
  Menu,
  X,
  Sparkles,
  Phone,
  Globe,
  MapPin,
} from 'lucide-react';
import { buildWhatsAppLink } from '../utils/formatters';

export default function SidebarLayout({
  activeTab,
  onChangeTab,
  portalConfig,
  globalSearch,
  onGlobalSearchSubmit,
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchText, setSearchText] = useState(globalSearch || '');

  const navItems = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'mading', label: 'Mading Karya', icon: LayoutGrid },
    { id: 'spmb', label: 'Info & Daftar SPMB', icon: GraduationCap },
    { id: 'cekstatus', label: 'Cek Status SPMB', icon: SearchCheck },
    { id: 'admin', label: 'Panel Admin', icon: ShieldCheck },
  ];

  const waUrl = buildWhatsAppLink(
    portalConfig?.wapanitia || '6281234567890',
    'Halo Panitia SPMB & Gelar Karya ' +
      (portalConfig?.namasekolah || 'Sekolah') +
      ', saya ingin bertanya informasi lebih lanjut.'
  );

  function handleSelect(tabId) {
    onChangeTab(tabId);
    setDrawerOpen(false);
  }

  function handleSearchForm(e) {
    e.preventDefault();
    if (onGlobalSearchSubmit) {
      onGlobalSearchSubmit(searchText);
    }
  }

  const pageTitles = {
    beranda: {
      title: portalConfig?.namasekolah || 'Portal Mading & SPMB',
      subtitle: 'Gelar Karya Siswa & Penerimaan Murid Baru',
    },
    mading: {
      title: 'Mading Digital Karya Siswa',
      subtitle: 'Apresiasi kreativitas dan inovasi siswa-siswi',
    },
    spmb: {
      title: 'Informasi & Pendaftaran SPMB',
      subtitle: 'Sistem Penerimaan Murid Baru Online',
    },
    cekstatus: {
      title: 'Cek Status Pendaftaran',
      subtitle: 'Pantau hasil verifikasi berkas SPMB secara mandiri',
    },
    admin: {
      title: 'Panel Admin & Panitia',
      subtitle: 'Kelola karya siswa, pendaftar SPMB, dan pengumuman',
    },
  };

  const currentHeader = pageTitles[activeTab] || pageTitles.beranda;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FE] text-slate-800">
      <div className="flex flex-1">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:justify-between border-r border-slate-200/80 bg-white px-4 py-5 shrink-0">
          <div className="space-y-6">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => handleSelect('beranda')}
              className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold tracking-tight text-blue-950 leading-tight truncate">
                  {portalConfig?.namasekolah || 'Portal Sekolah'}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">
                  Mading &amp; SPMB
                </p>
              </div>
            </button>

            {/* Menu Vertikal */}
            <nav className="space-y-1.5" aria-label="Menu Sidebar">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={
                      'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
                      (isActive
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/20'
                        : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700')
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Chat WA Panitia</span>
              </a>
            </nav>
          </div>

          {/* Kartu Tagline Bawah Sidebar */}
          <div className="mt-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/70 p-4">
            <p className="text-xs font-extrabold text-blue-900">
              Berkarya. Berprestasi. Maju.
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              Wadah resmi apresiasi karya siswa dan pendaftaran murid baru yang transparan.
            </p>
          </div>
        </aside>

        {/* Mobile Drawer Overlay */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="flex w-72 max-w-[82vw] flex-col justify-between bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-extrabold text-slate-900">Menu Portal</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={
                          'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ' +
                          (isActive
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700')
                        }
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat WA Panitia</span>
                  </a>
                </nav>
              </div>
            </div>
          </div>
        )}

        {/* Kolom Kanan (Header + Konten Utama) */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header Atas */}
          <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-base font-extrabold text-blue-950 sm:text-xl truncate">
                    {currentHeader.title}
                  </h1>
                  <p className="hidden sm:block text-xs text-slate-500 truncate">
                    {currentHeader.subtitle}
                  </p>
                </div>
              </div>

              {/* Search Global + Aksi Kanan */}
              <div className="flex items-center gap-2 sm:gap-3">
                <form onSubmit={handleSearchForm} className="relative hidden md:block w-64">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari karya siswa..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-[#F4F7FE] py-2 pl-10 pr-4 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </form>

                <button
                  type="button"
                  onClick={() => handleSelect('beranda')}
                  title="Lihat Pengumuman"
                  className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect('admin')}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    A
                  </div>
                  <span className="hidden sm:inline text-xs font-bold text-slate-700">
                    Admin
                  </span>
                </button>
              </div>
            </div>
          </header>

          {/* Konten Utama */}
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>

      {/* Footer Biru Solid (Sesuai Referensi EdTech) */}
      <footer className="bg-[#0B3B91] text-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-100">
              <Globe className="h-3.5 w-3.5" />
              {portalConfig?.namasekolah || 'Portal Mading & SPMB'}
            </span>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-blue-200"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>+{portalConfig?.wapanitia || '6281234567890'}</span>
            </a>
            <span className="inline-flex items-center gap-1.5 text-blue-100">
              <MapPin className="h-3.5 w-3.5" />
              <span>Akses Responsif HP &amp; Laptop</span>
            </span>
          </div>
          <p className="text-blue-200">
            &copy; {new Date().getFullYear()} {portalConfig?.namasekolah || 'Sekolah'}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
