import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  LayoutGrid,
  GraduationCap,
  MoreVertical,
  SearchCheck,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { buildWhatsAppLink } from '../utils/formatters';

export default function Navbar({ activeTab, onChangeTab, portalConfig }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const primaryTabs = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'mading', label: 'Mading Karya', icon: LayoutGrid },
    { id: 'spmb', label: 'Info & Daftar SPMB', icon: GraduationCap },
  ];

  const waUrl = buildWhatsAppLink(
    portalConfig?.wapanitia || '6281234567890',
    'Halo Panitia SPMB & Gelar Karya ' +
      (portalConfig?.namasekolah || 'Sekolah') +
      ', saya ingin bertanya informasi lebih lanjut.'
  );

  function handleSelect(tabId) {
    onChangeTab(tabId);
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleSelect('beranda')}
          className="group flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-xl p-1 -ml-1 transition-all duration-200"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm group-hover:bg-teal-800 transition-colors">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base leading-tight">
              {portalConfig?.namasekolah || 'Portal Mading & SPMB'}
            </p>
            <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
              Gelar Karya Siswa &amp; Penerimaan Murid Baru
            </p>
          </div>
        </button>

        {/* Desktop Nav + Right Overflow Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Navigasi Utama">
            {primaryTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelect(tab.id)}
                  className={
                    'flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ' +
                    (isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-stone-200/70 hover:text-slate-900')
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Tombol Overflow Menu (Lainnya) */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Menu lainnya"
              className={
                'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ' +
                (menuOpen || activeTab === 'cekstatus' || activeTab === 'admin'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-stone-300 bg-white text-slate-700 hover:border-stone-400 hover:bg-stone-50')
              }
            >
              {menuOpen ? <X className="h-4 w-4" /> : <MoreVertical className="h-4 w-4" />}
              <span className="hidden sm:inline">Lainnya</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-stone-200 bg-white p-2 shadow-xl ring-1 ring-black/5">
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Layanan Tambahan
                </div>
                <button
                  type="button"
                  onClick={() => handleSelect('cekstatus')}
                  className={
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ' +
                    (activeTab === 'cekstatus'
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-700 hover:bg-stone-100')
                  }
                >
                  <SearchCheck className="h-4 w-4 text-teal-700" />
                  <span>Cek Status SPMB</span>
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat WA Panitia</span>
                </a>
                <div className="my-1.5 border-t border-stone-100" />
                <button
                  type="button"
                  onClick={() => handleSelect('admin')}
                  className={
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ' +
                    (activeTab === 'admin'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-stone-100')
                  }
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Panel Admin / Guru</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom-Style Secondary Bar inside Header for Primary Tabs */}
      <div className="flex md:hidden border-t border-stone-200/70 bg-white/80 px-2 py-1.5 gap-1">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              className={
                'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition-all duration-200 ' +
                (isActive
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-stone-100')
              }
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.id === 'spmb' ? 'Daftar SPMB' : tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
