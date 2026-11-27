import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  ArrowRight,
  Sparkles,
  Heart,
  GraduationCap,
  RefreshCw,
  Layers,
  Calendar,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getCachedData, setCachedData, invalidateCachePrefix } from '../lib/cache';
import { formatTanggalId, getKategoriBadgeStyle } from '../utils/formatters';

export default function BerandaPage({ portalConfig, onNavigate, onSelectKarya }) {
  const [pengumuman, setPengumuman] = useState([]);
  const [karyaTerbaru, setKaryaTerbaru] = useState([]);
  const [stats, setStats] = useState({ totalKarya: 0, totalApresiasi: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBeranda();
  }, []);

  async function loadBeranda(forceRefresh = false) {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    const cacheKey = 'beranda_overview';
    if (!forceRefresh) {
      const cached = getCachedData(cacheKey);
      if (cached) {
        setPengumuman(cached.data.pengumuman);
        setKaryaTerbaru(cached.data.karyaTerbaru);
        setStats(cached.data.stats);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    const [annRes, karyaRes, countRes] = await Promise.all([
      supabase
        .from('pengumuman')
        .select('id, judul, isi, label, dibuatpada')
        .eq('aktif', true)
        .order('dibuatpada', { ascending: false })
        .limit(3),
      supabase
        .from('karyasiswa')
        .select(
          'id, kodekarya, judul, kategori, namasiswa, kelas, deskripsi, fotourl, videourl, jumlahlike, dibuatpada'
        )
        .order('dibuatpada', { ascending: false })
        .limit(6),
      supabase.from('karyasiswa').select('jumlahlike', { count: 'exact' }),
    ]);

    const annData = annRes.data || [];
    const karyaData = karyaRes.data || [];
    const totalKarya = countRes.count || karyaData.length;
    const totalApresiasi = (countRes.data || []).reduce(
      (acc, row) => acc + (row.jumlahlike || 0),
      0
    );

    const payload = {
      pengumuman: annData,
      karyaTerbaru: karyaData,
      stats: { totalKarya, totalApresiasi },
    };

    setCachedData(cacheKey, payload);
    setPengumuman(annData);
    setKaryaTerbaru(karyaData);
    setStats(payload.stats);
    setLoading(false);
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner Mading Digital (Warm & Creative Showcase) */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-teal-50 p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mading Digital &amp; Portal Resmi Sekolah</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl leading-tight">
            Etalase Kreativitas Siswa &amp; Penerimaan Murid Baru
          </h1>
          <p className="text-sm text-slate-600 sm:text-base leading-relaxed">
            Apresiasi langsung karya inovatif siswa-siswi{' '}
            <strong className="text-slate-800">
              {portalConfig?.namasekolah || 'Sekolah Kami'}
            </strong>{' '}
            atau lakukan pendaftaran SPMB secara online dengan mudah dari HP maupun Laptop.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('mading')}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-800 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <span>Jelajahi Mading Karya</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('spmb')}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-100/80 px-5 py-3 text-sm font-bold text-amber-950 hover:bg-amber-200/80 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <GraduationCap className="h-4 w-4" />
              <span>Daftar SPMB Online</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kartu Ringkasan Statistik (Grid 2-3 Kolom, Anti-Tumpuk Vertikal) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Karya Dipamerkan
            </span>
            <Layers className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {loading ? '...' : stats.totalKarya}
          </p>
          <p className="mt-1 text-xs text-slate-500">Karya aktif di mading</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Apresiasi
            </span>
            <Heart className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {loading ? '...' : stats.totalApresiasi}
          </p>
          <p className="mt-1 text-xs text-slate-500">Dukungan pengunjung</p>
        </div>

        <div className="col-span-2 md:col-span-1 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Status SPMB
            </span>
            <GraduationCap className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {portalConfig?.statusspmb === 'Buka' ? 'Dibuka' : 'Ditutup'}
          </p>
          <p className="mt-1 text-xs text-slate-500 line-clamp-1">
            {portalConfig?.infogelombang || 'Cek menu Info & Daftar SPMB'}
          </p>
        </div>
      </section>

      {/* Papan Pengumuman Mading */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Papan Pengumuman Mading
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              invalidateCachePrefix('beranda_');
              loadBeranda(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-stone-50 transition-colors"
          >
            <RefreshCw className={'h-3.5 w-3.5 ' + (loading ? 'animate-spin' : '')} />
            <span>Refresh Data</span>
          </button>
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        ) : pengumuman.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-slate-500">
            Belum ada pengumuman aktif saat ini.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pengumuman.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    {item.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Calendar className="h-3 w-3" />
                    {formatTanggalId(item.dibuatpada)}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                  {item.judul}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.isi}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Sorotan Karya Terbaru */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Sorotan Karya Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('mading')}
            className="inline-flex items-center gap-1 text-sm font-bold text-teal-700 hover:text-teal-900 transition-colors"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        ) : karyaTerbaru.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada karya siswa yang diunggah. Guru/Admin dapat mengunggah melalui Panel Admin.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {karyaTerbaru.map((karya) => (
              <article
                key={karya.id}
                onClick={() => onSelectKarya(karya)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                  {karya.fotourl ? (
                    <img
                      src={karya.fotourl}
                      alt={karya.judul}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-bold ' +
                        getKategoriBadgeStyle(karya.kategori)
                      }
                    >
                      {karya.kategori}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
                      <Heart className="h-3.5 w-3.5 fill-rose-600" />
                      {karya.jumlahlike || 0}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-800 transition-colors leading-snug">
                    {karya.judul}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    {karya.namasiswa} &bull; {karya.kelas}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
