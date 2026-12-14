import React, { useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck, X } from 'lucide-react';

interface AdminCodeModalProps {
  onClose: () => void;
  onVerifyAdminCode: (code: string) => Promise<{ ok: boolean; message: string }>;
}

export function AdminCodeModal({ onClose, onVerifyAdminCode }: AdminCodeModalProps) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!code.trim()) {
      setErrorMsg('Silakan masukkan kode akses Admin.');
      return;
    }
    setBusy(true);
    try {
      const res = await onVerifyAdminCode(code);
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memverifikasi kode Admin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-[28px] border border-[#DCEAF3] shadow-2xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2B4358] text-[#F5B041] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#1A3347]">
                Masuk Dashboard Admin
              </h3>
              <p className="text-xs text-[#5E788C]">
                Masukkan kode khusus Admin untuk mengelola aplikasi, kode member, dan statistik.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F1F6FA] hover:bg-[#E2EDF5] text-[#456075] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label htmlFor="admin-gate-code" className="block text-xs font-bold text-[#355166] mb-1.5">
            Kode Akses Admin
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-[#6B8599] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="admin-gate-code"
              type="password"
              autoFocus
              required
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Masukkan kode Admin..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FBFD] border border-[#C9DFEE] font-mono text-sm font-bold tracking-wider text-[#1A3347] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/40 focus:bg-white"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#FDE8E4] border border-[#F6C8BE] text-xs font-medium text-[#9F3624]">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#546E82] hover:bg-[#F2F7FA] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-[#2B4358] hover:bg-[#1E3345] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>{busy ? 'Memverifikasi...' : 'Buka Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
