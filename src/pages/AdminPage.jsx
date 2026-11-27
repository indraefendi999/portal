import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  Search,
  Upload,
  Megaphone,
  Settings,
  Users,
  Layers,
  Save,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  ArrowLeft,
  ArrowRight,
  Heart,
  Calendar,
  PieChart,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { invalidateCachePrefix } from '../lib/cache';
import SidebarLayout from '../components/SidebarLayout';
import {
  KATEGORI_KARYA,
  STATUS_VERIFIKASI,
  exportToCsv,
  formatTanggalId,
  getKategoriBadgeStyle,
  getStatusBadgeStyle,
} from '../utils/formatters';

const SPMB_PAGE_SIZE = 10;
const DONUT_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#F43F5E'];

export default function AdminPage({ portalConfig, onPortalConfigUpdated, onBackToPublic }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState('overview');
  const [notice, setNotice] = useState('');

  // State Overview
  const [overviewStats, setOverviewStats] = useState({
    totalKarya: 0,
    totalApresiasi: 0,
    totalPendaftar: 0,
    menungguVerifikasi: 0,
  });
  const [kategoriStats, setKategoriStats] = useState([]);
  const [recentAnn, setRecentAnn] = useState([]);

  // State Karya
  const [karyaList, setKaryaList] = useState([]);
  const [karyaForm, setKaryaForm] = useState({
    judul: '',
    kategori: 'Teknologi',
    namasiswa: '',
    kelas: '',
    deskripsi: '',
    videourl: '',
  });
  const [fotoFile, setFotoFile] = useState(null);
  const [savingKarya, setSavingKarya] = useState(false);

  // State SPMB (Backend Search, Filter & Pagination)
  const [spmbList, setSpmbList] = useState([]);
  const [spmbTotal, setSpmbTotal] = useState(0);
  const [spmbPage, setSpmbPage] = useState(1);
  const [spmbSearch, setSpmbSearch] = useState('');
  const [spmbStatusFilter, setSpmbStatusFilter] = useState('Semua');
  const [loadingSpmb, setLoadingSpmb] = useState(false);

  // State Pengumuman & Komentar
  const [pengumumanList, setPengumumanList] = useState([]);
  const [annForm, setAnnForm] = useState({ judul: '', isi: '', label: 'Info' });
  const [komentarList, setKomentarList] = useState([]);

  // State Pengaturan
  const [configForm, setConfigForm] = useState({
    namasekolah: '',
    wapanitia: '',
    statusspmb: 'Buka',
    infogelombang: '',
    syaratberkas: '',
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession || null);
    });

    return () => listener?.subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    if (activeSubTab === 'overview') loadOverviewAdmin();
    if (activeSubTab === 'karya') loadKaryaAdmin();
    if (activeSubTab === 'spmb') loadSpmbAdmin();
    if (activeSubTab === 'pengumuman') loadPengumumanDanKomentar();
    if (activeSubTab === 'pengaturan') loadPengaturanAdmin();
  }, [session, activeSubTab, spmbPage, spmbStatusFilter]);

  async function handleLogin(e) {
    e.preventDefault();
    if (!supabase) return;
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setLoginError('Login gagal: ' + error.message);
    }
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  async function loadOverviewAdmin() {
    const [karyaRes, spmbCountRes, spmbPendingRes, annRes] = await Promise.all([
      supabase.from('karyasiswa').select('kategori, jumlahlike', { count: 'exact' }),
      supabase.from('pendaftarspmb').select('id', { count: 'exact', head: true }),
      supabase
        .from('pendaftarspmb')
        .select('id', { count: 'exact', head: true })
        .eq('statusverifikasi', 'Menunggu Verifikasi'),
      supabase
        .from('pengumuman')
        .select('id, judul, isi, label, dibuatpada')
        .order('dibuatpada', { ascending: false })
        .limit(3),
    ]);

    const rows = karyaRes.data || [];
    const totalKarya = karyaRes.count || rows.length;
    const totalApresiasi = rows.reduce((sum, r) => sum + (r.jumlahlike || 0), 0);

    const katMap = new Map();
    for (const r of rows) {
      const k = r.kategori || 'Lainnya';
      katMap.set(k, (katMap.get(k) || 0) + 1);
    }
    const katArr = Array.from(katMap.entries()).map(([name, count], idx) => ({
      name,
      count,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    setOverviewStats({
      totalKarya,
      totalApresiasi,
      totalPendaftar: spmbCountRes.count || 0,
      menungguVerifikasi: spmbPendingRes.count || 0,
    });
    setKategoriStats(katArr);
    setRecentAnn(annRes.data || []);
  }

  async function loadKaryaAdmin() {
    const { data } = await supabase
      .from('karyasiswa')
      .select('id, kodekarya, judul, kategori, namasiswa, kelas, jumlahlike, dibuatpada')
      .order('dibuatpada', { ascending: false })
      .limit(50);
    setKaryaList(data || []);
  }

  async function handleCreateKarya(e) {
    e.preventDefault();
    setSavingKarya(true);
    setNotice('');

    let uploadedUrl = '';
    if (fotoFile) {
      if (fotoFile.size > 2 * 1024 * 1024) {
        setNotice('Ukuran foto maksimal 2 MB.');
        setSavingKarya(false);
        return;
      }
      const ext = fotoFile.name.split('.').pop();
      const filePath = 'karya-' + Date.now() + '.' + ext;
      const { error: uploadErr } = await supabase.storage
        .from('karya-foto')
        .upload(filePath, fotoFile);

      if (uploadErr) {
        setNotice('Gagal upload foto: ' + uploadErr.message);
        setSavingKarya(false);
        return;
      }
      const { data: pub } = supabase.storage.from('karya-foto').getPublicUrl(filePath);
      uploadedUrl = pub?.publicUrl || '';
    }

    const { error } = await supabase.from('karyasiswa').insert([
      {
        kodekarya: '',
        judul: karyaForm.judul.trim(),
        kategori: karyaForm.kategori,
        namasiswa: karyaForm.namasiswa.trim(),
        kelas: karyaForm.kelas.trim(),
        deskripsi: karyaForm.deskripsi.trim(),
        fotourl: uploadedUrl || null,
        videourl: karyaForm.videourl.trim() || null,
      },
    ]);

    if (error) {
      setNotice('Gagal menyimpan karya: ' + error.message);
    } else {
      setNotice('Karya berhasil dipublikasikan ke Mading Digital!');
      setKaryaForm({
        judul: '',
        kategori: 'Teknologi',
        namasiswa: '',
        kelas: '',
        deskripsi: '',
        videourl: '',
      });
      setFotoFile(null);
      invalidateCachePrefix('beranda_');
      invalidateCachePrefix('mading_');
      loadKaryaAdmin();
    }
    setSavingKarya(false);
  }

  async function handleDeleteKarya(id) {
    if (!window.confirm('Yakin ingin menghapus karya ini dari mading?')) return;
    const { error } = await supabase.from('karyasiswa').delete().eq('id', id);
    if (!error) {
      invalidateCachePrefix('beranda_');
      invalidateCachePrefix('mading_');
      loadKaryaAdmin();
    }
  }

  async function loadSpmbAdmin(searchOverride) {
    setLoadingSpmb(true);
    const activeSearch = typeof searchOverride === 'string' ? searchOverride : spmbSearch;
    const from = (spmbPage - 1) * SPMB_PAGE_SIZE;
    const to = from + SPMB_PAGE_SIZE - 1;

    let query = supabase
      .from('pendaftarspmb')
      .select('*', { count: 'exact' })
      .order('dibuatpada', { ascending: false })
      .range(from, to);

    if (spmbStatusFilter !== 'Semua') {
      query = query.eq('statusverifikasi', spmbStatusFilter);
    }
    if (activeSearch.trim()) {
      const term = '%' + activeSearch.trim() + '%';
      query = query.or(
        'namalengkap.ilike.' + term + ',nopendaftaran.ilike.' + term + ',asalsekolah.ilike.' + term
      );
    }

    const { data, count } = await query;
    setSpmbList(data || []);
    setSpmbTotal(count || 0);
    setLoadingSpmb(false);
  }

  async function handleUpdateStatusSpmb(id, newStatus) {
    const { error } = await supabase
      .from('pendaftarspmb')
      .update({ statusverifikasi: newStatus })
      .eq('id', id);
    if (!error) {
      loadSpmbAdmin();
    }
  }

  async function handleExportCsv() {
    const { data } = await supabase
      .from('pendaftarspmb')
      .select(
        'nopendaftaran, namalengkap, asalsekolah, tempatlahir, tanggallahir, jeniskelamin, namaortu, nowhatsapp, alamat, jalurpendaftaran, statusverifikasi, dibuatpada'
      )
      .order('dibuatpada', { ascending: false });

    if (data && data.length > 0) {
      exportToCsv('data-pendaftar-spmb.csv', data);
    } else {
      setNotice('Belum ada data pendaftar untuk diekspor.');
    }
  }

  async function loadPengumumanDanKomentar() {
    const [annRes, komRes] = await Promise.all([
      supabase.from('pengumuman').select('*').order('dibuatpada', { ascending: false }).limit(20),
      supabase
        .from('komentarkarya')
        .select('id, namapengunjung, isikomentar, tampil, dibuatpada')
        .order('dibuatpada', { ascending: false })
        .limit(30),
    ]);
    setPengumumanList(annRes.data || []);
    setKomentarList(komRes.data || []);
  }

  async function handleCreatePengumuman(e) {
    e.preventDefault();
    const { error } = await supabase.from('pengumuman').insert([
      {
        judul: annForm.judul.trim(),
        isi: annForm.isi.trim(),
        label: annForm.label,
        aktif: true,
      },
    ]);
    if (!error) {
      setAnnForm({ judul: '', isi: '', label: 'Info' });
      invalidateCachePrefix('beranda_');
      loadPengumumanDanKomentar();
    }
  }

  async function handleDeletePengumuman(id) {
    await supabase.from('pengumuman').delete().eq('id', id);
    invalidateCachePrefix('beranda_');
    loadPengumumanDanKomentar();
  }

  async function handleDeleteKomentar(id) {
    await supabase.from('komentarkarya').delete().eq('id', id);
    loadPengumumanDanKomentar();
  }

  async function loadPengaturanAdmin() {
    const { data } = await supabase.from('pengaturanportal').select('*').eq('id', 1).single();
    if (data) {
      setConfigForm({
        namasekolah: data.namasekolah || '',
        wapanitia: data.wapanitia || '',
        statusspmb: data.statusspmb || 'Buka',
        infogelombang: data.infogelombang || '',
        syaratberkas: data.syaratberkas || '',
      });
    }
  }

  async function handleSavePengaturan(e) {
    e.preventDefault();
    const { error } = await supabase
      .from('pengaturanportal')
      .update({
        namasekolah: configForm.namasekolah.trim(),
        wapanitia: configForm.wapanitia.replace(/\D/g, ''),
        statusspmb: configForm.statusspmb,
        infogelombang: configForm.infogelombang.trim(),
        syaratberkas: configForm.syaratberkas,
      })
      .eq('id', 1);

    if (!error) {
      setNotice('Pengaturan portal berhasil disimpan!');
      if (onPortalConfigUpdated) onPortalConfigUpdated();
    } else {
      setNotice('Gagal menyimpan pengaturan: ' + error.message);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-xl my-12 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Supabase belum dikonfigurasi. Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
        <code>VITE_SUPABASE_ANON_KEY</code> terlebih dahulu.
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE] text-sm text-slate-500">
        Memeriksa sesi admin...
      </div>
    );
  }

  // Halaman Login Admin (Gaya EdTech Biru + tombol kembali ke Portal Publik)
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE] p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg shadow-blue-900/5 space-y-6">
          <button
            type="button"
            onClick={onBackToPublic}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Portal Mading</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-blue-950">Login Dashboard Admin</h1>
              <p className="text-xs text-slate-500">Masuk dengan akun Supabase Auth sekolah</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {loginError}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Admin
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sekolah.sch.id"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition-colors"
            >
              Masuk ke Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  const spmbTotalPages = Math.max(1, Math.ceil(spmbTotal / SPMB_PAGE_SIZE));
  const totalKatCount = kategoriStats.reduce((s, x) => s + x.count, 0);
  let cumulativePct = 0;
  const donutSegments = kategoriStats.map((item) => {
    const pct = totalKatCount > 0 ? (item.count / totalKatCount) * 100 : 0;
    const seg = { ...item, pct, offset: cumulativePct };
    cumulativePct += pct;
    return seg;
  });
  const isBuka = (portalConfig?.statusspmb || 'Buka') === 'Buka';

  return (
    <SidebarLayout
      activeSubTab={activeSubTab}
      onChangeSubTab={(tab) => {
        setActiveSubTab(tab);
        setNotice('');
      }}
      onBackToPublic={onBackToPublic}
      onLogout={handleLogout}
      userEmail={session.user.email}
      portalConfig={portalConfig}
      adminSearch={spmbSearch}
      onAdminSearchSubmit={(txt) => {
        setSpmbSearch(txt);
        setSpmbPage(1);
        setActiveSubTab('spmb');
        loadSpmbAdmin(txt);
      }}
    >
      {notice && (
        <div className="mb-5 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
          {notice}
        </div>
      )}

      {/* TAB 0: OVERVIEW DASHBOARD (Gaya Referensi EdTech Biru) */}
      {activeSubTab === 'overview' && (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            {/* Hero Banner Biru */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-800 via-blue-600 to-indigo-600 p-6 sm:p-8 text-white shadow-lg shadow-blue-600/15">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-100">
                    Selamat Datang Kembali, Admin!
                  </p>
                  <h2 className="text-2xl font-extrabold sm:text-3xl leading-tight">
                    Kendali Penuh Portal Sekolah
                  </h2>
                  <p className="text-sm text-blue-100 leading-relaxed">
                    Kelola karya siswa di Mading Digital, verifikasi pendaftar SPMB, dan perbarui pengumuman sekolah dari satu layar.
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('karya')}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-blue-700 shadow-sm hover:bg-blue-50 transition-all"
                    >
                      <span>Upload Karya Baru</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 shrink-0">
                  <div className="rounded-2xl bg-white/95 p-3.5 text-slate-900 shadow-md">
                    <p className="text-[11px] font-bold uppercase text-slate-400">Menunggu Verifikasi</p>
                    <p className="mt-0.5 text-lg font-extrabold text-blue-700">
                      {overviewStats.menungguVerifikasi} Pendaftar
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/95 p-3.5 text-slate-900 shadow-md">
                    <p className="text-[11px] font-bold uppercase text-slate-400">Total Apresiasi</p>
                    <p className="mt-0.5 text-lg font-extrabold text-emerald-600">
                      {overviewStats.totalApresiasi} Suka
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 4 Kartu Aksi Cepat (Biru, Hijau, Ungu, Oranye) */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              <div className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                    <Plus className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Tambah Karya</h3>
                  <p className="text-xs text-slate-600">Publikasikan ke mading</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('karya')}
                  className="mt-4 flex w-full items-center justify-between rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <span>Buka</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Users className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Data SPMB</h3>
                  <p className="text-xs text-slate-600">Verifikasi calon siswa</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('spmb')}
                  className="mt-4 flex w-full items-center justify-between rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <span>Kelola</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
                    <Download className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Export CSV</h3>
                  <p className="text-xs text-slate-600">Unduh rekap pendaftar</p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="mt-4 flex w-full items-center justify-between rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700"
                >
                  <span>Unduh</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                    <Settings className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Pengaturan</h3>
                  <p className="text-xs text-slate-600">Jadwal &amp; kontak WA</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('pengaturan')}
                  className="mt-4 flex w-full items-center justify-between rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
                >
                  <span>Atur</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>

            {/* Overview Statistik + Donut Chart Real-Time */}
            <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900">
                  Statistik Portal Real-Time
                </h3>
                <button
                  type="button"
                  onClick={loadOverviewAdmin}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Layers className="h-4 w-4 text-blue-600" />
                    <span>Total Karya</span>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {overviewStats.totalKarya}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Users className="h-4 w-4 text-emerald-600" />
                    <span>Total Pendaftar</span>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {overviewStats.totalPendaftar}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Heart className="h-4 w-4 text-rose-500" />
                    <span>Apresiasi Karya</span>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {overviewStats.totalApresiasi}
                  </p>
                </div>
              </div>

              {kategoriStats.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4">
                  <svg viewBox="0 0 36 36" className="h-32 w-32 shrink-0 -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#E2E8F0" strokeWidth="5" />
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
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <PieChart className="h-3.5 w-3.5 text-blue-600" />
                      <span>Sebaran Karya per Kategori</span>
                    </div>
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
          </div>

          {/* Panel Samping Kanan */}
          <aside className="space-y-6 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white font-extrabold text-lg">
                  {(session.user.email || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {portalConfig?.namasekolah || 'Admin Sekolah'}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{session.user.email}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">Status SPMB</span>
                  <span className={isBuka ? 'text-emerald-600' : 'text-rose-600'}>
                    {isBuka ? 'Dibuka' : 'Ditutup'}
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

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Jadwal Gelombang SPMB</h3>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('pengaturan')}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Ubah
                </button>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 flex items-start gap-3">
                <Calendar className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  {portalConfig?.infogelombang || 'Belum diatur.'}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Pengumuman Terbaru</h3>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('pengumuman')}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Kelola
                </button>
              </div>
              {recentAnn.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada pengumuman.</p>
              ) : (
                <div className="space-y-2.5">
                  {recentAnn.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3 space-y-1"
                    >
                      <span className="text-[10px] font-bold uppercase text-blue-700">{a.label}</span>
                      <p className="text-xs font-bold text-slate-900">{a.judul}</p>
                      <p className="text-[11px] text-slate-600 line-clamp-2">{a.isi}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 1: KELOLA KARYA */}
      {activeSubTab === 'karya' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateKarya}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 h-fit shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-extrabold text-slate-900">
                Tambah Karya Siswa Baru
              </h2>
            </div>

            <input
              type="text"
              required
              placeholder="Judul Karya *"
              value={karyaForm.judul}
              onChange={(e) => setKaryaForm({ ...karyaForm, judul: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={karyaForm.kategori}
                onChange={(e) => setKaryaForm({ ...karyaForm, kategori: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {KATEGORI_KARYA.filter((k) => k !== 'Semua').map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Kelas (cth: VIII-A) *"
                value={karyaForm.kelas}
                onChange={(e) => setKaryaForm({ ...karyaForm, kelas: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Nama Siswa / Kelompok *"
              value={karyaForm.namasiswa}
              onChange={(e) => setKaryaForm({ ...karyaForm, namasiswa: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />

            <textarea
              required
              rows={3}
              placeholder="Deskripsi singkat karya *"
              value={karyaForm.deskripsi}
              onChange={(e) => setKaryaForm({ ...karyaForm, deskripsi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />

            <input
              type="url"
              placeholder="Link Video YouTube / Drive (Opsional)"
              value={karyaForm.videourl}
              onChange={(e) => setKaryaForm({ ...karyaForm, videourl: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#F4F7FE] px-4 py-3 text-xs font-semibold text-slate-600 hover:border-blue-600">
              <Upload className="h-4 w-4 text-blue-600 shrink-0" />
              <span className="truncate">
                {fotoFile ? fotoFile.name : 'Pilih Foto Karya (JPG/PNG, maks 2MB)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={savingKarya}
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {savingKarya ? 'Mengunggah...' : 'Publikasikan ke Mading'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Daftar Karya ({karyaList.length})
              </h2>
              <button
                type="button"
                onClick={loadKaryaAdmin}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {karyaList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {item.kodekarya}
                      </span>
                      <span
                        className={
                          'rounded-full border px-2 py-0.5 text-[10px] font-bold ' +
                          getKategoriBadgeStyle(item.kategori)
                        }
                      >
                        {item.kategori}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{item.judul}</p>
                    <p className="text-xs text-slate-500">
                      {item.namasiswa} ({item.kelas}) &bull; {item.jumlahlike} Apresiasi
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteKarya(item.id)}
                    className="rounded-xl p-2 text-rose-600 hover:bg-rose-50 shrink-0"
                    title="Hapus karya"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PENDAFTAR SPMB */}
      {activeSubTab === 'spmb' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Data Pendaftar SPMB ({spmbTotal})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSpmbPage(1);
                  loadSpmbAdmin();
                }}
                className="relative"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama / no. daftar..."
                  value={spmbSearch}
                  onChange={(e) => setSpmbSearch(e.target.value)}
                  className="rounded-xl border border-slate-300 py-2 pl-8 pr-3 text-xs sm:text-sm"
                />
              </form>
              <select
                value={spmbStatusFilter}
                onChange={(e) => {
                  setSpmbStatusFilter(e.target.value);
                  setSpmbPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold sm:text-sm"
              >
                <option value="Semua">Semua Status</option>
                {STATUS_VERIFIKASI.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="fluid-table w-full text-left border-collapse">
              <thead className="bg-[#F4F7FE] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">No. Daftar &amp; Tanggal</th>
                  <th className="px-4 py-3">Calon Siswa &amp; Asal Sekolah</th>
                  <th className="px-4 py-3">Orang Tua &amp; WA</th>
                  <th className="px-4 py-3">Jalur</th>
                  <th className="px-4 py-3">Status Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loadingSpmb ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      Memuat data pendaftar...
                    </td>
                  </tr>
                ) : spmbList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      Belum ada data pendaftar.
                    </td>
                  </tr>
                ) : (
                  spmbList.map((row) => (
                    <tr key={row.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 align-top whitespace-normal">
                        <div className="font-mono font-bold text-blue-700">
                          {row.nopendaftaran}
                        </div>
                        <div className="text-xs text-slate-400">
                          {formatTanggalId(row.dibuatpada)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-normal">
                        <div className="font-bold text-slate-900">{row.namalengkap}</div>
                        <div className="text-xs text-slate-500">{row.asalsekolah}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-normal">
                        <div className="font-medium text-slate-800">{row.namaortu}</div>
                        <div className="text-xs font-mono text-slate-500">{row.nowhatsapp}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">{row.jalurpendaftaran}</td>
                      <td className="px-4 py-3.5 align-top">
                        <select
                          value={row.statusverifikasi}
                          onChange={(e) => handleUpdateStatusSpmb(row.id, e.target.value)}
                          className={
                            'rounded-xl border px-2.5 py-1.5 text-xs font-bold ' +
                            getStatusBadgeStyle(row.statusverifikasi)
                          }
                        >
                          {STATUS_VERIFIKASI.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {spmbTotal > SPMB_PAGE_SIZE && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                Halaman {spmbPage} dari {spmbTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={spmbPage <= 1}
                  onClick={() => setSpmbPage((p) => p - 1)}
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={spmbPage >= spmbTotalPages}
                  onClick={() => setSpmbPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PENGUMUMAN & MODERASI KOMENTAR */}
      {activeSubTab === 'pengumuman' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">Papan Pengumuman Mading</h2>
            <form onSubmit={handleCreatePengumuman} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Judul Pengumuman"
                  value={annForm.judul}
                  onChange={(e) => setAnnForm({ ...annForm, judul: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={annForm.label}
                  onChange={(e) => setAnnForm({ ...annForm, label: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Info">Info</option>
                  <option value="SPMB">SPMB</option>
                  <option value="Gelar Karya">Gelar Karya</option>
                  <option value="Agenda">Agenda</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                placeholder="Isi pengumuman..."
                value={annForm.isi}
                onChange={(e) => setAnnForm({ ...annForm, isi: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                + Tambah Pengumuman
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {pengumumanList.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-blue-700">{p.label}</span>
                    <p className="text-sm font-bold text-slate-800">{p.judul}</p>
                    <p className="text-xs text-slate-600">{p.isi}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePengumuman(p.id)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-extrabold text-slate-900">Moderasi Komentar Terbaru</h2>
            </div>
            <div className="space-y-2">
              {komentarList.map((k) => (
                <div
                  key={k.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-800">{k.namapengunjung}</p>
                    <p className="text-xs text-slate-600">{k.isikomentar}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteKomentar(k.id)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    title="Hapus komentar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PENGATURAN PORTAL */}
      {activeSubTab === 'pengaturan' && (
        <form
          onSubmit={handleSavePengaturan}
          className="max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
        >
          <h2 className="text-base font-extrabold text-slate-900">Pengaturan Identitas &amp; SPMB</h2>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nama Sekolah</label>
            <input
              type="text"
              required
              value={configForm.namasekolah}
              onChange={(e) => setConfigForm({ ...configForm, namasekolah: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                No. WhatsApp Panitia (format 628...)
              </label>
              <input
                type="text"
                required
                value={configForm.wapanitia}
                onChange={(e) => setConfigForm({ ...configForm, wapanitia: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Status SPMB</label>
              <select
                value={configForm.statusspmb}
                onChange={(e) => setConfigForm({ ...configForm, statusspmb: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="Buka">Buka</option>
                <option value="Tutup">Tutup</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Info Jadwal Gelombang SPMB
            </label>
            <input
              type="text"
              value={configForm.infogelombang}
              onChange={(e) => setConfigForm({ ...configForm, infogelombang: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Syarat Berkas (1 baris per poin)
            </label>
            <textarea
              rows={4}
              value={configForm.syaratberkas}
              onChange={(e) => setConfigForm({ ...configForm, syaratberkas: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </form>
      )}
    </SidebarLayout>
  );
}
