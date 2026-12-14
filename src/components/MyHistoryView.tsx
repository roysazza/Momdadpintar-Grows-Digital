import { Clock, ExternalLink, History } from 'lucide-react';
import type { AccessLog, AppCard } from '../types';
import { formatShortDateTime } from '../utils/dateTime';

interface MyHistoryViewProps {
  logs: AccessLog[];
  apps: AppCard[];
  onSelectApp: (app: AppCard) => void;
}

export function MyHistoryView({ logs, apps, onSelectApp }: MyHistoryViewProps) {
  const appMap = new Map(apps.map((a) => [a.id, a]));

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-[24px] bg-white border border-[#DCEAF3] p-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display text-xl font-extrabold text-[#1A3347]">
              Riwayat Akses Saya
            </h1>
            <p className="text-sm text-[#5D768B] mt-1">
              Daftar aplikasi yang pernah Anda buka secara real-time lengkap dengan tanggal dan waktu.
            </p>
          </div>
          <div className="text-xs font-mono font-semibold text-[#2E5B74] tabular-nums">
            Total: {logs.length} aktivitas tercatat
          </div>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-[24px] bg-white border border-[#DCEAF3] p-10 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#E7F3FA] text-[#3C7A89] flex items-center justify-center">
            <History className="w-6 h-6" />
          </div>
          <p className="font-display text-base font-bold text-[#1E364A]">
            Belum ada riwayat pembukaan aplikasi
          </p>
          <p className="text-sm text-[#607A8E]">
            Buka aplikasi dari Katalog Aplikasi dan riwayat akses Anda akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[24px] border border-[#DCEAF3] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7F1F7] bg-[#F6FAFD] text-xs font-bold text-[#4B667B]">
                  <th className="py-3.5 px-5">Aplikasi</th>
                  <th className="py-3.5 px-5">Kategori</th>
                  <th className="py-3.5 px-5">Waktu Akses</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF5FA] text-sm">
                {logs.map((log) => {
                  const foundApp = appMap.get(log.appId);
                  return (
                    <tr key={log.id} className="hover:bg-[#F9FCFE] transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#1B3448]">{log.appTitle}</td>
                      <td className="py-3.5 px-5 text-xs text-[#557085]">{log.appCategory}</td>
                      <td className="py-3.5 px-5 text-xs font-mono text-[#4B667B] tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#7A95A8]" />
                          {formatShortDateTime(log.openedAt)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {foundApp ? (
                          <button
                            type="button"
                            onClick={() => onSelectApp(foundApp)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E9F4FA] hover:bg-[#D9ECF7] text-[#22516C] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>Lihat Detail</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-xs text-[#8BA3B5]">Tidak tersedia</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
