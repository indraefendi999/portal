-- ============================================================================
-- SKEMA DATABASE SUPABASE: PORTAL MADING GELAR KARYA SISWA & SPMB
-- Catatan: Idempoten (aman dijalankan ulang) & tanpa underscore pada nama tabel
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabel Karya Siswa
create table if not exists public.karyasiswa (
  id uuid primary key default gen_random_uuid(),
  kodekarya text unique not null,
  judul text not null,
  kategori text not null,
  namasiswa text not null,
  kelas text not null,
  deskripsi text not null,
  fotourl text,
  videourl text,
  jumlahlike integer not null default 0,
  dibuatpada timestamptz not null default now()
);

-- 2. Tabel Komentar Karya
create table if not exists public.komentarkarya (
  id uuid primary key default gen_random_uuid(),
  karyaid uuid not null references public.karyasiswa(id) on delete cascade,
  namapengunjung text not null,
  isikomentar text not null,
  tampil boolean not null default true,
  dibuatpada timestamptz not null default now()
);

-- 3. Tabel Pendaftar SPMB
create table if not exists public.pendaftarspmb (
  id uuid primary key default gen_random_uuid(),
  nopendaftaran text unique not null,
  namalengkap text not null,
  asalsekolah text not null,
  tempatlahir text not null,
  tanggallahir date not null,
  jeniskelamin text not null,
  namaortu text not null,
  nowhatsapp text not null,
  alamat text not null,
  jalurpendaftaran text not null,
  statusverifikasi text not null default 'Menunggu Verifikasi',
  dibuatpada timestamptz not null default now()
);

-- 4. Tabel Pengumuman Mading
create table if not exists public.pengumuman (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  isi text not null,
  label text not null default 'Info',
  aktif boolean not null default true,
  dibuatpada timestamptz not null default now()
);

-- 5. Tabel Pengaturan Portal (Single Row id = 1)
create table if not exists public.pengaturanportal (
  id integer primary key default 1,
  namasekolah text not null default 'Sekolah Nusantara Berkarya',
  wapanitia text not null default '6281234567890',
  statusspmb text not null default 'Buka',
  infogelombang text not null default 'Gelombang 1: 1 Mei - 30 Juni 2027',
  syaratberkas text not null default E'Fotokopi Kartu Keluarga (KK)\nFotokopi Akta Kelahiran\nPas Foto Terbaru 3x4 (2 Lembar)\nSurat Keterangan Lulus / Rapor Terakhir'
);

-- ============================================================================
-- FUNGSI PENOMORAN KODE UNIK SEKUENSIAL ANTI-TABRAKAN (MAX + 1)
-- Format: PREFIX-YYYYMM-XXX
-- ============================================================================

create or replace function public.generate_kode_karya()
returns trigger
language plpgsql
security definer
as $$
declare
  v_ym text := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMM');
  v_prefix text := 'KRY-' || v_ym || '-';
  v_max integer;
begin
  if new.kodekarya is null or btrim(new.kodekarya) = '' then
    perform pg_advisory_xact_lock(hashtext('karyasiswa_' || v_ym));
    select coalesce(max(cast(substring(kodekarya from length(v_prefix) + 1) as integer)), 0)
      into v_max
      from public.karyasiswa
     where kodekarya like v_prefix || '%';
    new.kodekarya := v_prefix || lpad((v_max + 1)::text, 3, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_kode_karya on public.karyasiswa;
create trigger trg_kode_karya
before insert on public.karyasiswa
for each row execute function public.generate_kode_karya();

create or replace function public.generate_no_spmb()
returns trigger
language plpgsql
security definer
as $$
declare
  v_ym text := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMM');
  v_prefix text := 'SPMB-' || v_ym || '-';
  v_max integer;
begin
  if new.nopendaftaran is null or btrim(new.nopendaftaran) = '' then
    perform pg_advisory_xact_lock(hashtext('pendaftarspmb_' || v_ym));
    select coalesce(max(cast(substring(nopendaftaran from length(v_prefix) + 1) as integer)), 0)
      into v_max
      from public.pendaftarspmb
     where nopendaftaran like v_prefix || '%';
    new.nopendaftaran := v_prefix || lpad((v_max + 1)::text, 3, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_no_spmb on public.pendaftarspmb;
create trigger trg_no_spmb
before insert on public.pendaftarspmb
for each row execute function public.generate_no_spmb();

-- ============================================================================
-- RPC PUBLIK AMAN (LIKE KARYA & CEK STATUS SPMB)
-- ============================================================================

create or replace function public.increment_like_karya(p_karya_id uuid)
returns integer
language plpgsql
security definer
as $$
declare
  v_new_count integer;
begin
  update public.karyasiswa
     set jumlahlike = jumlahlike + 1
   where id = p_karya_id
   returning jumlahlike into v_new_count;
  return coalesce(v_new_count, 0);
end;
$$;

create or replace function public.cek_status_spmb(p_nopendaftaran text, p_tanggallahir date)
returns table (
  nopendaftaran text,
  namalengkap text,
  asalsekolah text,
  jalurpendaftaran text,
  statusverifikasi text,
  dibuatpada timestamptz
)
language sql
security definer
as $$
  select p.nopendaftaran, p.namalengkap, p.asalsekolah, p.jalurpendaftaran, p.statusverifikasi, p.dibuatpada
    from public.pendaftarspmb p
   where upper(btrim(p.nopendaftaran)) = upper(btrim(p_nopendaftaran))
     and p.tanggallahir = p_tanggallahir
   limit 1;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.karyasiswa enable row level security;
alter table public.komentarkarya enable row level security;
alter table public.pendaftarspmb enable row level security;
alter table public.pengumuman enable row level security;
alter table public.pengaturanportal enable row level security;

-- karyasiswa: publik baca, admin kelola penuh
drop policy if exists "Publik baca karya" on public.karyasiswa;
create policy "Publik baca karya" on public.karyasiswa for select using (true);

drop policy if exists "Admin kelola karya" on public.karyasiswa;
create policy "Admin kelola karya" on public.karyasiswa for all to authenticated using (true) with check (true);

-- komentarkarya: publik baca yg tampil=true & kirim baru, admin kelola penuh
drop policy if exists "Publik baca komentar tampil" on public.komentarkarya;
create policy "Publik baca komentar tampil" on public.komentarkarya for select using (tampil = true);

drop policy if exists "Publik kirim komentar" on public.komentarkarya;
create policy "Publik kirim komentar" on public.komentarkarya for insert with check (true);

drop policy if exists "Admin kelola komentar" on public.komentarkarya;
create policy "Admin kelola komentar" on public.komentarkarya for all to authenticated using (true) with check (true);

-- pendaftarspmb: publik hanya boleh INSERT (daftar), admin kelola penuh
drop policy if exists "Publik daftar spmb" on public.pendaftarspmb;
create policy "Publik daftar spmb" on public.pendaftarspmb for insert with check (true);

drop policy if exists "Admin kelola spmb" on public.pendaftarspmb;
create policy "Admin kelola spmb" on public.pendaftarspmb for all to authenticated using (true) with check (true);

-- pengumuman: publik baca yg aktif=true, admin kelola penuh
drop policy if exists "Publik baca pengumuman" on public.pengumuman;
create policy "Publik baca pengumuman" on public.pengumuman for select using (aktif = true);

drop policy if exists "Admin kelola pengumuman" on public.pengumuman;
create policy "Admin kelola pengumuman" on public.pengumuman for all to authenticated using (true) with check (true);

-- pengaturanportal: publik baca, admin kelola penuh
drop policy if exists "Publik baca pengaturan" on public.pengaturanportal;
create policy "Publik baca pengaturan" on public.pengaturanportal for select using (true);

drop policy if exists "Admin kelola pengaturan" on public.pengaturanportal;
create policy "Admin kelola pengaturan" on public.pengaturanportal for all to authenticated using (true) with check (true);

-- ============================================================================
-- STORAGE BUCKET UNTUK FOTO KARYA SISWA
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('karya-foto', 'karya-foto', true)
on conflict (id) do nothing;

drop policy if exists "Publik lihat foto karya" on storage.objects;
create policy "Publik lihat foto karya" on storage.objects
  for select using (bucket_id = 'karya-foto');

drop policy if exists "Admin upload foto karya" on storage.objects;
create policy "Admin upload foto karya" on storage.objects
  for insert to authenticated with check (bucket_id = 'karya-foto');

drop policy if exists "Admin hapus foto karya" on storage.objects;
create policy "Admin hapus foto karya" on storage.objects
  for delete to authenticated using (bucket_id = 'karya-foto');

-- ============================================================================
-- DATA AWAL BERSYARAT (HANYA JIKA TABEL MASIH KOSONG)
-- ============================================================================

insert into public.pengaturanportal (id, namasekolah, wapanitia, statusspmb, infogelombang)
values (
  1,
  'Sekolah Nusantara Berkarya',
  '6281234567890',
  'Buka',
  'Gelombang 1: 1 Mei - 30 Juni 2027 | Gelombang 2: 1 Juli - 15 Juli 2027'
)
on conflict (id) do nothing;

insert into public.pengumuman (judul, isi, label, aktif)
select 'Gelar Karya P5 & Pembukaan SPMB 2027/2028',
       'Jelajahi karya terbaik siswa-siswi kami di Mading Digital ini. Pendaftaran Murid Baru (SPMB) Gelombang 1 telah resmi dibuka secara online!',
       'SPMB',
       true
where not exists (select 1 from public.pengumuman);
