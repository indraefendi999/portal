import React, { useState } from 'react';
import { SearchCheck, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { formatTanggalId, getStatusBadgeStyle } from '../utils/formatters';

export default function CekStatusPage() {
  const [noPendaftaran, setNoPendaftaran] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleCek(e) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Database Supabase belum terhubung.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setHasil(null);

    const { data, error } = await supabase.rpc('cek_status_spmb', {
      p_nopendaftaran: noPendaftaran.trim(),
      p_tanggallahir: tanggalLahir,
    });

    if (error) {
      setErrorMsg('Terjadi kesalahan: ' + error.message);
    } else if (!data || data.length === 0) {
      setErrorMsg(
        'Data tidak ditemukan. Pastikan Nomor Pendaftaran dan Tanggal Lahir sudah sesuai.'
      );
    } else {
      setHasil(data[0]);
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <SearchCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Cek Status Pendaftaran SPMB
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Masukkan Nomor Pendaftaran dan Tanggal Lahir calon siswa.
            </p>
          </div>
        </div>

        <form onSubmit={handleCek} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Nomor Pendaftaran
            </label>
            <input
              type="text"
              required
              value={noPendaftaran}
              onChange={(e) => setNoPendaftaran(e.target.value)}
              placeholder="Contoh: SPMB-202611-001"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Tanggal Lahir Calon Siswa
            </label>
            <input
              type="date"
              required
              value={tanggalLahir}
              onChange={(e) => setTanggalLahir(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            {loading ? 'Memeriksa Data...' : 'Periksa Status Sekarang'}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {hasil && (
          <div className="mt-6 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-extrabold text-teal-800">
                {hasil.nopendaftaran}
              </span>
              <span
                className={
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ' +
                  getStatusBadgeStyle(hasil.statusverifikasi)
                }
              >
                {hasil.statusverifikasi === 'Diterima' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {hasil.statusverifikasi}
              </span>
            </div>
            <div className="grid gap-1 text-sm text-slate-700">
              <p>
                <strong>Nama Lengkap:</strong> {hasil.namalengkap}
              </p>
              <p>
                <strong>Asal Sekolah:</strong> {hasil.asalsekolah}
              </p>
              <p>
                <strong>Jalur:</strong> {hasil.jalurpendaftaran}
              </p>
              <p>
                <strong>Tanggal Daftar:</strong> {formatTanggalId(hasil.dibuatpada)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
