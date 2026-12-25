import { FcGoogle } from 'react-icons/fc';
import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  LifeBuoy,
  Loader2,
  Mail,
  MessageSquare,
  PawPrint,
  Plus,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { FAQ_ITEMS } from '../data/petCatalog';
import { statusColorClasses } from '../components/PetArtwork';
import { formatRelativeOrDate } from '../lib/firestoreService';
import type { AppPage, SupportTicket } from '../types';

interface SupportPageProps {
  user: User | null;
  tickets: SupportTicket[];
  onSignIn: () => void;
  onOpenTicket: (ticketId: string) => void;
  onNavigate: (page: AppPage) => void;
}

const TOPICS = ['Pet submission', 'Payment', 'Account', 'Bug or problem', 'Other'] as const;

const EXTRA_FAQ: { q: string; a: string }[] = [
  {
    q: 'How long does it take to get a reply?',
    a: 'Most tickets and messages get a reply within a few hours. During busy times it can take up to 24 hours. You get an email as soon as we reply.',
  },
  {
    q: 'Where can I see my tickets?',
    a: 'Sign in and scroll to "Your tickets" on this page, or open your dashboard. Every pet submission and reply is saved there.',
  },
  {
    q: 'I did not get an email from Bloxistar. What should I do?',
    a: 'Check your Spam and Promotions folders, and make sure email updates are turned on in your dashboard settings. Your ticket on the site always has the latest replies.',
  },
];

export const SupportPage: React.FC<SupportPageProps> = ({
  user,
  tickets,
  onSignIn,
  onOpenTicket,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('Pet submission');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [robloxUsername, setRobloxUsername] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const faqs = useMemo(() => {
    const all = [...FAQ_ITEMS, ...EXTRA_FAQ];
    const q = search.trim().toLowerCase();
    return q ? all.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : all;
  }, [search]);

  const openTickets = tickets.filter((t) => t.status !== 'Closed' && t.status !== 'Resolved').length;

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return onSignIn();
    setError('');
    if (subject.trim().length < 3 || message.trim().length < 10) {
      setError('Please add a subject and a message of at least 10 characters.');
      return;
    }
    setSending(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ topic, subject, message, robloxUsername }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || 'We could not send your message. Please try again.');
      setSent(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-100';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#007dfe] to-[#1d4ed8] px-6 py-12 sm:px-12 sm:py-16 text-center text-white shadow-xl">
        <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/10" aria-hidden />
        <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-yellow-300/20" aria-hidden />
        <div className="relative space-y-5 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold">
            <LifeBuoy className="w-4 h-4" /> Bloxstar Support
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">How can we help you?</h1>
          <p className="text-sm sm:text-base text-blue-50">
            Search our answers, chat with our helper, or send a message to the team.
          </p>
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOpenFaq(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && scrollTo('faq')}
              placeholder="Search questions, e.g. payment, ticket, email"
              className="w-full rounded-2xl border-0 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 shadow-lg placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-yellow-300/60"
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs text-blue-50">
            <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" /> Replies usually within a few hours</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> We never ask for your password</span>
          </div>
        </div>
      </section>

      {/* Ways to get help */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            Icon: PawPrint,
            title: 'Sell your pets',
            text: 'Submit pets and a private ticket opens automatically.',
            cta: 'Start a submission',
            onClick: () => onNavigate('sell'),
            tint: 'bg-yellow-100 text-yellow-700',
          },
          {
            Icon: Bot,
            title: 'Quick help chat',
            text: 'Get instant answers from our helper, any time.',
            cta: 'Open chat',
            onClick: () => window.dispatchEvent(new Event('blx:open-chat')),
            tint: 'bg-sky-100 text-sky-700',
          },
          {
            Icon: Mail,
            title: 'Message the team',
            text: 'Questions about payment, your account or a problem.',
            cta: 'Send a message',
            onClick: () => scrollTo('contact'),
            tint: 'bg-blue-100 text-blue-700',
          },
        ].map(({ Icon, title, text, cta, onClick, tint }) => (
          <button
            key={title}
            type="button"
            onClick={onClick}
            className="group text-left rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563eb] hover:shadow-md"
          >
            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${tint}`}>
              <Icon className="w-6 h-6" />
            </span>
            <h2 className="font-display mt-4 text-lg font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">{text}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563eb]">
              {cta} <ArrowRight className="w-4 h-4 transition group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
      </section>

      {/* Your tickets */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Your tickets</h2>
            {user && tickets.length > 0 && (
              <p className="text-sm text-slate-500 mt-1">
                {openTickets} open · {tickets.length} total
              </p>
            )}
          </div>
          {user && (
            <button
              type="button"
              onClick={() => onNavigate('sell')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d4ed8]"
            >
              <Plus className="w-4 h-4" /> New pet submission
            </button>
          )}
        </div>

        {!user ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 text-center space-y-4">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-600">Sign in to see your tickets and replies from our team.</p>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FcGoogle className="w-4 h-4 shrink-0" aria-hidden /> Sign in with Google
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 text-center space-y-3">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-600">No tickets yet. A ticket opens when you submit pets.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onOpenTicket(t.id)}
                className="w-full text-left rounded-3xl border border-slate-200 bg-white p-5 hover:border-[#2563eb] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#2563eb]">{t.ticketNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeOrDate(t.updatedAt)}</span>
                    {t.unreadByUser && (
                      <span className="px-2 py-0.5 rounded-lg bg-yellow-400 text-slate-900 text-[10px] font-bold">New reply</span>
                    )}
                  </div>
                  <p className="font-display text-base sm:text-lg font-semibold text-slate-900 mt-0.5">{t.subject}</p>
                  <p className="text-xs text-slate-500 truncate">{t.lastMessagePreview}</p>
                </div>
                <span className={`self-start sm:self-center px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${statusColorClasses(t.status)}`}>
                  {t.status}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* FAQ */}
      <section id="faq" className="space-y-4 scroll-mt-24">
        <h2 className="font-display text-2xl font-bold text-slate-900">Frequently asked questions</h2>
        {faqs.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">No answers match “{search}”.</p>
            <button type="button" onClick={() => scrollTo('contact')} className="text-sm font-semibold text-[#2563eb]">
              Ask our team instead →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i || search.trim().length > 0;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left hover:bg-slate-50"
                  >
                    <span className="font-display text-sm sm:text-base font-semibold text-slate-900">{faq.q}</span>
                    <ChevronDown className={`w-5 h-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-[#2563eb]' : ''}`} />
                  </button>
                  {isOpen && <p className="px-6 pb-5 -mt-1 text-sm text-slate-600 leading-relaxed">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact form */}
      <section id="contact" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Still need help?</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Send us a message and our team will reply to your email. For selling pets, use a pet submission so
            everything stays in one ticket.
          </p>
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">
              Bloxstar staff will never ask for your Roblox password, 2FA code or cookies. Never share them with anyone.
            </p>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          {sent ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h3 className="font-display text-xl font-bold text-slate-900">Message sent!</h3>
              <p className="text-sm text-slate-600">We will reply to {user?.email || 'your email'} soon.</p>
              <button type="button" onClick={() => setSent(false)} className="text-sm font-semibold text-[#2563eb]">
                Send another message
              </button>
            </div>
          ) : !user ? (
            <div className="py-8 text-center space-y-4">
              <Mail className="w-10 h-10 text-[#2563eb] mx-auto" />
              <p className="text-sm text-slate-600">Sign in so we know where to send our reply.</p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-6 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8]"
              >
                <FcGoogle className="w-4 h-4 shrink-0 bg-white rounded-full" aria-hidden /> Sign in to send a message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">Topic</span>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(t)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        topic === t
                          ? 'border-[#2563eb] bg-[#2563eb] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">Subject</span>
                  <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="What do you need help with?" className={inputCls} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">Roblox username (optional)</span>
                  <input value={robloxUsername} onChange={(e) => setRobloxUsername(e.target.value)} maxLength={40} placeholder="Your public Roblox username" className={inputCls} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Message</span>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={5} placeholder="Tell us what happened…" className={`${inputCls} resize-y`} />
                <span className="mt-1 block text-right text-[11px] text-slate-400">{message.length}/2000</span>
              </label>
              {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-slate-500">Reply goes to {user.email}</p>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-6 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? 'Sending…' : 'Send message'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
