import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  ArrowRight,
  Heart,
  GraduationCap,
  RefreshCw,
  Layers,
  Calendar,
  Image as ImageIcon,
  LayoutGrid,
  SearchCheck,
  MessageCircle,
  Sparkles,
  PieChart,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getCachedData, setCachedData, invalidateCachePrefix } from '../lib/cache';
import {
  buildWhatsAppLink,
  formatTanggalId,
  getKategoriBadgeStyle,
} from '../utils/formatters';

const DONUT_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#F43F5E'];

export default function BerandaPage({ portalConfig, onNavigate, onSelectKarya }) {
  const [pengumuman, setPengumuman] = useState([]);
  const [karyaTerbaru, setKaryaTerbaru] = useState([]);
  const [kategoriStats, setKategoriStats] = useState([]);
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
        setKategoriStats(cached.data.kategoriStats || []);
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
        .limit(4),
      supabase
        .from('karyasiswa')
        .select(
          'id, kodekarya, judul, kategori, namasiswa, kelas, deskripsi, fotourl, videourl, jumlahlike, dibuatpada'
        )
        .order('dibuatpada', { ascending: false })
        .limit(6),
      supabase.from('karyasiswa').select('kategori, jumlahlike', { count: 'exact' }),
    ]);

    const annData = annRes.data || [];
    const karyaData = karyaRes.data || [];
    const allRows = countRes.data || [];
    const totalKarya = countRes.count || karyaData.length;
    const totalApresiasi = allRows.reduce((acc, row) => acc + (row.jumlahlike || 0), 0);

    // Hitung sebaran kategori secara real-time dari Supabase
    const katMap = new Map();
    for (const r of allRows) {
      const k = r.kategori || 'Lainnya';
      katMap.set(k, (katMap.get(k) || 0) + 1);
    }
    const katArray = Array.from(katMap.entries()).map(([name, count], idx) => ({
      name,
      count,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    const payload = {
      pengumuman: annData,
      karyaTerbaru: karyaData,
      kategoriStats: katArray,
      stats: { totalKarya, totalApresiasi },
    };

    setCachedData(cacheKey, payload);
    setPengumuman(annData);
    setKaryaTerbaru(karyaData);
    setKategoriStats(katArray);
    setStats(payload.stats);
    setLoading(false);
  }

  const waUrl = buildWhatsAppLink(
    portalConfig?.wapanitia || '6281234567890',
    'Halo Panitia SPMB, saya ingin bertanya tentang pendaftaran murid baru.'
  );

  const isBuka = (portalConfig?.statusspmb || 'Buka') === 'Buka';

  // Hitung segmen SVG Donut Chart
  const totalKatCount = kategoriStats.reduce((s, x) => s + x.count, 0);
  let cumulativePercent = 0;
  const donutSegments = kategoriStats.map((item) => {
    const pct = totalKatCount > 0 ? (item.count / totalKatCount) * 100 : 0;
    const seg = { ...item, pct, offset: cumulativePercent };
    cumulativePercent += pct;
    return seg;
  });

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* KOLOM KIRI / UTAMA */}
      <div className="space-y-6 xl:col-span-8">
        {/* Hero Banner Biru EdTech */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-800 via-blue-600 to-indigo-600 p-6 sm:p-8 text-white shadow-lg shadow-blue-600/15">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-100">
                Selamat Datang di Portal Resmi
              </p>
              <h2 className="text-2xl font-extrabold sm:text-3xl leading-tight">
                {portalConfig?.namasekolah || 'Mading Karya & SPMB'}
              </h2>
              <p className="text-sm text-blue-100 leading-relaxed">
                Jelajahi karya terbaik siswa-siswi kami atau lakukan pendaftaran murid baru secara online dengan cepat dan transparan.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('mading')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-blue-700 shadow-sm hover:bg-blue-50 transition-all duration-200"
                >
                  <span>Jelajahi Mading Karya</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Kartu Mini Highlight di Kanan Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 shrink-0">
              <div className="rounded-2xl bg-white/95 p-3.5 text-slate-900 shadow-md backdrop-blur-xs">
                <p className="text-[11px] font-bold uppercase text-slate-400">Status SPMB</p>
                <p className="mt-0.5 text-lg font-extrabold text-blue-700">
                  {isBuka ? 'Dibuka' : 'Ditutup'}
                </p>
              </div>
              <div className="rounded-2xl bg-white/95 p-3.5 text-slate-900 shadow-md backdrop-blur-xs">
                <p className="text-[11px] font-bold uppercase text-slate-400">Total Apresiasi</p>
                <p className="mt-0.5 text-lg font-extrabold text-emerald-600">
                  {loading ? '...' : stats.totalApresiasi} Suka
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Kartu Aksi Cepat (Biru, Hijau, Ungu, Oranye) */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          <div className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-blue-50/70 p-4 hover:shadow-md transition-all duration-200">
            <div className="space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                <LayoutGrid className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Mading Karya</h3>
              <p className="text-xs text-slate-600">Lihat etalase karya siswa</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mading')}
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
            >
              <span>Buka Galeri</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 hover:shadow-md transition-all duration-200">
            <div className="space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Daftar SPMB</h3>
              <p className="text-xs text-slate-600">Formulir murid baru online</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('spmb')}
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              <span>Daftar</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-violet-100 bg-violet-50/70 p-4 hover:shadow-md transition-all duration-200">
            <div className="space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
                <SearchCheck className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Cek Status</h3>
              <p className="text-xs text-slate-600">Pantau verifikasi berkas</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cekstatus')}
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 transition-colors"
            >
              <span>Periksa</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-amber-100 bg-amber-50/70 p-4 hover:shadow-md transition-all duration-200">
            <div className="space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                <MessageCircle className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Tanya Panitia</h3>
              <p className="text-xs text-slate-600">Konsultasi via WhatsApp</p>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600 transition-colors"
            >
              <span>Chat WA</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* Ringkasan Statistik & Grafik Sebaran Kategori */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">
              Ringkasan &amp; Sebaran Karya
            </h3>
            <button
              type="button"
              onClick={() => {
                invalidateCachePrefix('beranda_');
                loadBeranda(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={'h-3.5 w-3.5 ' + (loading ? 'animate-spin' : '')} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Grid Metrik 2-3 Kolom */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Layers className="h-4 w-4 text-blue-600" />
                <span>Total Karya</span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading ? '...' : stats.totalKarya}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Heart className="h-4 w-4 text-rose-500" />
                <span>Total Apresiasi</span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading ? '...' : stats.totalApresiasi}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <PieChart className="h-4 w-4 text-emerald-600" />
                <span>Kategori Aktif</span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {loading ? '...' : kategoriStats.length}
              </p>
            </div>
          </div>

          {/* Donut Chart SVG Real-time */}
          {kategoriStats.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4">
              <svg viewBox="0 0 36 36" className="h-32 w-32 shrink-0 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="5"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.name}
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="5"
                    strokeDasharray={seg.pct + ' ' + (100 - seg.pct)}
                    strokeDashoffset={-seg.offset}
                  />
                ))}
              </svg>
              <div className="flex-1 w-full space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Proporsi Karya per Kategori
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {donutSegments.map((seg) => (
                    <div
                      key={seg.name}
                      className="flex items-center justify-between rounded-xl bg-white px-3 py-1.5 border border-slate-200/70 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-slate-700">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.name}
                      </span>
                      <span className="font-bold text-slate-900">{seg.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Sorotan Karya Terbaru */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Sorotan Karya Siswa Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('mading')}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 sm:text-sm"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : karyaTerbaru.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Belum ada karya siswa yang dipublikasikan.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {karyaTerbaru.map((karya) => (
                <article
                  key={karya.id}
                  onClick={() => onSelectKarya(karya)}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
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
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={
                          'rounded-full border px-2.5 py-0.5 text-[10px] font-bold ' +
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
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                      {karya.judul}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {karya.namasiswa} &bull; {karya.kelas}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* PANEL SAMPING KANAN (Profil Sekolah, Jadwal SPMB, Pengumuman) */}
      <aside className="space-y-6 xl:col-span-4">
        {/* Kartu Profil Portal Sekolah */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shrink-0">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">
                {portalConfig?.namasekolah || 'Sekolah Nusantara Berkarya'}
              </p>
              <p className="text-xs text-slate-500">Portal Resmi Gelar Karya &amp; SPMB</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500">Status Penerimaan</span>
              <span className={isBuka ? 'text-emerald-600' : 'text-rose-600'}>
                {isBuka ? 'Aktif / Dibuka' : 'Ditutup'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={
                  'h-full rounded-full ' + (isBuka ? 'w-4/5 bg-blue-600' : 'w-full bg-slate-400')
                }
              />
            </div>
          </div>
        </div>

        {/* Kartu Jadwal / Agenda SPMB */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Jadwal Gelombang SPMB</h3>
            <button
              type="button"
              onClick={() => onNavigate('spmb')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Detail
            </button>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-blue-700 shadow-xs border border-blue-100">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900">Informasi Pelaksanaan</p>
              <p className="mt-1">
                {portalConfig?.infogelombang || 'Silakan cek menu Info & Daftar SPMB.'}
              </p>
            </div>
          </div>
        </div>

        {/* Kartu Pengumuman Mading */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-extrabold text-slate-900">Papan Pengumuman</h3>
          </div>

          {loading ? (
            <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
          ) : pengumuman.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada pengumuman aktif.</p>
          ) : (
            <div className="space-y-3">
              {pengumuman.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatTanggalId(item.dibuatpada)}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{item.judul}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.isi}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
