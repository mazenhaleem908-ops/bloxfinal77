import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, Users } from 'lucide-react';
import { statusColorClasses } from '../PetArtwork';
import { formatShortDate } from '../../lib/firestoreService';
import type { PetSubmission, SupportTicket, UserProfile } from '../../types';

interface AdminCustomersTabProps {
  profiles: UserProfile[];
  submissions: PetSubmission[];
  tickets: SupportTicket[];
  onOpenTicket: (ticketId: string) => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  profiles,
  submissions,
  tickets,
  onOpenTicket,
}) => {
  const [search, setSearch] = useState('');
  const [expandedUid, setExpandedUid] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        displayName: string;
        robloxUsername: string;
        submissions: PetSubmission[];
        tickets: SupportTicket[];
        totalPets: number;
        openTickets: number;
        lastActivityMs: number;
        lastActivityTs: PetSubmission['createdAt'];
      }
    >();

    for (const p of profiles) {
      map.set(p.uid, {
        uid: p.uid,
        displayName: p.displayName || 'Seller',
        robloxUsername: p.robloxUsername || '',
        submissions: [],
        tickets: [],
        totalPets: 0,
        openTickets: 0,
        lastActivityMs: p.updatedAt?.toMillis?.() || p.createdAt?.toMillis?.() || 0,
        lastActivityTs: p.updatedAt || p.createdAt || null,
      });
    }

    for (const s of submissions) {
      let entry = map.get(s.ownerId);
      if (!entry) {
        entry = {
          uid: s.ownerId,
          displayName: s.ownerName || 'Seller',
          robloxUsername: s.robloxUsername || '',
          submissions: [],
          tickets: [],
          totalPets: 0,
          openTickets: 0,
          lastActivityMs: 0,
          lastActivityTs: null,
        };
        map.set(s.ownerId, entry);
      }
      entry.submissions.push(s);
      entry.totalPets += s.totalPets || 0;
      if (s.robloxUsername && !entry.robloxUsername) entry.robloxUsername = s.robloxUsername;
      const ms = s.createdAt?.toMillis?.() || 0;
      if (ms > entry.lastActivityMs) {
        entry.lastActivityMs = ms;
        entry.lastActivityTs = s.createdAt;
      }
    }

    for (const t of tickets) {
      const entry = map.get(t.ownerId);
      if (!entry) continue;
      entry.tickets.push(t);
      if (t.status !== 'Resolved' && t.status !== 'Closed') entry.openTickets += 1;
      const ms = t.updatedAt?.toMillis?.() || 0;
      if (ms > entry.lastActivityMs) {
        entry.lastActivityMs = ms;
        entry.lastActivityTs = t.updatedAt;
      }
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (c) =>
          !q ||
          c.displayName.toLowerCase().includes(q) ||
          c.robloxUsername.toLowerCase().includes(q),
      )
      .sort((a, b) => b.submissions.length - a.submissions.length || b.lastActivityMs - a.lastActivityMs);
  }, [profiles, submissions, tickets, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] mb-1">
            <Users className="w-3.5 h-3.5" />
            Seller Directory
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Customer History</h2>
          <p className="text-xs text-slate-500 mt-1">
            Complete history of every seller who has submitted pets or opened support tickets with
            Bloxistar.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search seller or Roblox username…"
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm"
          />
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No matching customers found.
        </div>
      ) : (
        <div className="space-y-3">
          {customers.map((c) => {
            const expanded = expandedUid === c.uid;
            return (
              <div
                key={c.uid}
                className="rounded-3xl border border-slate-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedUid(expanded ? null : c.uid)}
                  className="w-full p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold text-slate-900 truncate">
                      {c.displayName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {c.robloxUsername ? `@${c.robloxUsername}` : 'No Roblox username'} · Last active{' '}
                      {formatShortDate(c.lastActivityTs)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs shrink-0">
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-slate-900">{c.submissions.length}</p>
                      <p className="text-slate-500">Requests</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-[#2563eb]">{c.totalPets}</p>
                      <p className="text-slate-500">Pets</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-amber-700">{c.openTickets}</p>
                      <p className="text-slate-500">Open</p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        expanded ? 'rotate-180 text-[#2563eb]' : ''
                      }`}
                    />
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50/60 p-5 space-y-2.5">
                    {c.submissions.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        This user has created an account but has not submitted any pets yet.
                      </p>
                    ) : (
                      c.submissions.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-semibold text-[#2563eb]">
                              {s.requestNumber}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                              {s.totalPets} pet{s.totalPets === 1 ? '' : 's'} ·{' '}
                              {formatShortDate(s.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusColorClasses(s.status)}`}
                            >
                              {s.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenTicket(s.ticketId)}
                              className="rounded-full border border-blue-200 bg-blue-50/60 px-3 py-1 text-[11px] font-semibold text-[#2563eb] hover:bg-[#2563eb] hover:text-white transition-colors"
                            >
                              Open Ticket
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
