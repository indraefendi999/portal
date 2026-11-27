import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  LogOut,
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
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { invalidateCachePrefix } from '../lib/cache';
import {
  KATEGORI_KARYA,
  STATUS_VERIFIKASI,
  exportToCsv,
  formatTanggalId,
  getKategoriBadgeStyle,
  getStatusBadgeStyle,
} from '../utils/formatters';

const SPMB_PAGE_SIZE = 10;

export default function AdminPage({ onPortalConfigUpdated }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeSubTab, setActiveSubTab] = useState('karya');
  const [notice, setNotice] = useState('');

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
        kodekarya: '', // Diisi otomatis oleh trigger PostgreSQL (KRY-YYYYMM-XXX)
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

  async function loadSpmbAdmin() {
    setLoadingSpmb(true);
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
    if (spmbSearch.trim()) {
      const term = '%' + spmbSearch.trim() + '%';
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
      <div className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Supabase belum dikonfigurasi. Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
        <code>VITE_SUPABASE_ANON_KEY</code> terlebih dahulu.
      </div>
    );
  }

  if (authLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Memeriksa sesi admin...</div>;
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Login Panel Admin / Guru</h1>
            <p className="text-xs text-slate-500">Masuk dengan akun Supabase Auth sekolah</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
          >
            Masuk ke Dashboard
          </button>
        </form>
      </div>
    );
  }

  const spmbTotalPages = Math.max(1, Math.ceil(spmbTotal / SPMB_PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Header Admin */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-5 sm:p-6">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            Panel Admin &amp; Panitia SPMB
          </h1>
          <p className="text-xs text-slate-500">Login sebagai: {session.user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-stone-100"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>

      {/* Navigasi Sub-Tab Admin */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'karya', label: 'Kelola Karya', icon: Layers },
          { id: 'spmb', label: 'Pendaftar SPMB', icon: Users },
          { id: 'pengumuman', label: 'Pengumuman & Komentar', icon: Megaphone },
          { id: 'pengaturan', label: 'Pengaturan Portal', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveSubTab(tab.id);
                setNotice('');
              }}
              className={
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm transition-all ' +
                (active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700')
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
          {notice}
        </div>
      )}

      {/* TAB 1: KELOLA KARYA */}
      {activeSubTab === 'karya' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateKarya}
            className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-teal-700" />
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={karyaForm.kategori}
                onChange={(e) => setKaryaForm({ ...karyaForm, kategori: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Nama Siswa / Kelompok *"
              value={karyaForm.namasiswa}
              onChange={(e) => setKaryaForm({ ...karyaForm, namasiswa: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />

            <textarea
              required
              rows={3}
              placeholder="Deskripsi singkat karya *"
              value={karyaForm.deskripsi}
              onChange={(e) => setKaryaForm({ ...karyaForm, deskripsi: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />

            <input
              type="url"
              placeholder="Link Video YouTube / Drive (Opsional)"
              value={karyaForm.videourl}
              onChange={(e) => setKaryaForm({ ...karyaForm, videourl: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-stone-300 bg-[#FAF8F5] px-4 py-3 text-xs font-semibold text-slate-600 hover:border-teal-600">
              <Upload className="h-4 w-4 text-teal-700 shrink-0" />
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
              className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {savingKarya ? 'Mengunggah...' : 'Publikasikan ke Mading'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Daftar Karya ({karyaList.length})
              </h2>
              <button
                type="button"
                onClick={loadKaryaAdmin}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {karyaList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 p-3.5"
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
        <div className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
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
                  className="rounded-xl border border-stone-300 py-2 pl-8 pr-3 text-xs sm:text-sm"
                />
              </form>
              <select
                value={spmbStatusFilter}
                onChange={(e) => {
                  setSpmbStatusFilter(e.target.value);
                  setSpmbPage(1);
                }}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold sm:text-sm"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-stone-200">
            <table className="fluid-table w-full text-left border-collapse">
              <thead className="bg-[#FAF8F5] text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">No. Daftar &amp; Tanggal</th>
                  <th className="px-4 py-3">Calon Siswa &amp; Asal Sekolah</th>
                  <th className="px-4 py-3">Orang Tua &amp; WA</th>
                  <th className="px-4 py-3">Jalur</th>
                  <th className="px-4 py-3">Status Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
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
                    <tr key={row.id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3.5 align-top whitespace-normal">
                        <div className="font-mono font-bold text-teal-800">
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
                  className="rounded-lg border border-stone-300 p-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={spmbPage >= spmbTotalPages}
                  onClick={() => setSpmbPage((p) => p + 1)}
                  className="rounded-lg border border-stone-300 p-1.5 disabled:opacity-40"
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
          <div className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">Papan Pengumuman Mading</h2>
            <form onSubmit={handleCreatePengumuman} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Judul Pengumuman"
                  value={annForm.judul}
                  onChange={(e) => setAnnForm({ ...annForm, judul: e.target.value })}
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <select
                  value={annForm.label}
                  onChange={(e) => setAnnForm({ ...annForm, label: e.target.value })}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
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
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                + Tambah Pengumuman
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {pengumumanList.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-stone-200 p-3"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-amber-700">{p.label}</span>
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

          <div className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-teal-700" />
              <h2 className="text-base font-extrabold text-slate-900">Moderasi Komentar Terbaru</h2>
            </div>
            <div className="space-y-2">
              {komentarList.map((k) => (
                <div
                  key={k.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-stone-200 p-3"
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
          className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold text-slate-900">Pengaturan Identitas &amp; SPMB</h2>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Nama Sekolah</label>
            <input
              type="text"
              required
              value={configForm.namasekolah}
              onChange={(e) => setConfigForm({ ...configForm, namasekolah: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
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
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Status SPMB</label>
              <select
                value={configForm.statusspmb}
                onChange={(e) => setConfigForm({ ...configForm, statusspmb: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </form>
      )}
    </div>
  );
}
