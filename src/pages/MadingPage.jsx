import React, { useState, useEffect } from 'react';
import {
  Search,
  Heart,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  User,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getCachedData, setCachedData, invalidateCachePrefix } from '../lib/cache';
import { KATEGORI_KARYA, getKategoriBadgeStyle } from '../utils/formatters';

const PAGE_SIZE = 9;

export default function MadingPage({ onSelectKarya, refreshSignal, initialSearch = '' }) {
  const [kategori, setKategori] = useState('Semua');
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(initialSearch);
    setSearchQuery(initialSearch);
    setPage(1);
  }, [initialSearch]);

  useEffect(() => {
    fetchKarya(false);
  }, [kategori, searchQuery, page, refreshSignal]);

  async function fetchKarya(forceRefresh = false) {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    const cacheKey = 'mading_' + kategori + '_' + searchQuery + '_p' + page;
    if (!forceRefresh) {
      const cached = getCachedData(cacheKey);
      if (cached) {
        setItems(cached.data.items);
        setTotalCount(cached.data.totalCount);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
      .from('karyasiswa')
      .select(
        'id, kodekarya, judul, kategori, namasiswa, kelas, deskripsi, fotourl, videourl, jumlahlike, dibuatpada',
        { count: 'exact' }
      )
      .order('dibuatpada', { ascending: false })
      .range(from, to);

    if (kategori !== 'Semua') {
      query = query.eq('kategori', kategori);
    }

    if (searchQuery.trim()) {
      const term = '%' + searchQuery.trim() + '%';
      query = query.or(
        'judul.ilike.' + term + ',namasiswa.ilike.' + term + ',kelas.ilike.' + term
      );
    }

    const { data, count, error } = await query;
    if (!error) {
      const payload = { items: data || [], totalCount: count || 0 };
      setCachedData(cacheKey, payload);
      setItems(payload.items);
      setTotalCount(payload.totalCount);
    }
    setLoading(false);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Mading Digital Gelar Karya
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Klik kartu karya untuk melihat detail, memberikan apresiasi, atau menulis komentar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari judul, siswa, kelas..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </form>
          <button
            type="button"
            onClick={() => {
              invalidateCachePrefix('mading_');
              fetchKarya(true);
            }}
            title="Refresh Data"
            className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white p-2.5 text-slate-600 hover:bg-stone-50 transition-colors"
          >
            <RefreshCw className={'h-4 w-4 ' + (loading ? 'animate-spin' : '')} />
          </button>
        </div>
      </div>

      {/* Filter Kategori */}
      <div className="flex flex-wrap gap-2">
        {KATEGORI_KARYA.map((kat) => {
          const active = kategori === kat;
          return (
            <button
              key={kat}
              type="button"
              onClick={() => {
                setKategori(kat);
                setPage(1);
              }}
              className={
                'rounded-full px-4 py-1.5 text-xs font-bold transition-all duration-200 sm:text-sm ' +
                (active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700')
              }
            >
              {kat}
            </button>
          );
        })}
      </div>

      {/* Grid Karya */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-700">Karya tidak ditemukan</p>
          <p className="mt-1 text-sm text-slate-500">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((karya) => (
            <article
              key={karya.id}
              onClick={() => onSelectKarya(karya)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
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
                    <ImageIcon className="h-9 w-9" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-bold ' +
                        getKategoriBadgeStyle(karya.kategori)
                      }
                    >
                      {karya.kategori}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-slate-400">
                      {karya.kodekarya}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 group-hover:text-teal-800 transition-colors leading-snug">
                    {karya.judul}
                  </h2>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {karya.deskripsi}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <User className="h-3.5 w-3.5 text-teal-700" />
                    {karya.namasiswa} ({karya.kelas})
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                    <Heart className="h-3.5 w-3.5 fill-rose-600" />
                    {karya.jumlahlike || 0}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination Backend */}
      {totalCount > PAGE_SIZE && (
        <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3">
          <span className="text-xs font-medium text-slate-600">
            Halaman {page} dari {totalPages} ({totalCount} karya)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-stone-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-stone-50 disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
