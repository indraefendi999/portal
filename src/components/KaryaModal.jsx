import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  MessageSquare,
  Send,
  User,
  ExternalLink,
  Calendar,
  Tag,
  Image as ImageIcon,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatTanggalId, getKategoriBadgeStyle } from '../utils/formatters';

export default function KaryaModal({ karya, onClose, onLikeSuccess }) {
  const [komentarList, setKomentarList] = useState([]);
  const [loadingKomentar, setLoadingKomentar] = useState(true);
  const [namaPengunjung, setNamaPengunjung] = useState('');
  const [isiKomentar, setIsiKomentar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [liking, setLiking] = useState(false);
  const [likeCount, setLikeCount] = useState(karya?.jumlahlike || 0);
  const [hasLiked, setHasLiked] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (!karya) return;
    setLikeCount(karya.jumlahlike || 0);
    const likedMap = JSON.parse(localStorage.getItem('likedKarya') || '{}');
    setHasLiked(Boolean(likedMap[karya.id]));
    fetchKomentar();
  }, [karya]);

  async function fetchKomentar() {
    if (!supabase || !karya) {
      setLoadingKomentar(false);
      return;
    }
    setLoadingKomentar(true);
    const { data, error } = await supabase
      .from('komentarkarya')
      .select('id, namapengunjung, isikomentar, dibuatpada')
      .eq('karyaid', karya.id)
      .eq('tampil', true)
      .order('dibuatpada', { ascending: false })
      .limit(50);

    if (!error && data) {
      setKomentarList(data);
    }
    setLoadingKomentar(false);
  }

  async function handleLike() {
    if (!supabase || liking || hasLiked) return;
    setLiking(true);
    const { data, error } = await supabase.rpc('increment_like_karya', {
      p_karya_id: karya.id,
    });
    if (!error && typeof data === 'number') {
      setLikeCount(data);
      setHasLiked(true);
      const likedMap = JSON.parse(localStorage.getItem('likedKarya') || '{}');
      likedMap[karya.id] = true;
      localStorage.setItem('likedKarya', JSON.stringify(likedMap));
      if (onLikeSuccess) onLikeSuccess(karya.id, data);
    }
    setLiking(false);
  }

  async function handleSubmitKomentar(e) {
    e.preventDefault();
    if (!supabase) return;
    const cleanNama = namaPengunjung.trim();
    const cleanIsi = isiKomentar.trim();
    if (!cleanNama || !cleanIsi) {
      setFeedbackMsg('Nama dan komentar wajib diisi.');
      return;
    }
    setSubmitting(true);
    setFeedbackMsg('');

    const { error } = await supabase.from('komentarkarya').insert([
      {
        karyaid: karya.id,
        namapengunjung: cleanNama.slice(0, 80),
        isikomentar: cleanIsi.slice(0, 400),
      },
    ]);

    if (error) {
      setFeedbackMsg('Gagal mengirim komentar: ' + error.message);
    } else {
      setNamaPengunjung('');
      setIsiKomentar('');
      setFeedbackMsg('Terima kasih! Komentar apresiasi Anda telah ditambahkan.');
      await fetchKomentar();
    }
    setSubmitting(false);
  }

  if (!karya) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ' +
                getKategoriBadgeStyle(karya.kategori)
              }
            >
              <Tag className="h-3 w-3" />
              {karya.kategori}
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500">
              {karya.kodekarya}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail karya"
            className="rounded-xl p-2 text-slate-500 hover:bg-stone-100 hover:text-slate-900 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body Scrollable */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Foto Karya */}
          {karya.fotourl ? (
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
              <img
                src={karya.fotourl}
                alt={karya.judul}
                className="max-h-96 w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-48 w-full items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 text-slate-400">
              <div className="flex flex-col items-center gap-2">
                <ImageIcon className="h-8 w-8" />
                <span className="text-xs font-medium">Tidak ada foto terlampir</span>
              </div>
            </div>
          )}

          {/* Judul & Info Pembuat */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl leading-snug">
              {karya.judul}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <User className="h-4 w-4 text-teal-700" />
                {karya.namasiswa} ({karya.kelas})
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-4 w-4" />
                {formatTanggalId(karya.dibuatpada)}
              </span>
            </div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {karya.deskripsi}
            </p>
          </div>

          {/* Aksi Like & Video Link */}
          <div className="flex flex-wrap items-center gap-3 border-y border-stone-200 py-4">
            <button
              type="button"
              onClick={handleLike}
              disabled={liking || hasLiked}
              className={
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ' +
                (hasLiked
                  ? 'bg-rose-50 text-rose-700 border border-rose-200 cursor-default'
                  : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm')
              }
            >
              <Heart className={'h-4 w-4 ' + (hasLiked ? 'fill-rose-600' : '')} />
              <span>{hasLiked ? 'Sudah Diapresiasi' : 'Beri Apresiasi'}</span>
              <span className="rounded-lg bg-black/10 px-2 py-0.5 text-xs">{likeCount}</span>
            </button>

            {karya.videourl && (
              <a
                href={karya.videourl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-stone-50 transition-colors"
              >
                <ExternalLink className="h-4 w-4 text-teal-700" />
                <span>Lihat Video / Demo Karya</span>
              </a>
            )}
          </div>

          {/* Bagian Komentar */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-teal-700" />
              <h3 className="text-base font-bold text-slate-900">
                Komentar &amp; Apresiasi ({komentarList.length})
              </h3>
            </div>

            <form
              onSubmit={handleSubmitKomentar}
              className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-3"
            >
              <input
                type="text"
                placeholder="Nama Anda (cth: Ibu Ani / Kakak Kelas)"
                value={namaPengunjung}
                onChange={(e) => setNamaPengunjung(e.target.value)}
                maxLength={80}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Tulis pesan dukungan atau apresiasi untuk karya ini..."
                  value={isiKomentar}
                  onChange={(e) => setIsiKomentar(e.target.value)}
                  maxLength={400}
                  className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Mengirim...' : 'Kirim'}</span>
                </button>
              </div>
              {feedbackMsg && (
                <p className="text-xs font-medium text-teal-800">{feedbackMsg}</p>
              )}
            </form>

            {loadingKomentar ? (
              <p className="text-sm text-slate-500">Memuat komentar...</p>
            ) : komentarList.length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada komentar. Jadilah yang pertama memberi apresiasi!
              </p>
            ) : (
              <div className="space-y-2.5">
                {komentarList.map((kom) => (
                  <div
                    key={kom.id}
                    className="rounded-xl border border-stone-200 bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-800">
                        {kom.namapengunjung}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatTanggalId(kom.dibuatpada)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{kom.isikomentar}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
