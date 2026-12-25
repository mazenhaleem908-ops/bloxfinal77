import React, { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  ArrowLeft,
  ImagePlus,
  Lock,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { QUICK_REPLY_TEMPLATES } from '../data/petCatalog';
import { db, handleFirestoreError, isValidImageSrc, OperationType } from '../lib/firebase';
import {
  addAdminNote,
  fetchSubmissionDetails,
  fetchTicketMessagesAndMeta,
  formatShortDate,
  formatTime,
  markTicketReadByAdmin,
  markTicketReadByUser,
  reopenTicketByCustomer,
  sendTicketReply,
  updateTicketAdminFields,
  uploadScreenshot,
} from '../lib/firestoreService';
import {
  ALL_PRIORITIES,
  ALL_STATUSES,
  LIMITS,
  type AdminNote,
  type SubmissionImage,
  type SubmissionPet,
  type SupportTicket,
  type TicketAttachment,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
  type UploadedImage,
  type UserProfile,
} from '../types';
import { PetArtwork, potionShortLabel, statusColorClasses } from './PetArtwork';

interface TicketThreadViewProps {
  ticket: SupportTicket;
  user: User;
  profile: UserProfile;
  isAdminMode: boolean;
  onBack: () => void;
  onTicketUpdated: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const TicketThreadView: React.FC<TicketThreadViewProps> = ({
  ticket,
  user,
  profile,
  isAdminMode,
  onBack,
  onTicketUpdated,
  onNotify,
}) => {
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [adminNotes, setAdminNotes] = useState<AdminNote[]>([]);
  const [subPets, setSubPets] = useState<SubmissionPet[]>([]);
  const [subImages, setSubImages] = useState<SubmissionImage[]>([]);
  const [loading, setLoading] = useState(true);

  const [replyText, setReplyText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<UploadedImage | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [assignedInput, setAssignedInput] = useState(ticket.assignedTo || '');
  const [localStatus, setLocalStatus] = useState<TicketStatus>(ticket.status);
  const [localPriority, setLocalPriority] = useState<TicketPriority>(ticket.priority);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalStatus(ticket.status);
    setLocalPriority(ticket.priority);
    setAssignedInput(ticket.assignedTo || '');
  }, [ticket.id, ticket.status, ticket.priority, ticket.assignedTo]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    // Mark read on open
    if (isAdminMode && ticket.unreadByAdmin) {
      markTicketReadByAdmin(ticket.id).catch(() => {});
    } else if (!isAdminMode && ticket.unreadByUser) {
      markTicketReadByUser(ticket.id).catch(() => {});
    }

    Promise.all([
      fetchSubmissionDetails(ticket.submissionId),
      fetchTicketMessagesAndMeta(ticket.id, isAdminMode),
    ])
      .then(([subData, meta]) => {
        if (!active) return;
        setSubPets(subData.pets);
        setSubImages(subData.images);
        setAttachments(meta.attachments);
        setAdminNotes(meta.notes);
        setMessages(meta.messages);
      })
      .catch(() => {
        if (active) {
          onNotify('error', 'Unable to load ticket details', 'Please refresh and try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Live sync for message thread
    const msgPath = `support_tickets/${ticket.id}/messages`;
    const q = query(collection(db, msgPath), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as TicketMessage), id: d.id }))
          .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
        setMessages(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, msgPath);
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [ticket.id, ticket.submissionId, isAdminMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadScreenshot(user, file);
      setPendingAttachment(uploaded);
      onNotify('success', 'Image ready to send', uploaded.fileName);
    } catch (err) {
      onNotify('error', 'Upload failed', err instanceof Error ? err.message : 'Try another image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() && !pendingAttachment) return;
    setSending(true);
    try {
      await sendTicketReply({
        ticket: { ...ticket, status: localStatus, priority: localPriority },
        senderId: user.uid,
        senderName: isAdminMode ? 'Admin' : profile.displayName || user.displayName || 'Player',
        senderRole: isAdminMode ? 'admin' : 'user',
        body: replyText,
        attachment: pendingAttachment,
      });
      setReplyText('');
      if (pendingAttachment) {
        const meta = await fetchTicketMessagesAndMeta(ticket.id, isAdminMode);
        setAttachments(meta.attachments);
        setPendingAttachment(null);
      }
      onTicketUpdated();
    } catch (err) {
      onNotify('error', 'Reply failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleAdminFieldChange = async (updates: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assignedTo?: string;
  }) => {
    try {
      await updateTicketAdminFields({
        ticket: { ...ticket, status: localStatus, priority: localPriority, assignedTo: assignedInput },
        adminId: user.uid,
        adminName: profile.displayName || user.displayName || 'Admin',
        ...updates,
      });
      if (updates.status) setLocalStatus(updates.status);
      if (updates.priority) setLocalPriority(updates.priority);
      onTicketUpdated();
      onNotify('success', 'Ticket updated', updates.status ? `Status set to ${updates.status}.` : 'Changes saved.');
    } catch (err) {
      onNotify('error', 'Update failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await addAdminNote(
        ticket.id,
        user.uid,
        profile.displayName || user.displayName || 'Admin',
        noteText,
      );
      setNoteText('');
      const meta = await fetchTicketMessagesAndMeta(ticket.id, true);
      setAdminNotes(meta.notes);
      onNotify('success', 'Internal note saved', 'Visible only to administrators.');
    } catch (err) {
      onNotify('error', 'Could not save note', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleReopen = async () => {
    try {
      await reopenTicketByCustomer(
        ticket,
        user.uid,
        profile.displayName || user.displayName || 'Player',
      );
      setLocalStatus('In Discussion');
      onTicketUpdated();
      onNotify('success', 'Ticket reopened', 'Your ticket is back in In Discussion.');
    } catch (err) {
      onNotify('error', 'Could not reopen ticket', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const canCustomerReply = localStatus !== 'Closed';
  const canCustomerReopen = !isAdminMode && (localStatus === 'Closed' || localStatus === 'Resolved');
  const allImages = [
    ...subImages.map((i) => ({ id: i.id, url: i.url, fileName: i.fileName, source: 'Submission' })),
    ...attachments.map((a) => ({ id: a.id, url: a.url, fileName: a.fileName, source: 'Ticket' })),
  ].filter((img, idx, arr) => arr.findIndex((x) => x.url === img.url) === idx && isValidImageSrc(img.url));

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-3 py-1 rounded-lg text-xs font-semibold border ${statusColorClasses(localStatus)}`}>
            {localStatus}
          </span>
          {canCustomerReopen && (
            <button
              type="button"
              onClick={handleReopen}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reopen Ticket
            </button>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Column */}
        <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl border border-slate-200 bg-white flex flex-col overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#2563eb]">{ticket.ticketNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{ticket.requestNumber}</span>
              <span aria-hidden="true">·</span>
              <span>Opened {formatShortDate(ticket.createdAt)}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1 break-words">{ticket.subject}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {ticket.ownerName}
              {ticket.robloxUsername ? ` · Roblox: ${ticket.robloxUsername}` : ''}
              {` · ${ticket.totalPets} ${ticket.totalPets === 1 ? 'pet' : 'pets'}`}
            </p>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-3 sm:p-6 space-y-4 max-h-[60svh] sm:max-h-[520px] min-h-[260px] sm:min-h-[300px] overflow-y-auto bg-white">
            {loading ? (
              <div className="space-y-3 py-6">
                <div className="h-14 w-2/3 rounded-2xl bg-slate-100 animate-pulse" />
                <div className="h-14 w-1/2 rounded-2xl bg-blue-50 animate-pulse ml-auto" />
              </div>
            ) : messages.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No messages yet. Start the conversation below.
              </p>
            ) : (
              messages.map((msg) => {
                const isAdminMsg = msg.senderRole === 'admin';
                const alignRight = isAdminMode ? isAdminMsg : !isAdminMsg;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${alignRight ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500">
                      {isAdminMsg ? (
                        <Shield className="w-3 h-3 text-[#2563eb]" />
                      ) : (
                        <UserIcon className="w-3 h-3 text-slate-400" />
                      )}
                      <span className="font-semibold text-slate-700">
                        {isAdminMsg ? 'Admin' : msg.senderName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(msg.createdAt)}</span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                        alignRight
                          ? 'bg-[#2563eb] text-white'
                          : isAdminMsg
                            ? 'bg-blue-50 border border-blue-100 text-slate-800'
                            : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {msg.body}
                      {msg.attachmentUrl && isValidImageSrc(msg.attachmentUrl) && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(msg.attachmentUrl || null)}
                          className="mt-2.5 block rounded-xl overflow-hidden border border-white/20"
                        >
                          <img
                            src={msg.attachmentUrl}
                            alt={msg.attachmentName || 'Ticket attachment'}
                            referrerPolicy="no-referrer"
                            className="max-h-52 w-auto object-cover rounded-xl"
                          />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Admin Quick Replies */}
          {isAdminMode && (
            <div className="px-5 py-2.5 border-t border-slate-100 bg-blue-50/40 flex items-center gap-2 overflow-x-auto">
              <Sparkles className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
              <span className="text-[11px] font-semibold text-blue-700 shrink-0">Quick replies:</span>
              {QUICK_REPLY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => setReplyText(tpl.text)}
                  className="px-3 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-medium text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0 transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          )}

          {/* Composer */}
          {isAdminMode || canCustomerReply ? (
            <form onSubmit={handleSendReply} className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-3">
              {pendingAttachment && (
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white pl-2 pr-3 py-1 text-xs text-slate-700">
                  <img
                    src={pendingAttachment.url}
                    alt={pendingAttachment.fileName}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span className="max-w-[180px] truncate">{pendingAttachment.fileName}</span>
                  <button
                    type="button"
                    aria-label="Remove attachment"
                    onClick={() => setPendingAttachment(null)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAttach}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach screenshot"
                  aria-label="Attach screenshot"
                  className="p-3 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:text-[#2563eb] hover:border-blue-300 transition-colors disabled:opacity-50 shrink-0"
                >
                  <ImagePlus className="w-5 h-5" />
                </button>
                <textarea
                  rows={2}
                  maxLength={LIMITS.MESSAGE_MAX}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={isAdminMode ? 'Write a reply to the customer…' : 'Write a reply to Bloxistar support…'}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb] resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || (!replyText.trim() && !pendingAttachment)}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-bold text-white hover:bg-[#1d4ed8] transition-colors disabled:opacity-40 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-5 border-t border-slate-100 bg-slate-50 text-center space-y-2">
              <p className="text-xs text-slate-600">
                This ticket is currently closed. Reopen it if you need to add more details.
              </p>
              <button
                type="button"
                onClick={handleReopen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#2563eb] hover:bg-blue-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reopen Ticket
              </button>
            </div>
          )}
        </div>

        {/* Right Context Rail */}
        <div className="lg:col-span-4 space-y-5">
          {/* Admin Controls */}
          {isAdminMode && (
            <div className="rounded-3xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900">Admin Controls</h3>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={localStatus}
                  onChange={(e) => handleAdminFieldChange({ status: e.target.value as TicketStatus })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
                <select
                  value={localPriority}
                  onChange={(e) => handleAdminFieldChange({ priority: e.target.value as TicketPriority })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  {ALL_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Assigned Staff</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    value={assignedInput}
                    onChange={(e) => setAssignedInput(e.target.value)}
                    placeholder="Staff name"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdminFieldChange({ assignedTo: assignedInput })}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Selected Pets */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Submitted Pets</h3>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                {subPets.length || ticket.totalPets}
              </span>
            </div>
            {loading ? (
              <div className="h-20 rounded-2xl bg-slate-100 animate-pulse" />
            ) : subPets.length === 0 ? (
              <p className="text-xs text-slate-500">No pet records attached.</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {subPets.map((pet) => (
                  <li
                    key={pet.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-2"
                  >
                    <PetArtwork
                      name={pet.petName}
                      imageUrl={pet.imageUrl}
                      svgKey={pet.svgKey}
                      accentColor={pet.accentColor}
                      neonType={pet.neonType}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">{pet.petName}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {potionShortLabel(pet.potion, pet.neonType)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Attached Images */}
          {allImages.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Screenshots ({allImages.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {allImages.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setLightboxUrl(img.url)}
                    className="rounded-xl overflow-hidden border border-slate-200 hover:border-[#2563eb] transition-colors"
                  >
                    <img
                      src={img.url}
                      alt={img.fileName}
                      referrerPolicy="no-referrer"
                      className="w-full h-20 object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Private Internal Admin Notes */}
          {isAdminMode && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/50 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Internal Admin Notes
                </h3>
              </div>
              <p className="text-[11px] text-amber-800">
                Private to administrators. Customers never see these notes.
              </p>

              <form onSubmit={handleAddNote} className="space-y-2">
                <textarea
                  rows={2}
                  maxLength={LIMITS.ADMIN_NOTE_MAX}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add a private team note…"
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
                <button
                  type="submit"
                  disabled={savingNote || !noteText.trim()}
                  className="w-full rounded-xl bg-amber-600 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
                >
                  {savingNote ? 'Saving…' : 'Add Internal Note'}
                </button>
              </form>

              {adminNotes.length > 0 && (
                <ul className="space-y-2 max-h-48 overflow-y-auto pt-1">
                  {adminNotes.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-xl border border-amber-100 bg-white p-3 text-xs text-slate-700 space-y-1"
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">{n.content}</p>
                      <p className="text-[10px] text-slate-400">
                        {n.authorName} · {formatShortDate(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 rounded-full bg-white/90 p-2 text-slate-900 hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Screenshot preview"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
