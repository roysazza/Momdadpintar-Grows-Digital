import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Terjadi kendala saat memuat data portal.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        if (String(parsed.error).includes('Quota exceeded')) {
          friendly =
            'Kuota harian database Firestore telah tercapai dan akan direset besok (tengah malam waktu Pasifik).';
        } else if (String(parsed.error).includes('Missing or insufficient permissions')) {
          friendly =
            'Akses ditolak oleh aturan keamanan. Pastikan akun Anda sudah terverifikasi dan memiliki izin yang sesuai.';
        } else {
          friendly = String(parsed.error);
        }
      }
    } catch {
      friendly = error.message || friendly;
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('Portal ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EFF5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#D8E5EE] shadow-sm p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCE5D7] text-[#B8542C] flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-[#1F3447] mb-2">Terjadi Gangguan Koneksi</h2>
            <p className="text-sm text-[#5A7184] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#3C7A89] text-white text-sm font-semibold hover:bg-[#316673] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
