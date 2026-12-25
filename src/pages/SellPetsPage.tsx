import { FcGoogle } from 'react-icons/fc';
import { RobloxCheck } from '../components/RobloxCheck';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  ImagePlus,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { SiBitcoin, SiCashapp, SiPaypal, SiRoblox, SiVenmo } from 'react-icons/si';
import {
  PetArtwork,
  PetAttributeBadges,
  potionShortLabel,
  rarityTextClass,
} from '../components/PetArtwork';
import { PetSelectorModal } from '../components/PetSelectorModal';
import { createSubmissionWithTicket, uploadScreenshot } from '../lib/firestoreService';
import {
  LIMITS,
  type AppPage,
  type ContactPreference,
  type DashboardTab,
  type PetCatalogItem,
  type PetCategory,
  type PrivateContact,
  type SelectedPetSlot,
  type UploadedImage,
  type UserProfile,
} from '../types';

interface SellPetsPageProps {
  user: User | null;
  profile: UserProfile | null;
  contact: PrivateContact | null;
  pets: PetCatalogItem[];
  categories: PetCategory[];
  slots: SelectedPetSlot[];
  setSlots: React.Dispatch<React.SetStateAction<SelectedPetSlot[]>>;
  recentPetIds: string[];
  onRecordRecentPet: (petId: string) => void;
  onSignIn: () => void;
  onOpenTicket: (ticketId: string) => void;
  onNavigate: (page: AppPage, dashboardTab?: DashboardTab) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onSubmissionComplete: () => void;
}

const PAYMENTS = [
  { name: 'Crypto', Icon: SiBitcoin, color: '#f7931a' },
  { name: 'PayPal', Icon: SiPaypal, color: '#003087' },
  { name: 'Cash App', Icon: SiCashapp, color: '#00c244' },
  { name: 'Venmo', Icon: SiVenmo, color: '#008cff' },
  { name: 'Robux', Icon: SiRoblox, color: '#111827' },
  { name: 'Other', Icon: Ellipsis, color: '#64748b' },
];

type SellStep = 'grid' | 'summary' | 'contact' | 'confirmed';

interface ConfirmationResult {
  submissionId: string;
  requestNumber: string;
  ticketId: string;
  ticketNumber: string;
  totalPets: number;
  createdDate: string;
}

export const SellPetsPage: React.FC<SellPetsPageProps> = ({
  user,
  profile,
  contact,
  pets,
  categories,
  slots,
  setSlots,
  recentPetIds,
  onRecordRecentPet,
  onSignIn,
  onOpenTicket,
  onNavigate,
  onNotify,
  onSubmissionComplete,
}) => {
  const [step, setStep] = useState<SellStep>('grid');
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [robloxUsername, setRobloxUsername] = useState(profile?.robloxUsername || '');
  const [contactPref, setContactPref] = useState<ContactPreference>(
    contact?.preferredContact || 'both',
  );
  const [email, setEmail] = useState(contact?.email || user?.email || '');
  const [notes, setNotes] = useState('');
  const [payment, setPayment] = useState('');
  const [paymentOther, setPaymentOther] = useState('');
  const [guardianOk, setGuardianOk] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filledName = useRef(false);
  const filledEmail = useRef(false);
  useEffect(() => {
    if (filledName.current || !profile?.robloxUsername) return;
    filledName.current = true;
    setRobloxUsername((v) => v || profile.robloxUsername || '');
  }, [profile?.robloxUsername]);

  useEffect(() => {
    const saved = contact?.email || user?.email;
    if (filledEmail.current || !saved) return;
    filledEmail.current = true;
    setEmail((v) => v || saved);
  }, [contact?.email, user?.email]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const slotMap = useMemo(() => {
    const map = new Map<string, SelectedPetSlot>();
    slots.forEach((s) => map.set(s.slotKey, s));
    return map;
  }, [slots]);

  const highestActivePage = useMemo(() => {
    let max = 0;
    slots.forEach((s) => {
      if (s.pageIndex > max) max = s.pageIndex;
    });
    return max;
  }, [slots]);

  const visiblePages = Math.min(LIMITS.MAX_PAGES, Math.max(currentPageIdx + 1, highestActivePage + 1));

  const openSlotModal = (slotIdx: number) => {
    setActiveSlotIdx(slotIdx);
    setModalOpen(true);
  };

  // Fills the chosen slot first, then the next empty ones.
  const handleSaveSlot = (next: SelectedPetSlot, qty: number) => {
    setSlots((prev) => {
      const out = prev.filter((item) => item.slotKey !== next.slotKey);
      const taken = new Set(out.map((item) => item.slotKey));
      const start = next.pageIndex * 9 + next.slotIndex;
      const total = LIMITS.MAX_PAGES * 9;
      let left = qty;
      for (let n = 0; n < total && left > 0 && out.length < LIMITS.MAX_PETS; n++) {
        const pos = (start + n) % total;
        const pageIndex = Math.floor(pos / 9);
        const slotIndex = pos % 9;
        const slotKey = `${pageIndex}-${slotIndex}`;
        if (taken.has(slotKey)) continue;
        out.push({ ...next, slotKey, pageIndex, slotIndex });
        left--;
      }
      return out.sort((a, b) => a.pageIndex * 9 + a.slotIndex - (b.pageIndex * 9 + b.slotIndex));
    });
    onRecordRecentPet(next.petId);
  };

  const handleRemoveSlot = (slotKey: string) => {
    setSlots((prev) => prev.filter((item) => item.slotKey !== slotKey));
  };

  const handleClearAll = () => {
    setSlots([]);
    setCurrentPageIdx(0);
    onNotify('info', 'Selection cleared', 'All pet slots are empty again.');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    if (!user) {
      onNotify('info', 'Sign in to attach screenshots', 'Please sign in first so your images save securely.');
      onSignIn();
      return;
    }

    if (images.length + files.length > 8) {
      onNotify('error', 'Attachment limit reached', 'You can upload up to 8 screenshots per submission.');
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const uploaded = await uploadScreenshot(user, file);
        setImages((prev) => [...prev, uploaded]);
      }
      onNotify('success', 'Screenshot attached', 'Your image is ready to include with the request.');
    } catch (err) {
      onNotify(
        'error',
        'Upload failed',
        err instanceof Error ? err.message : 'Unable to upload screenshot.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!user || !profile) {
      onNotify('info', 'Sign in required', 'Sign in with Google to save your submission and open a support ticket.');
      onSignIn();
      return;
    }
    if (slots.length === 0) {
      onNotify('error', 'No pets selected', 'Please choose at least one pet on the grid.');
      setStep('grid');
      return;
    }
    if (!robloxUsername.trim()) {
      onNotify('error', 'Roblox username required', 'Please enter your public Roblox username (never your password).');
      return;
    }
    if ((contactPref === 'email' || contactPref === 'both') && !email.includes('@')) {
      onNotify('error', 'Valid email required', 'Please provide an email address for notifications.');
      return;
    }

    const method = payment === 'Other' ? paymentOther.trim() : payment;
    if (!method) {
      onNotify('error', 'Payment method required', 'Choose how you would like to be paid.');
      return;
    }
    if (!guardianOk) {
      onNotify('error', 'Please confirm', 'Confirm you are 18+ or have a parent’s permission.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createSubmissionWithTicket({
        user,
        profile,
        robloxUsername,
        contactPreference: contactPref,
        email,
        // Stored inside notes so the current database rules accept it.
        notes: `Payment method: ${method}\n${notes}`,
        selectedPets: slots,
        images,
      });

      setConfirmation({
        ...result,
        totalPets: slots.length,
        createdDate: new Date().toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
      });
      setSlots([]);
      setImages([]);
      setNotes('');
      setPayment('');
      setPaymentOther('');
      setGuardianOk(false);
      setStep('confirmed');
      onSubmissionComplete();
      onNotify(
        'success',
        `Request ${result.requestNumber} submitted!`,
        `Support ticket ${result.ticketNumber} is now open.`,
      );
    } catch (err) {
      onNotify(
        'error',
        'Could not submit request',
        err instanceof Error ? err.message : 'Please try again in a moment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const activeModalSlot = slotMap.get(`${currentPageIdx}-${activeSlotIdx}`) || null;

  const stepIndicators: { id: SellStep; label: string }[] = [
    { id: 'grid', label: '1. Select Pets' },
    { id: 'summary', label: '2. Review Summary' },
    { id: 'contact', label: '3. Contact Preferences' },
    { id: 'confirmed', label: '4. Confirmation' },
  ];

  const stepOrder: SellStep[] = ['grid', 'summary', 'contact', 'confirmed'];
  const currentStepIdx = stepOrder.indexOf(step);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Header & Stepper */}
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Sell Your Pets
        </h1>
      </div>

      {/* Horizontal Stepper */}
      <div className="mb-10 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
        {stepIndicators.map((s, idx) => {
          const isCurrent = s.id === step;
          const isDone = idx < currentStepIdx;
          return (
            <button
              key={s.id}
              type="button"
              disabled={step === 'confirmed' || idx > currentStepIdx}
              onClick={() => idx < currentStepIdx && setStep(s.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#2563eb] text-white'
                  : isDone
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-400 cursor-default'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* STEP 1: 3x3 VISUAL PET SELECTOR */}
      {step === 'grid' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <div className="rounded-xl border border-blue-200/80 bg-white p-5 sm:p-8 ">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Trading Grid · Page {currentPageIdx + 1}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {slots.length} {slots.length === 1 ? 'pet' : 'pets'} selected across {visiblePages}{' '}
                    {visiblePages === 1 ? 'page' : 'pages'}
                  </p>
                </div>

                {slots.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg border border-rose-200 bg-white"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* 3x3 Grid */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {Array.from({ length: LIMITS.SLOTS_PER_PAGE }).map((_, idx) => {
                  const key = `${currentPageIdx}-${idx}`;
                  const slot = slotMap.get(key);
                  if (slot) {
                    return (
                      <motion.div
                        key={key}
                        layout
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="group relative aspect-square rounded-3xl border border-blue-200 bg-white p-2 sm:p-3 flex flex-col items-center justify-between hover:border-[#2563eb] hover:shadow-md transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => openSlotModal(idx)}
                          className="w-full flex-1 flex flex-col items-center justify-center min-h-0"
                        >
                          <div className="relative">
                            <PetArtwork
                              name={slot.petName}
                              imageUrl={slot.imageUrl}
                              svgKey={slot.svgKey}
                              accentColor={slot.accentColor}
                              neonType={slot.neonType}
                              size="lg"
                              className="w-12 h-12 sm:w-20 sm:h-20 p-1.5"
                            />
                            <PetAttributeBadges
                              potion={slot.potion}
                              neonType={slot.neonType}
                              size="xs"
                              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2"
                            />
                          </div>
                          <p className="font-display text-xs sm:text-sm font-semibold text-slate-900 mt-2.5 line-clamp-1 text-center px-1">
                            {slot.petName}
                          </p>
                        </button>

                        {/* Hover Edit/Remove actions */}
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            aria-label={`Edit ${slot.petName}`}
                            onClick={() => openSlotModal(idx)}
                            className="w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-[#2563eb] hover:border-blue-300 flex items-center justify-center shadow-xs"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${slot.petName}`}
                            onClick={() => handleRemoveSlot(key)}
                            className="w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300 flex items-center justify-center shadow-xs"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.button
                      key={key}
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => openSlotModal(idx)}
                      aria-label={`Add pet to slot ${idx + 1} on page ${currentPageIdx + 1}`}
                      className="aspect-square rounded-3xl border-2 border-dashed border-blue-200 bg-white/85 hover:border-[#2563eb] hover:bg-blue-50/60 transition-colors flex flex-col items-center justify-center gap-1.5 text-blue-400 hover:text-[#2563eb]"
                    >
                      <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
                        <Plus className="w-6 h-6 sm:w-7 sm:h-7" />
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Extra pages for large submissions */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 pt-5 border-t border-blue-100">
                {visiblePages > 1 && Array.from({ length: visiblePages }).map((_, pIdx) => (
                  <button key={pIdx} type="button" onClick={() => setCurrentPageIdx(pIdx)}
                    aria-current={currentPageIdx === pIdx ? 'page' : undefined}
                    className={`px-4 py-2 rounded-full text-xs font-semibold ${currentPageIdx === pIdx ? 'bg-[#2563eb] text-white' : 'border border-slate-200 text-slate-700'}`}>
                    Page {pIdx + 1}
                  </button>
                ))}
                {visiblePages < LIMITS.MAX_PAGES && (
                  <button type="button" onClick={() => setCurrentPageIdx(visiblePages)}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-blue-300 px-5 py-2 text-xs font-bold text-[#2563eb] hover:bg-blue-50">
                    <Plus className="w-4 h-4" />
                    Add another page
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Summary Rail */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900">Your Selection</h3>
                <span className="font-mono text-sm font-semibold text-[#2563eb] tabular-nums">
                  {slots.length} {slots.length === 1 ? 'pet' : 'pets'}
                </span>
              </div>

              {slots.length === 0 ? (
                <p className="text-sm text-slate-500 leading-relaxed py-4">
                  Click any plus slot on the grid to add your first Adopt Me pet.
                </p>
              ) : (
                <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {slots.map((s) => (
                    <li
                      key={s.slotKey}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5"
                    >
                      <PetArtwork
                        name={s.petName}
                        imageUrl={s.imageUrl}
                        svgKey={s.svgKey}
                        accentColor={s.accentColor}
                        neonType={s.neonType}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">{s.petName}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {potionShortLabel(s.potion, s.neonType)}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${s.petName}`}
                        onClick={() => handleRemoveSlot(s.slotKey)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                disabled={slots.length === 0}
                onClick={() => setStep('summary')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] py-3 px-6 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Review Submission
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 leading-relaxed">
                Bloxistar never requests Roblox passwords, cookies, or login codes. Your submission
                opens a private support ticket with our team.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: SUMMARY & SCREENSHOTS */}
      {step === 'summary' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Submission Summary
                </h2>
                <p className="text-sm text-slate-600 mt-1 tabular-nums">
                  {slots.length} selected {slots.length === 1 ? 'pet' : 'pets'} ready for review
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('grid')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Edit Pets
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {slots.map((slot) => (
                <div
                  key={slot.slotKey}
                  className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 flex items-center gap-3.5"
                >
                  <PetArtwork
                    name={slot.petName}
                    imageUrl={slot.imageUrl}
                    svgKey={slot.svgKey}
                    accentColor={slot.accentColor}
                    neonType={slot.neonType}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-semibold ${rarityTextClass(slot.rarity)}`}>
                      {slot.rarity}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                      {slot.petName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {slot.categoryId === 'cat_petwear' ? 'Pet Wear' : `${slot.potion} · ${slot.neonType}`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      Page {slot.pageIndex + 1} · Slot {slot.slotIndex + 1}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Inventory Screenshots */}
            <div className="pt-6 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Inventory Screenshots (Optional)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Attach PNG, JPEG, or WebP screenshots (max 3 MB each, up to 8 images).
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleUploadFiles}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-5 py-2 text-xs font-semibold text-[#2563eb] hover:bg-blue-100 transition-colors disabled:opacity-50"
                >
                  {uploading ? <Upload className="w-4 h-4 animate-bounce" /> : <ImagePlus className="w-4 h-4" />}
                  {uploading ? 'Uploading…' : 'Upload Screenshots'}
                </button>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50"
                    >
                      <img
                        src={img.url}
                        alt={img.fileName}
                        referrerPolicy="no-referrer"
                        className="w-full h-28 object-cover"
                      />
                      <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 bg-white">
                        <span className="text-[11px] text-slate-600 truncate">{img.fileName}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${img.fileName}`}
                          onClick={() => setImages((prev) => prev.filter((i) => i.id !== img.id))}
                          className="text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep('grid')}
                className="rounded-lg border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Selection
              </button>
              <button
                type="button"
                onClick={() => setStep('contact')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors"
              >
                Continue to Contact
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: CONTACT PREFERENCES */}
      {step === 'contact' && (
        <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Contact Preferences
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Tell us how you would like updates on your {slots.length}-pet request. Your contact
              information stays private.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">
              Safety reminder: Only share your <strong>public Roblox username</strong>. Bloxistar
              never asks for passwords, verification codes, or authentication cookies.
            </p>
          </div>

          {!user && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Sign in with Google to submit
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Your {slots.length} selected pets will stay saved while you sign in.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8] whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2"
              >
                <FcGoogle className="w-4 h-4 shrink-0 bg-white rounded-full" aria-hidden /> Sign In with Google
              </button>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="blx-roblox-username" className="block text-sm font-semibold text-slate-900 mb-1.5">
                Public Roblox Username
              </label>
              <input
                id="blx-roblox-username"
                type="text"
                maxLength={LIMITS.ROBLOX_USERNAME_MAX}
                value={robloxUsername}
                onChange={(e) => setRobloxUsername(e.target.value)}
                placeholder="e.g. PastelTrainer22"
                className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
              <RobloxCheck username={robloxUsername} />
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900">How should we notify you?</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'ticket' as ContactPreference,
                    label: 'Support Ticket',
                    desc: 'Updates right inside the website.',
                    icon: MessageSquare,
                  },
                  {
                    id: 'email' as ContactPreference,
                    label: 'Email Notifications',
                    desc: 'Prefer email updates.',
                    icon: Mail,
                  },
                  {
                    id: 'both' as ContactPreference,
                    label: 'Both',
                    desc: 'Website ticket plus email updates.',
                    icon: CheckCircle2,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = contactPref === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setContactPref(opt.id)}
                      className={`text-left rounded-2xl border p-4 transition-colors ${
                        active
                          ? 'border-[#2563eb] bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:border-blue-200'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mb-2 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`}
                      />
                      <p className="text-sm font-semibold text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {(contactPref === 'email' || contactPref === 'both') && (
              <div>
                <label htmlFor="blx-contact-email" className="block text-sm font-semibold text-slate-900 mb-1.5">
                  Private Notification Email
                </label>
                <input
                  id="blx-contact-email"
                  type="email"
                  maxLength={LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900">How would you like to be paid?</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PAYMENTS.map(({ name: m, Icon, color }, i) => (
                  <button key={m} type="button" aria-pressed={payment === m} onClick={() => setPayment(m)}
                    style={{ animationDelay: `${i * 45}ms` }}
                    className={`blx-sheet rounded-2xl border-2 py-4 text-sm font-bold transition-all hover:-translate-y-1 active:scale-95 ${
                      payment === m ? 'border-[#2563eb] bg-blue-50 text-[#2563eb] shadow-md' : 'border-slate-200 bg-white text-slate-700'
                    }`}>
                    <Icon aria-hidden="true" className={`mx-auto mb-2 w-7 h-7 ${m === 'Venmo' ? 'scale-[2]' : ''}`} style={{ color }} />
                    {m}
                  </button>
                ))}
              </div>
              {payment === 'Other' && (
                <input type="text" maxLength={60} value={paymentOther} onChange={(e) => setPaymentOther(e.target.value)}
                  aria-label="Other payment method" placeholder="Which method?"
                  className="blx-page w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm" />
              )}
              <p className="text-xs text-slate-500">
                Payment details are arranged in your private ticket. Never share passwords, login codes, card numbers or wallet recovery phrases.
              </p>
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={guardianOk} onChange={(e) => setGuardianOk(e.target.checked)} className="mt-0.5" />
                I am 18 or older, or a parent or guardian approves this request.
              </label>
            </div>

            <div>
              <label htmlFor="blx-submission-notes" className="block text-sm font-semibold text-slate-900 mb-1.5">
                Additional Notes (Optional)
              </label>
              <textarea
                id="blx-submission-notes"
                rows={4}
                maxLength={LIMITS.NOTES_MAX - 90}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share your availability or any extra details about your selected pets…"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              />
              <p className="text-[11px] text-slate-400 mt-1 text-right tabular-nums">
                {notes.length}/{LIMITS.NOTES_MAX - 90}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep('summary')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Summary
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting…' : 'Confirm & Open Support Ticket'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: CONFIRMATION */}
      {step === 'confirmed' && confirmation && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto rounded-xl border border-emerald-200 bg-white p-8 sm:p-10 text-center space-y-6"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h2 className="font-display text-3xl font-bold text-slate-900">
              Submission Confirmed!
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your pet request is saved and a private support ticket has been opened automatically
              with the Bloxistar team.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Request Number</p>
              <p className="font-mono text-base font-semibold text-[#2563eb] mt-0.5 tabular-nums">
                {confirmation.requestNumber}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Support Ticket</p>
              <p className="font-mono text-base font-semibold text-slate-900 mt-0.5 tabular-nums">
                {confirmation.ticketNumber}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Submission Date</p>
              <p className="text-sm font-medium text-slate-800 mt-0.5">{confirmation.createdDate}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Pets · Status</p>
              <p className="text-sm font-medium text-slate-800 mt-0.5 tabular-nums">
                {confirmation.totalPets} {confirmation.totalPets === 1 ? 'pet' : 'pets'} · New
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenTicket(confirmation.ticketId)}
              className="rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors"
            >
              Open Support Ticket
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard', 'requests')}
              className="rounded-lg border border-slate-200 bg-white px-7 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              View My Requests
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setStep('grid');
            }}
            className="text-xs font-semibold text-slate-500 hover:text-[#2563eb]"
          >
            Submit another batch of pets
          </button>
        </motion.div>
      )}

      <PetSelectorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        pets={pets}
        categories={categories}
        recentPetIds={recentPetIds}
        existingSlot={activeModalSlot}
        pageIndex={currentPageIdx}
        slotIndex={activeSlotIdx}
        onSaveSlot={handleSaveSlot}
        onRemoveSlot={handleRemoveSlot}
        freeSlots={LIMITS.MAX_PETS - slots.length + (activeModalSlot ? 1 : 0)}
      />
    </div>
  );
};
