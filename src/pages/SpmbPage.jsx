import React, { useState } from 'react';
import {
  GraduationCap,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  CalendarClock,
  AlertCircle,
  Send,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { JALUR_SPMB, buildWhatsAppLink } from '../utils/formatters';

const INITIAL_FORM = {
  namalengkap: '',
  asalsekolah: '',
  tempatlahir: '',
  tanggallahir: '',
  jeniskelamin: 'Laki-laki',
  namaortu: '',
  nowhatsapp: '',
  alamat: '',
  jalurpendaftaran: 'Reguler',
};

export default function SpmbPage({ portalConfig }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasilDaftar, setHasilDaftar] = useState(null);

  const isBuka = (portalConfig?.statusspmb || 'Buka') === 'Buka';
  const syaratList = (portalConfig?.syaratberkas || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Database Supabase belum terhubung. Hubungi admin sekolah.');
      return;
    }

    const cleanWa = form.nowhatsapp.replace(/\D/g, '');
    if (cleanWa.length < 9) {
      setErrorMsg('Nomor WhatsApp tidak valid (minimal 9 digit angka).');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const payload = {
      nopendaftaran: '', // Diisi otomatis oleh trigger PostgreSQL (SPMB-YYYYMM-XXX)
      namalengkap: form.namalengkap.trim(),
      asalsekolah: form.asalsekolah.trim(),
      tempatlahir: form.tempatlahir.trim(),
      tanggallahir: form.tanggallahir,
      jeniskelamin: form.jeniskelamin,
      namaortu: form.namaortu.trim(),
      nowhatsapp: cleanWa,
      alamat: form.alamat.trim(),
      jalurpendaftaran: form.jalurpendaftaran,
    };

    const { data, error } = await supabase
      .from('pendaftarspmb')
      .insert([payload])
      .select('nopendaftaran, namalengkap, jalurpendaftaran, statusverifikasi')
      .single();

    if (error) {
      setErrorMsg('Gagal mengirim pendaftaran: ' + error.message);
    } else {
      setHasilDaftar(data);
      setForm(INITIAL_FORM);
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-8">
      {/* Header Info SPMB */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Sistem Penerimaan Murid Baru (SPMB)</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl pt-1">
              Informasi &amp; Pendaftaran Online
            </h1>
          </div>
          <span
            className={
              'rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide ' +
              (isBuka
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-rose-100 text-rose-800 border border-rose-200')
            }
          >
            Status: {isBuka ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup'}
          </span>
        </div>

        {/* Grid 2 Kolom Info Jadwal & Syarat */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarClock className="h-4 w-4 text-teal-700" />
              <span>Jadwal &amp; Gelombang</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {portalConfig?.infogelombang || 'Informasi jadwal belum diatur oleh panitia.'}
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ClipboardList className="h-4 w-4 text-amber-600" />
              <span>Syarat Berkas Pendaftaran</span>
            </div>
            {syaratList.length > 0 ? (
              <ul className="space-y-1 text-sm text-slate-700 list-disc list-inside">
                {syaratList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Hubungi panitia untuk detail berkas.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bukti Sukses Pendaftaran */}
      {hasilDaftar ? (
        <div className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/70 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Pendaftaran Berhasil Dikirim!
              </h2>
              <p className="text-sm text-slate-600">
                Simpan Nomor Pendaftaran di bawah ini untuk pengecekan status berkas.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Nomor Pendaftaran Anda
            </p>
            <p className="text-2xl font-mono font-extrabold text-teal-800 sm:text-3xl">
              {hasilDaftar.nopendaftaran}
            </p>
            <p className="text-sm font-semibold text-slate-700">
              Nama: {hasilDaftar.namalengkap} &bull; Jalur: {hasilDaftar.jalurpendaftaran}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={buildWhatsAppLink(
                portalConfig?.wapanitia || '6281234567890',
                'Halo Panitia SPMB, saya sudah mendaftar online dengan Nomor Pendaftaran: ' +
                  hasilDaftar.nopendaftaran +
                  ' atas nama ' +
                  hasilDaftar.namalengkap +
                  '. Mohon info langkah verifikasi selanjutnya.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Konfirmasi via WhatsApp Panitia</span>
            </a>
            <button
              type="button"
              onClick={() => setHasilDaftar(null)}
              className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-stone-50"
            >
              Daftarkan Siswa Lain
            </button>
          </div>
        </div>
      ) : (
        /* Formulir Pendaftaran SPMB */
        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-extrabold text-slate-900">
            Formulir Pendaftaran Calon Murid Baru
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Lengkapi data dengan benar. Nomor pendaftaran dibuat otomatis setelah formulir dikirim.
          </p>

          {!isBuka ? (
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>
                Pendaftaran SPMB saat ini sedang ditutup. Silakan hubungi panitia melalui WhatsApp.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nama Lengkap Calon Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.namalengkap}
                    onChange={(e) => handleChange('namalengkap', e.target.value)}
                    placeholder="Sesuai Akta Kelahiran / Ijazah"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Asal Sekolah *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.asalsekolah}
                    onChange={(e) => handleChange('asalsekolah', e.target.value)}
                    placeholder="Contoh: SDN 01 Harapan"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Tempat Lahir *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tempatlahir}
                    onChange={(e) => handleChange('tempatlahir', e.target.value)}
                    placeholder="Kota / Kabupaten"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Tanggal Lahir *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.tanggallahir}
                    onChange={(e) => handleChange('tanggallahir', e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Jenis Kelamin *
                  </label>
                  <select
                    value={form.jeniskelamin}
                    onChange={(e) => handleChange('jeniskelamin', e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Jalur Pendaftaran *
                  </label>
                  <select
                    value={form.jalurpendaftaran}
                    onChange={(e) => handleChange('jalurpendaftaran', e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  >
                    {JALUR_SPMB.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nama Orang Tua / Wali *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.namaortu}
                    onChange={(e) => handleChange('namaortu', e.target.value)}
                    placeholder="Nama Ayah / Ibu / Wali"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nomor WhatsApp Aktif *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.nowhatsapp}
                    onChange={(e) => handleChange('nowhatsapp', e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Alamat Lengkap Domisili *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.alamat}
                  onChange={(e) => handleChange('alamat', e.target.value)}
                  placeholder="Jalan, RT/RW, Kelurahan, Kecamatan"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href={buildWhatsAppLink(
                    portalConfig?.wapanitia || '6281234567890',
                    'Halo Panitia SPMB, saya butuh bantuan pengisian formulir pendaftaran.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Butuh bantuan? Chat Panitia</span>
                </a>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 transition-all duration-200"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Mengirim Data...' : 'Kirim Pendaftaran SPMB'}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
