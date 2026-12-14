import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Crown,
  KeyRound,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { ASSETS } from '../constants';
import type { PortalSettings } from '../types';
import { LiveClockBadge } from './LiveClockBadge';

interface WelcomeScreenProps {
  settings: PortalSettings;
  onSubmitVerificationCode: (
    code: string,
    displayName: string
  ) => Promise<{ ok: boolean; message: string }>;
  onOpenAdminModal: () => void;
}

type MascotPose = 'hello' | 'happy';

const LEGACY_GREETING = 'Halo! Selamat datang di MomDadPintar Grows Digital';

export function WelcomeScreen({
  settings,
  onSubmitVerificationCode,
  onOpenAdminModal,
}: WelcomeScreenProps) {
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [helloImgError, setHelloImgError] = useState(false);
  const [happyImgError, setHappyImgError] = useState(false);
  const [pose, setPose] = useState<MascotPose>('hello');
  const [cycleTick, setCycleTick] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  // Boomerang auto-cycle alternating between "Say Hello" pose and "Senang bertemu denganmu" pose
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPose((prev) => (prev === 'hello' ? 'happy' : 'hello'));
    }, 2600);
    return () => window.clearInterval(timer);
  }, [cycleTick]);

  const handleTogglePose = () => {
    setPose((prev) => (prev === 'hello' ? 'happy' : 'hello'));
    setCycleTick((t) => t + 1);
  };

  const helloGreetingText =
    !settings.welcomeGreeting?.trim() || settings.welcomeGreeting.trim() === LEGACY_GREETING
      ? 'Halo! Say Hello di MomDadPintar'
      : settings.welcomeGreeting.trim();

  const currentGreeting =
    pose === 'hello' ? `${helloGreetingText} 👋` : 'Senang bertemu denganmu! ✨';

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!nameInput.trim()) {
      setErrorMsg('Silakan isi nama Anda terlebih dahulu.');
      return;
    }
    if (!codeInput.trim()) {
      setErrorMsg('Silakan masukkan kode verifikasi dari Admin.');
      return;
    }
    setBusy(true);
    try {
      const res = await onSubmitVerificationCode(codeInput, nameInput);
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat verifikasi kode.');
    } finally {
      setBusy(false);
    }
  };

  const hasBothImagesFailed = helloImgError && happyImgError;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#DFECF4] via-[#ECF4F9] to-[#E5EEF5] flex flex-col items-center justify-center px-4 py-8 sm:py-10">
      {/* Main Soft Pastel Welcome Card inspired by Image 1 */}
      <div className="w-full max-w-[490px] bg-gradient-to-b from-[#F4F9FC] to-[#E6F0F7] rounded-[34px] border border-white/85 shadow-[0_24px_60px_rgba(36,54,71,0.12)] px-6 py-8 sm:px-9 sm:py-10 text-center">
        {/* Top Emblem */}
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#2B4358] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(43,67,88,0.22)] mb-5">
          <Crown className="w-7 h-7 stroke-[1.8]" />
        </div>

        <p className="text-sm font-medium text-[#466277] tracking-wide mb-1">Selamat Datang</p>

        <h1 className="font-display text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#23546A] leading-tight text-balance">
          {settings.brandName}
        </h1>

        <p className="mt-2.5 text-sm text-[#4A6478] leading-relaxed max-w-sm mx-auto">
          {settings.tagline}
        </p>
        <p className="mt-1 text-xs font-medium text-[#648096]">{settings.creatorCredit}</p>

        {/* Animated Speech Bubble synced with Boomerang Mascot Pose */}
        <div className="relative inline-flex flex-col items-center mt-5 mb-1 min-h-[44px] justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={pose}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.94 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center"
            >
              <div
                className={`px-4 py-2 rounded-full text-white text-xs sm:text-[13px] font-medium shadow-sm transition-colors duration-300 ${
                  pose === 'hello' ? 'bg-[#2B4358]' : 'bg-[#3A7B8B]'
                }`}
              >
                {currentGreeting}
              </div>
              <div
                className={`w-3 h-3 rotate-45 -mt-1.5 transition-colors duration-300 ${
                  pose === 'hello' ? 'bg-[#2B4358]' : 'bg-[#3A7B8B]'
                }`}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Boomerang Complete Family (Ayah, Ibu Berhijab, Kakak 7 Tahun, Adik 4 Tahun) */}
        <button
          type="button"
          onClick={handleTogglePose}
          aria-label={
            pose === 'hello'
              ? 'Ayah, ibu berhijab, kakak laki-laki 7 tahun, dan adik perempuan 4 tahun melambai menyapa halo, klik untuk ganti pose'
              : 'Ayah, ibu berhijab, kakak laki-laki 7 tahun, dan adik perempuan 4 tahun tersenyum hangat senang bertemu, klik untuk ganti pose'
          }
          className="group relative mx-auto my-1.5 w-full max-w-[300px] sm:max-w-[340px] aspect-[4/3] rounded-3xl overflow-hidden bg-[#EFF6FA] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3C7A89]/50 cursor-pointer"
        >
          {!hasBothImagesFailed ? (
            <>
              {/* Pose 1: Say Hello (Waving) with Boomerang Wave Motion */}
              {!helloImgError && (
                <motion.img
                  src={ASSETS.welcomeMascotHello}
                  alt="Ayah, ibu berhijab, kakak laki-laki 7 tahun, dan adik perempuan 4 tahun melambai menyapa halo"
                  referrerPolicy="no-referrer"
                  onError={() => setHelloImgError(true)}
                  animate={
                    pose === 'hello'
                      ? prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : {
                            opacity: 1,
                            scale: [1, 1.045, 0.99, 1.035, 1],
                            rotate: [0, -2.4, 2, -1.6, 0],
                            y: [0, -5, 1, -3, 0],
                          }
                      : {
                          opacity: 0,
                          scale: 0.96,
                          rotate: 0,
                          y: 4,
                        }
                  }
                  transition={
                    pose === 'hello' && !prefersReducedMotion
                      ? {
                          opacity: { duration: 0.28, ease: 'easeOut' },
                          scale: {
                            duration: 1.25,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                          rotate: {
                            duration: 1.25,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                          y: {
                            duration: 1.25,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                        }
                      : { duration: 0.28, ease: 'easeOut' }
                  }
                  className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                />
              )}

              {/* Pose 2: Senang Bertemu Denganmu (Affectionate & Cheerful) with Boomerang Bounce Motion */}
              {!happyImgError && (
                <motion.img
                  src={ASSETS.welcomeMascotHappy}
                  alt="Ayah, ibu berhijab, kakak laki-laki 7 tahun, dan adik perempuan 4 tahun tersenyum hangat senang bertemu"
                  referrerPolicy="no-referrer"
                  onError={() => setHappyImgError(true)}
                  animate={
                    pose === 'happy'
                      ? prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : {
                            opacity: 1,
                            scale: [0.99, 1.055, 1, 1.04, 0.99],
                            rotate: [0, 1.8, -1.5, 1.2, 0],
                            y: [1, -6, 0, -3, 1],
                          }
                      : {
                          opacity: 0,
                          scale: 0.96,
                          rotate: 0,
                          y: 4,
                        }
                  }
                  transition={
                    pose === 'happy' && !prefersReducedMotion
                      ? {
                          opacity: { duration: 0.28, ease: 'easeOut' },
                          scale: {
                            duration: 1.2,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                          rotate: {
                            duration: 1.2,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                          y: {
                            duration: 1.2,
                            repeat: Infinity,
                            repeatType: 'mirror',
                            ease: 'easeInOut',
                          },
                        }
                      : { duration: 0.28, ease: 'easeOut' }
                  }
                  className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-[#3C7A89] p-6">
              <Sparkles className="w-12 h-12 mb-2" />
              <span className="text-xs font-semibold">MomDadPintar Family</span>
            </div>
          )}
        </button>

        {/* Direct Verification Code Entry (No Email / Google Sign-In!) */}
        <form onSubmit={handleVerifySubmit} className="mt-3 text-left space-y-3">
          <div>
            <label
              htmlFor="welcome-name"
              className="block text-xs font-semibold text-[#3C566A] mb-1.5"
            >
              Nama Anda
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#6B8599] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="welcome-name"
                type="text"
                required
                maxLength={100}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Contoh: Bunda Rina"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#CFE0EC] text-sm text-[#1F3548] placeholder:text-[#8BA3B5] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/40 focus:border-[#3C7A89]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="welcome-code"
              className="block text-xs font-semibold text-[#3C566A] mb-1.5"
            >
              Kode Verifikasi
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#6B8599] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="welcome-code"
                type="text"
                required
                maxLength={32}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Masukkan kode dari Admin"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#CFE0EC] font-mono text-sm font-semibold tracking-wider text-[#1F3548] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-[#8BA3B5] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/40 focus:border-[#3C7A89]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-13 mt-1 rounded-full bg-gradient-to-r from-[#3A7B8B] to-[#4A8D9C] hover:from-[#316B7A] hover:to-[#3E7E8D] text-white font-display font-bold text-base shadow-[0_10px_24px_rgba(58,123,139,0.28)] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            <span>{busy ? 'Memverifikasi Kode...' : 'Masuk'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>

        {errorMsg && (
          <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#FDE8E4] border border-[#F6C8BE] text-xs font-medium text-[#9F3624] text-left leading-relaxed">
            {errorMsg}
          </div>
        )}

        {/* Quiet Admin Code Entry Link */}
        <div className="mt-5 pt-4 border-t border-[#D3E3EE]/80 flex items-center justify-center">
          <button
            type="button"
            disabled={busy}
            onClick={onOpenAdminModal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3C6880] hover:text-[#1D445C] transition-colors cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4 text-[#3C7A89]" />
            <span>Masuk Dashboard Admin</span>
          </button>
        </div>
      </div>

      {/* Live Indonesian Clock & Date below Welcome Card */}
      <div className="mt-6">
        <LiveClockBadge variant="pill" />
      </div>
    </div>
  );
}
