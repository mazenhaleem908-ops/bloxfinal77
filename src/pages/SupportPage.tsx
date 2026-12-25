import { FcGoogle } from 'react-icons/fc';
import React from 'react';
import { ArrowRight, MessageSquare, Plus, ShieldCheck } from 'lucide-react';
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

export const SupportPage: React.FC<SupportPageProps> = ({
  user,
  tickets,
  onSignIn,
  onOpenTicket,
  onNavigate,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="font-display text-4xl font-bold text-slate-900">
          Two-Way Support Tickets
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-7 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8]"
          >
            <Plus className="w-4 h-4" />
            New Pet Submission
          </button>
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-lg border border-slate-200 bg-white px-7 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-2"
            >
              <FcGoogle className="w-4 h-4 shrink-0 bg-white rounded-full" aria-hidden /> Sign In to View Tickets
            </button>
          )}
        </div>
      </div>

      {/* User tickets */}
      {user && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Your Tickets</h2>
          {tickets.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-10 text-center space-y-3">
              <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600">
                No tickets opened yet. Start by submitting pets on the 3×3 grid.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
              >
                Go to Sell Your Pets
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTicket(t.id)}
                  className="w-full text-left rounded-3xl border border-slate-200 bg-white p-5 hover:border-[#2563eb] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#2563eb]">{t.ticketNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeOrDate(t.updatedAt)}</span>
                      {t.unreadByUser && (
                        <span className="px-2 py-0.5 rounded-lg bg-yellow-400 text-slate-900 text-[10px] font-bold">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                      {t.subject}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{t.lastMessagePreview}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${statusColorClasses(t.status)}`}>
                    {t.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Safety Banner */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 flex items-start gap-4">
        <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">Safety First</h3>
          <p className="text-sm text-slate-600 leading-relaxed mt-1">
            Bloxistar staff will never ask for your Roblox password, 2FA code, or authentication
            cookies inside any ticket or email. Always keep account credentials private.
          </p>
        </div>
      </div>

      {/* Quick FAQ */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">Common Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQ_ITEMS.map((faq) => (
            <div key={faq.q} className="rounded-3xl border border-slate-100 bg-white p-6 space-y-2">
              <h3 className="font-display text-base font-semibold text-slate-900">{faq.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
