import * as XLSX from 'xlsx';
import { formatAccessTypeLabel } from '../constants';
import type { AccessLog, AppCard, UserProfile, VerificationCode } from '../types';
import { formatIsoDateTime } from './dateTime';

function buildTimestampSuffix(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}_${h}${min}`;
}

export function exportFullReportXlsx(params: {
  apps: AppCard[];
  logs: AccessLog[];
  users: UserProfile[];
  codes: VerificationCode[];
}) {
  const { apps, logs, users, codes } = params;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Statistik Aplikasi
  const appRows = apps.map((app, idx) => ({
    No: idx + 1,
    'Nama Aplikasi': app.title,
    Kategori: app.category,
    Developer: app.developer,
    Akses: formatAccessTypeLabel(app.accessType),
    Versi: app.version,
    Status: app.active ? 'Aktif' : 'Nonaktif',
    'Total Dibuka': app.openCount,
    'Pengguna Unik': app.uniqueUsersCount,
    Rating: Number(app.ratingAvg.toFixed(1)),
    'Jumlah Ulasan': app.reviewCount,
    'Tautan Aplikasi': app.url,
    'Diperbarui Pada': formatIsoDateTime(app.updatedAt),
  }));
  const wsApps = XLSX.utils.json_to_sheet(
    appRows.length > 0 ? appRows : [{ Info: 'Belum ada data aplikasi' }]
  );
  XLSX.utils.book_append_sheet(wb, wsApps, 'Statistik Aplikasi');

  // Sheet 2: Log Akses Real-time (Siapa mengakses & membuka aplikasi apa)
  const logRows = logs.map((log, idx) => ({
    No: idx + 1,
    'Tanggal & Waktu': formatIsoDateTime(log.openedAt),
    'Nama Pengguna': log.userName,
    Email: log.userEmail,
    'Kode Verifikasi': log.verifiedCode || '-',
    'Aplikasi Dibuka': log.appTitle,
    Kategori: log.appCategory,
  }));
  const wsLogs = XLSX.utils.json_to_sheet(
    logRows.length > 0 ? logRows : [{ Info: 'Belum ada log akses' }]
  );
  XLSX.utils.book_append_sheet(wb, wsLogs, 'Log Akses Pengguna');

  // Sheet 3: Rekap Per Pengguna x Aplikasi
  const userAppMap = new Map<
    string,
    { userName: string; userEmail: string; appTitle: string; count: number; lastTime: string }
  >();
  for (const log of logs) {
    const key = `${log.userId}__${log.appId}`;
    const existing = userAppMap.get(key);
    const timeStr = formatIsoDateTime(log.openedAt);
    if (!existing) {
      userAppMap.set(key, {
        userName: log.userName,
        userEmail: log.userEmail,
        appTitle: log.appTitle,
        count: 1,
        lastTime: timeStr,
      });
    } else {
      existing.count += 1;
      if (timeStr > existing.lastTime) existing.lastTime = timeStr;
    }
  }
  const summaryRows = Array.from(userAppMap.values())
    .sort((a, b) => b.count - a.count)
    .map((item, idx) => ({
      No: idx + 1,
      'Nama Pengguna': item.userName,
      Email: item.userEmail,
      Aplikasi: item.appTitle,
      'Jumlah Dibuka': item.count,
      'Terakhir Diakses': item.lastTime,
    }));
  const wsSummary = XLSX.utils.json_to_sheet(
    summaryRows.length > 0 ? summaryRows : [{ Info: 'Belum ada rekap penggunaan' }]
  );
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Pengguna-Aplikasi');

  // Sheet 4: Data Pengguna
  const userRows = users.map((u, idx) => ({
    No: idx + 1,
    Nama: u.displayName,
    Email: u.email,
    'No. WhatsApp': u.phone || '-',
    Peran: u.role === 'admin' ? 'Admin' : 'Member',
    Terverifikasi: u.isVerified ? 'Ya' : 'Belum',
    'Kode Verifikasi': u.verifiedCode || '-',
    Status: u.status === 'active' ? 'Aktif' : 'Ditangguhkan',
    'Total Buka Aplikasi': u.totalOpens,
    'Terakhir Aktif': formatIsoDateTime(u.lastActiveAt),
    'Tanggal Daftar': formatIsoDateTime(u.createdAt),
  }));
  const wsUsers = XLSX.utils.json_to_sheet(
    userRows.length > 0 ? userRows : [{ Info: 'Belum ada data pengguna' }]
  );
  XLSX.utils.book_append_sheet(wb, wsUsers, 'Data Pengguna');

  // Sheet 5: Kode Verifikasi
  const codeRows = codes.map((c, idx) => ({
    No: idx + 1,
    Kode: c.code,
    Label: c.label,
    Status: c.active ? 'Aktif' : 'Nonaktif',
    Digunakan: c.usedCount,
    'Batas Penggunaan': c.maxUses === 0 ? 'Tak Terbatas' : c.maxUses,
    'Dibuat Pada': formatIsoDateTime(c.createdAt),
  }));
  const wsCodes = XLSX.utils.json_to_sheet(
    codeRows.length > 0 ? codeRows : [{ Info: 'Belum ada kode verifikasi' }]
  );
  XLSX.utils.book_append_sheet(wb, wsCodes, 'Kode Verifikasi');

  const filename = `Laporan_MomDadPintar_${buildTimestampSuffix()}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportAccessLogsCsv(logs: AccessLog[]) {
  const headers = [
    'No',
    'Tanggal & Waktu',
    'Nama Pengguna',
    'Email',
    'Kode Verifikasi',
    'Aplikasi Dibuka',
    'Kategori',
  ];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = logs.map((log, idx) =>
    [
      idx + 1,
      formatIsoDateTime(log.openedAt),
      log.userName,
      log.userEmail,
      log.verifiedCode || '-',
      log.appTitle,
      log.appCategory,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const filename = `Log_Akses_MomDadPintar_${buildTimestampSuffix()}.csv`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
