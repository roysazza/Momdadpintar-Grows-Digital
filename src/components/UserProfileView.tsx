import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Save, Sparkles, User as UserIcon } from 'lucide-react';
import {
  ASSETS,
  getDefaultAvatarForName,
  getProfileAvatar,
  isMaleOrFatherName,
} from '../constants';
import { updateOwnUserProfile } from '../services/firestoreService';
import type { UserProfile } from '../types';
import { formatShortDateTime } from '../utils/dateTime';

interface UserProfileViewProps {
  profile: UserProfile;
  onNotify: (msg: string) => void;
}

export function UserProfileView({ profile, onNotify }: UserProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [phone, setPhone] = useState(profile.phone);
  const [bio, setBio] = useState(profile.bio);
  const [photoChoice, setPhotoChoice] = useState<string>(profile.photoUrl || '');
  const [saving, setSaving] = useState(false);

  const previewAvatar = getProfileAvatar(displayName, photoChoice);
  const autoDetectedLabel = isMaleOrFatherName(displayName) ? 'Avatar Ayah' : 'Avatar Ibu';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateOwnUserProfile(profile.uid, {
        displayName,
        phone,
        bio,
        photoUrl: photoChoice,
      });
      onNotify('Profil Anda berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6 pb-8">
      <div className="rounded-[26px] bg-white border border-[#DCEAF3] p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#EAF2F7]">
          <img
            src={previewAvatar}
            alt={displayName || profile.displayName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = getDefaultAvatarForName(displayName || profile.displayName);
            }}
            className="w-20 h-20 rounded-3xl object-cover border-2 border-[#D4E6F2] shrink-0 bg-white"
          />
          <div className="min-w-0">
            <h1 className="font-display text-xl font-extrabold text-[#1A3347]">
              {displayName || profile.displayName}
            </h1>
            {profile.email ? (
              <p className="text-sm text-[#587287] truncate">{profile.email}</p>
            ) : (
              <p className="text-sm text-[#587287]">
                {profile.role === 'admin' ? 'Sesi Admin Portal' : 'Member Terverifikasi Kode'}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4C687D] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#246D53] font-sans font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {profile.role === 'admin' ? 'Admin Portal' : 'Member Terverifikasi'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-[#3C7A89]" />
                Kode: {profile.verifiedCode || '-'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.totalOpens}× buka aplikasi</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          {/* Avatar Selector: Otomatis / Ibu Berhijab / Ayah */}
          <div>
            <p className="block text-xs font-bold text-[#355166] mb-2">
              Foto Profil (Otomatis menyesuaikan nama Ibu / Ayah)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setPhotoChoice('')}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  photoChoice === ''
                    ? 'bg-[#EAF5FB] border-[#3C7A89] ring-2 ring-[#3C7A89]/25'
                    : 'bg-[#F8FBFD] border-[#D4E4EF] hover:border-[#A8C8DB]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-white border border-[#D4E4EF] flex items-center justify-center shrink-0 text-[#3C7A89]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1A354B]">Otomatis</div>
                  <div className="text-[11px] text-[#5B778C] truncate">{autoDetectedLabel}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPhotoChoice('preset:mom')}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  photoChoice === 'preset:mom'
                    ? 'bg-[#EAF5FB] border-[#3C7A89] ring-2 ring-[#3C7A89]/25'
                    : 'bg-[#F8FBFD] border-[#D4E4EF] hover:border-[#A8C8DB]'
                }`}
              >
                <img
                  src={ASSETS.defaultAvatarMom}
                  alt="Avatar Ibu Berhijab"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-white shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1A354B]">Avatar Ibu</div>
                  <div className="text-[11px] text-[#5B778C] truncate">Bunda berhijab</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPhotoChoice('preset:dad')}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  photoChoice === 'preset:dad'
                    ? 'bg-[#EAF5FB] border-[#3C7A89] ring-2 ring-[#3C7A89]/25'
                    : 'bg-[#F8FBFD] border-[#D4E4EF] hover:border-[#A8C8DB]'
                }`}
              >
                <img
                  src={ASSETS.defaultAvatarDad}
                  alt="Avatar Ayah"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-white shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1A354B]">Avatar Ayah</div>
                  <div className="text-[11px] text-[#5B778C] truncate">Profil Ayah / Pria</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="prof-name" className="block text-xs font-bold text-[#355166] mb-1.5">
              Nama Lengkap / Panggilan
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#7D97AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="prof-name"
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1C3448] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-bold text-[#355166] mb-1.5">
              Nomor WhatsApp (opsional)
            </label>
            <input
              id="prof-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 081234567890"
              className="w-full h-11 px-4 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1C3448] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-bold text-[#355166] mb-1.5">
              Catatan Singkat (Usia Anak / Minat Bisnis Digital)
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contoh: Orang tua dari 2 anak, memantau tumbuh kembang anak & membangun produk digital."
              className="w-full p-3.5 rounded-xl bg-[#F8FBFD] border border-[#D4E4EF] text-sm text-[#1C3448] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35 focus:bg-white"
            />
          </div>

          <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs text-[#6B8498] font-mono tabular-nums">
              Terdaftar: {formatShortDateTime(profile.createdAt)}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Profil'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
