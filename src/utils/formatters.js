export const KATEGORI_KARYA = [
  'Semua',
  'Teknologi',
  'Seni Rupa',
  'Proyek P5',
  'Literasi',
  'Sains & Riset',
];

export const JALUR_SPMB = ['Reguler', 'Prestasi', 'Zonasi', 'Afirmasi'];

export const STATUS_VERIFIKASI = [
  'Menunggu Verifikasi',
  'Terverifikasi',
  'Diterima',
  'Cadangan',
];

export function getKategoriBadgeStyle(kategori) {
  switch (kategori) {
    case 'Teknologi':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'Seni Rupa':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Proyek P5':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Literasi':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'Sains & Riset':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'Diterima':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Terverifikasi':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Cadangan':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatTanggalId(isoDate) {
  if (!isoDate) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function buildWhatsAppLink(phone, message) {
  const cleaned = String(phone || '').replace(/\D/g, '');
  const normalized = cleaned.startsWith('0')
    ? '62' + cleaned.slice(1)
    : cleaned;
  return 'https://wa.me/' + normalized + '?text=' + encodeURIComponent(message || '');
}

export function exportToCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [headers.join(',')];

  for (const row of rows) {
    const values = headers.map((header) => {
      const raw = row[header] === null || row[header] === undefined ? '' : String(row[header]);
      const escaped = raw.replace(/"/g, '""');
      return '"' + escaped + '"';
    });
    csvLines.push(values.join(','));
  }

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
