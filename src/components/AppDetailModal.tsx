import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  Send,
  Star,
  Users,
  X,
} from 'lucide-react';
import { ASSETS, formatAccessTypeLabel, PASTEL_THEMES } from '../constants';
import { fetchAppReviews, submitAppReview } from '../services/firestoreService';
import type { AppCard, AppReview, UserProfile } from '../types';
import { formatShortDateTime } from '../utils/dateTime';
import { AppIcon } from './AppIcon';

interface AppDetailModalProps {
  app: AppCard;
  profile: UserProfile;
  onClose: () => void;
  onOpenApp: (app: AppCard) => Promise<void>;
}

export function AppDetailModal({ app, profile, onClose, onOpenApp }: AppDetailModalProps) {
  const theme = PASTEL_THEMES[app.pastelTheme] || PASTEL_THEMES.sky;
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingReviews(true);
    fetchAppReviews(app.id)
      .then((data) => {
        if (active) setReviews(data);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [app.id]);

  const handleOpenClick = () => {
    if (recording) return;
    setRecording(true);
    void onOpenApp(app).finally(() => setRecording(false));
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(app.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some sandbox iframes
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewFeedback('');
    setSubmittingReview(true);
    try {
      const res = await submitAppReview(app, profile, rating, comment);
      setReviewFeedback(res.message);
      if (res.ok) {
        setComment('');
        const updated = await fetchAppReviews(app.id);
        setReviews(updated);
      }
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const alreadyReviewed = reviews.some((r) => r.userId === profile.uid);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B2F40]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-[30px] border border-[#DCEAF3] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Play Store Header Banner */}
        <div className={`${theme.cardBg} px-6 py-6 sm:px-8 sm:py-7 border-b ${theme.divider}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4 sm:gap-5 min-w-0">
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl ${theme.iconBg} ${theme.iconText} flex items-center justify-center shrink-0 shadow-md overflow-hidden`}
              >
                <AppIcon name={app.iconName} className="w-8 h-8 sm:w-10 sm:h-10" />
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-bold ${theme.accentText}`}>
                  {app.category} · {formatAccessTypeLabel(app.accessType)} · {app.accessNote}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#183044] mt-0.5 leading-tight">
                  {app.title}
                </h2>
                <p className="text-sm text-[#4B667B] mt-1">
                  {app.developer} · <span className="font-mono text-xs">{app.version}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-2xl bg-white/80 hover:bg-white text-[#355166] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Tutup detail aplikasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Play Store Metrics Row + Prominent Open Button */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center divide-x divide-[#B9CFDE] tabular-nums">
              <div className="pr-4 sm:pr-5">
                <div className="flex items-center gap-1 text-base font-extrabold text-[#1A3347]">
                  <span>{app.ratingAvg.toFixed(1)}</span>
                  <Star className="w-4 h-4 fill-[#E5A32E] text-[#E5A32E]" />
                </div>
                <div className="text-[11px] text-[#526E84]">{app.reviewCount} ulasan</div>
              </div>

              <div className="px-4 sm:px-5">
                <div className="text-base font-extrabold text-[#1A3347]">{app.openCount}×</div>
                <div className="text-[11px] text-[#526E84]">Total dibuka</div>
              </div>

              <div className="pl-4 sm:pl-5">
                <div className="flex items-center gap-1 text-base font-extrabold text-[#1A3347]">
                  <Users className="w-4 h-4 text-[#3C7A89]" />
                  <span>{app.uniqueUsersCount}</span>
                </div>
                <div className="text-[11px] text-[#526E84]">Pengguna aktif</div>
              </div>
            </div>

            {/* Primary CTA: Opens external app link & records live Firestore stats */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="h-11 px-3.5 rounded-xl bg-white/85 hover:bg-white border border-[#C8DCEB] text-[#28485E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                title="Salin tautan aplikasi"
              >
                {copied ? <Check className="w-4 h-4 text-[#2E855F]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Tersalin' : 'Salin Link'}</span>
              </button>

              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenClick}
                className="h-11 px-6 rounded-xl bg-[#2B4358] hover:bg-[#1E3345] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap"
              >
                <span>Buka Aplikasi</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Scrollable Play Store Detail Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-7">
          {/* Preview Banner Image */}
          <div className="rounded-2xl overflow-hidden border border-[#E3EEF5] bg-[#F5FAFD] aspect-[21/8] relative">
            <img
              src={ASSETS.catalogBanner}
              alt={`Pratinjau ${app.title}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A3144]/75 via-[#1A3144]/20 to-transparent flex items-end p-4 sm:p-5">
              <div className="text-white">
                <p className="text-xs font-medium text-[#D6EBF6]">Tautan Resmi Aplikasi</p>
                <p className="font-mono text-xs sm:text-sm truncate max-w-md">{app.url}</p>
              </div>
            </div>
          </div>

          {/* About This App */}
          <section className="space-y-2.5">
            <h3 className="font-display text-base font-bold text-[#1A3347]">Tentang Aplikasi Ini</h3>
            <p className="text-sm text-[#435D72] leading-relaxed whitespace-pre-line">
              {app.fullDescription}
            </p>
          </section>

          {/* Key Features */}
          {app.features && app.features.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-display text-base font-bold text-[#1A3347] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#3C7A89]" />
                <span>Fitur & Manfaat Utama</span>
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {app.features.map((feat, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F5F9FC] border border-[#E4EFF6] text-sm text-[#324D62]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#3E9A75] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Ratings & Reviews */}
          <section className="space-y-4 pt-2 border-t border-[#E8F1F7]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1A3347]">
                Ulasan Pengguna ({app.reviewCount})
              </h3>
              <span className="text-xs text-[#607A8E] font-mono tabular-nums">
                Rata-rata {app.ratingAvg.toFixed(1)} / 5.0
              </span>
            </div>

            {!alreadyReviewed && (
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-2xl bg-[#F6FAFD] border border-[#E2EEF6] p-4 space-y-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-semibold text-[#334F64]">
                    Bagikan pengalaman Anda menggunakan aplikasi ini:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Beri rating ${star} bintang`}
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            star <= rating
                              ? 'fill-[#E5A32E] text-[#E5A32E]'
                              : 'text-[#C2D4E1]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={500}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tulis ulasan singkat Anda..."
                    className="flex-1 h-10 px-3.5 rounded-xl bg-white border border-[#D4E4EF] text-sm text-[#1F3548] placeholder:text-[#8CA4B6] focus:outline-none focus:ring-2 focus:ring-[#3C7A89]/35"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="h-10 px-4 rounded-xl bg-[#3C7A89] hover:bg-[#316673] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}</span>
                  </button>
                </div>
                {reviewFeedback && (
                  <p className="text-xs font-medium text-[#2E6B56]">{reviewFeedback}</p>
                )}
              </form>
            )}

            {loadingReviews ? (
              <p className="text-xs text-[#647E92]">Memuat ulasan...</p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-[#6A8396]">
                Belum ada ulasan. Jadilah orang tua pertama yang membagikan ulasan!
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl bg-[#FAFDFE] border border-[#E6F0F7] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1D3548]">{rev.userName}</span>
                      <span className="text-xs text-[#6D869A] font-mono tabular-nums">
                        {formatShortDateTime(rev.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'fill-[#E5A32E] text-[#E5A32E]' : 'text-[#D3E1EB]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#3F5A6E] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
