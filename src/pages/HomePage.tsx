import React, { useState } from 'react';
import { ChevronDown, Grid3X3, KeyRound, MessageSquareHeart, Send, Ticket, UserCheck } from 'lucide-react';
import PETS from '../data/adoptMePets.json';
import { PetArtwork } from '../components/PetArtwork';
import type { AccentColor } from '../types';
import { FAQ_ITEMS, HERO_BANNER_IMAGE } from '../data/petCatalog';
import type { AppPage } from '../types';

interface HomePageProps {
  petCount: number;
  onNavigate: (page: AppPage) => void;
}

const HOW_STEPS = [
  {
    num: '01',
    title: 'Select Your Pets',
    desc: 'Open our 3×3 Adopt Me-inspired grid, tap any slot, pick your pets, and mark Fly, Ride, Neon, or Mega Neon icons.',
    icon: Grid3X3,
    tint: 'bg-blue-50 text-[#2563eb]',
  },
  {
    num: '02',
    title: 'Submit Your Request',
    desc: 'Attach optional inventory screenshots, enter your public Roblox username, and confirm your request for direct review.',
    icon: Send,
    tint: 'bg-yellow-50 text-amber-600',
  },
  {
    num: '03',
    title: 'Contact Our Team',
    desc: 'Every submission generates a unique BLX request ID and opens a private support ticket directly with the Bloxistar team.',
    icon: MessageSquareHeart,
    tint: 'bg-emerald-50 text-emerald-600',
  },
];

const TOP_PETS = [...PETS].sort((a, b) => a.valueRank - b.valueRank).slice(0, 6);

const SAFETY = [
  { icon: KeyRound, title: 'No password needed', desc: 'We never ask for your Roblox password, cookies or login codes.' },
  { icon: UserCheck, title: 'Just your username', desc: 'Your public Roblox username is enough to send a request.' },
  { icon: Ticket, title: 'Private ticket', desc: 'Every request gets its own ticket where you talk to our team.' },
];

export const HomePage: React.FC<HomePageProps> = ({
  petCount,
  onNavigate,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-blue-50 to-white min-h-[calc(100svh-64px)] lg:min-h-svh flex items-center">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-20 lg:pt-28 pb-6 grid gap-6 lg:grid-cols-2 items-center">
          <div className="blx-hero-text space-y-8 text-center lg:text-start">
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-slate-900 leading-[1.08]">
              Sell your Adopt Me pets
            </h1>
            <a href="https://www.trustpilot.com/review/bloxistar.com" target="_blank" rel="noopener noreferrer"
              aria-label="Bloxistar on Trustpilot: 3.7 out of 5, 1 review"
              className="mx-auto lg:mx-0 block w-full max-w-[13rem] rounded-lg text-[#191919] focus-visible:ring-2 focus-visible:ring-blue-400">
              <span className="flex flex-col items-center gap-2">
                <span className="flex items-center gap-2 text-xl font-bold tracking-tight">
                  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-[#00b67a]" aria-hidden><path d="M12 0.8l2.7 8.3H23.4l-7 5.1 2.7 8.4-7.1-5.2-7.1 5.2 2.7-8.4-7-5.1h8.7z" /></svg>
                  Trustpilot
                </span>
              </span>
              <span className="mt-2 grid grid-cols-5 gap-0.5" aria-hidden>
                {[100, 100, 100, 50, 0].map((fill, i) => (
                  <span key={i} className="flex aspect-square items-center justify-center"
                    style={{ background: `linear-gradient(90deg, #00b67a ${fill}%, #dcdce6 ${fill}%)` }}>
                    <svg viewBox="0 0 24 24" className="h-4/5 fill-white"><path d="M12 0.8l2.7 8.3H23.4l-7 5.1 2.7 8.4-7.1-5.2-7.1 5.2 2.7-8.4-7-5.1h8.7z" /></svg>
                  </span>
                ))}
              </span>
              <span className="mt-1.5 block text-center text-sm"><b>3.7</b> out of 5 · 1 review</span>
            </a>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <button type="button" onClick={() => onNavigate('sell')}
                className="rounded-2xl bg-yellow-400 px-10 py-4 text-lg font-bold text-slate-950 hover:bg-yellow-300">
                Sell your pets
              </button>
              <button type="button" onClick={() => onNavigate('how-it-works')}
                className="rounded-2xl border-2 border-blue-200 px-10 py-3.5 text-lg font-bold text-blue-700 hover:bg-blue-50">
                How it works
              </button>
            </div>
          </div>
          <img src={HERO_BANNER_IMAGE} alt="Adopt Me pets" referrerPolicy="no-referrer" className="blx-hero-art w-full h-auto max-h-[34svh] lg:max-h-[60svh] object-contain" />
        </div>
      </section>

      <section className="blx-reveal max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center">Pets you can send us</h2>
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {TOP_PETS.map((pet) => (
            <button key={pet.id} type="button" onClick={() => onNavigate('sell')}
              className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 hover:border-blue-400">
              <PetArtwork name={pet.name} imageUrl={pet.imageUrl} svgKey={pet.svgKey}
                accentColor={pet.accentColor as AccentColor} size="lg" />
              <span className="text-sm font-bold text-slate-900 text-center">{pet.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="blx-reveal bg-[#0a2863] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-8 md:grid-cols-3">
          {SAFETY.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex gap-4">
              <Icon className="w-7 h-7 shrink-0 text-yellow-400" aria-hidden />
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm text-blue-100">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">How to sell</h2>
        <ol className="space-y-5">
          {HOW_STEPS.map((step, i) => (
            <li key={step.num} className="blx-reveal flex gap-4">
              <span className="text-lg font-bold text-[#2563eb]">{i + 1}.</span>
              <div>
                <h3 className="font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="blx-reveal max-w-3xl mx-auto px-4 sm:px-6 pb-16">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Questions</h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQ_ITEMS.map((faq, idx) => (
            <div key={faq.q}>
              <button type="button" aria-expanded={openFaq === idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full py-4 flex items-center justify-between gap-4 text-start font-semibold text-slate-900">
                {faq.q}
                <ChevronDown className={`w-5 h-5 shrink-0 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <p className="blx-page pb-4 text-sm text-slate-600">{faq.a}</p>}
            </div>
          ))}
        </div>
      </section>
      <section className="blx-reveal max-w-3xl mx-auto px-4 sm:px-6 pb-16 text-center">
        <h2 className="text-3xl font-extrabold text-slate-900">Ready to sell your pets?</h2>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button type="button" aria-label="Click here" onClick={() => onNavigate('sell')} className="block">
            <img src="/assets/ssbd-glasses.png" alt="" className="w-52 sm:w-64" />
          </button>
          <button type="button" onClick={() => onNavigate('sell')}
            className="blx-cta-btn rounded-full bg-yellow-400 px-9 py-3.5 font-bold text-slate-950">
            Sell your pets
          </button>
        </div>
      </section>
    </div>
  );
};
