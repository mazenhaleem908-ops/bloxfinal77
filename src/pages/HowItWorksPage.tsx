import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ClipboardCheck,
  Grid3X3,
  MessageSquareHeart,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/petCatalog';
import type { AppPage } from '../types';

interface HowItWorksPageProps {
  onNavigate: (page: AppPage) => void;
}

const GUIDE_STEPS = [
  {
    number: 'Step 1',
    title: 'Choose Your Pets',
    body: 'Open the Sell Your Pets page to view the interactive 3×3 Adopt Me-inspired trading grid. Tap any empty rounded slot with a plus icon to launch the Pet Selector Modal. Search by name, filter by category or rarity, revisit recently picked pets, and add as many pets as you need across unlimited pages.',
    tips: [
      'Add unlimited pages of 9 slots per submission for large pet bundles.',
      'Click any filled slot anytime to edit F/R/N/M badges, replace, or remove it.',
    ],
    icon: Grid3X3,
    panel: 'bg-[#eff6ff]',
    iconColor: 'text-[#2563eb]',
  },
  {
    number: 'Step 2',
    title: 'Customize Pet Details',
    body: 'After selecting a pet, customize its exact in-game traits so the Bloxistar team sees accurate records from the very first message. Mark potion options (Normal, Fly, Ride, or Fly Ride), and Neon tier (Normal, Neon, or Mega Neon).',
    tips: [
      'Potion status shows cleanly inside every grid slot.',
      'Neon and Mega Neon pets get distinct visual rings for easy review.',
    ],
    icon: SlidersHorizontal,
    panel: 'bg-[#fefce8]',
    iconColor: 'text-amber-600',
  },
  {
    number: 'Step 3',
    title: 'Review Your Submission',
    body: 'Before confirming, review the full summary card showing every selected pet, potion status, neon tier, total count, and optional inventory screenshots. Select whether you prefer Website Support Ticket notifications, Email notifications, or both.',
    tips: [
      'Jump back to any grid slot to adjust details before submitting.',
      'Only upload PNG, JPEG, or WebP screenshots under 3 MB.',
    ],
    icon: ClipboardCheck,
    panel: 'bg-[#eff6ff]',
    iconColor: 'text-sky-600',
  },
  {
    number: 'Step 4',
    title: 'Open a Support Ticket',
    body: 'Submitting creates a unique BLX request number and automatically launches a linked TKT support ticket. Reply directly with the Bloxistar team, upload follow-up screenshots, track status updates, and receive real-time in-app notifications.',
    tips: [
      'Statuses move transparently from New to Under Review, Waiting for Customer, In Discussion, Resolved, and Closed.',
      'Eligible closed or resolved tickets can be reopened from your dashboard.',
    ],
    icon: MessageSquareHeart,
    panel: 'bg-[#fefce8]',
    iconColor: 'text-amber-600',
  },
];

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onNavigate }) => {
  return (
    <div className="bg-white">
      <section className="bg-slate-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 leading-tight">
              How Bloxistar Works
            </h1>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors"
              >
                Start Submitting
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Adopt Me colorful pets showcase"
              referrerPolicy="no-referrer"
              className="w-full max-w-[560px] h-auto object-contain block drop-shadow-[0_14px_24px_rgba(37,99,235,0.22)]"
            />
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        {GUIDE_STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
            >
              <div className="md:col-span-3 flex md:flex-col items-center md:items-start gap-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${step.panel} ${step.iconColor}`}>
                  <Icon className="w-7 h-7" />
                </div>
                <span className="font-mono text-sm font-semibold text-slate-500">{step.number}</span>
              </div>
              <div className="md:col-span-9 space-y-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  {step.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{step.body}</p>
                <ul className="space-y-2 pt-1 text-sm text-slate-700">
                  {step.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          );
        })}

        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-12 h-12 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-xl font-semibold text-slate-900">
              Your Roblox account stays strictly private
            </h3>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              Bloxistar will never ask for your password, two-factor codes, or cookies. All
              account coordination happens inside authorized Roblox systems.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] transition-colors whitespace-nowrap shrink-0"
          >
            Sell Your Pets
          </button>
        </div>
      </section>
    </div>
  );
};
