import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { AppPage } from '../types';

type Msg = { from: 'bot' | 'me'; text: string };

// Offline answers, used when the AI service is not configured or unreachable.
const RULES: [RegExp, string, string][] = [
  [/sell|بيع|ابيع|أبيع/i, 'Open "Sell Your Pets", press +, choose your pets, then send the request.', 'افتح "Sell Your Pets" ودوس + واختار البتات وابعت الطلب.'],
  [/ticket|support|تذكرة|تزكرة|دعم/i, 'Every request opens a private ticket. You can find it under "My Requests".', 'كل طلب بيفتح تذكرة خاصة، هتلاقيها في "My Requests".'],
  [/safe|password|cookie|امان|أمان|باسورد/i, 'We never ask for your Roblox password, cookies or login codes.', 'عمرنا ما بنطلب باسورد روبلوكس أو الكوكيز أو أكواد الدخول.'],
  [/page|more|صفح|كتير/i, 'Use "Add another page" under the grid to add more pets.', 'دوس "Add another page" تحت الشبكة عشان تضيف بتات أكتر.'],
  [/price|how much|سعر|بكام/i, 'Prices are not quoted here. Send your list and the team will reply in your ticket.', 'الأسعار مش بتتحدد هنا. ابعت القائمة والفريق هيرد عليك في التذكرة.'],
  [/hi\b|hello|hey|سلام|اهلا|أهلا|ازيك/i, 'Hi! How can I help you?', 'أهلاً! أقدر أساعدك في إيه؟'],
];

function localAnswer(q: string): string {
  const ar = /[\u0600-\u06FF]/.test(q);
  const hit = RULES.find(([re]) => re.test(q));
  if (hit) return ar ? hit[2] : hit[1];
  return ar ? 'مش متأكد من الإجابة. افتح صفحة Support والفريق هيساعدك.' : 'I am not sure. Open the Support page and our team will help.';
}

export const ChatBot: React.FC<{ onNavigate: (page: AppPage) => void }> = ({ onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: 'Hi! 👋 How can I help?' }]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('blx:open-chat', openChat);
    return () => window.removeEventListener('blx:open-chat', openChat);
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs, busy, open]);

  const ask = async (raw: string) => {
    const q = raw.trim().slice(0, 500);
    if (!q || busy) return;
    const history = [...msgs, { from: 'me' as const, text: q }];
    setMsgs(history);
    setText('');
    setBusy(true);
    let answer = '';
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-8) }),
      });
      if (res.ok) answer = (await res.json()).reply || '';
    } catch { /* fall back to local answers */ }
    setMsgs((m) => [...m, { from: 'bot', text: answer || localAnswer(q) }]);
    setBusy(false);
  };

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div role="dialog" aria-label="Chat assistant" className="blx-chat w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div className="bg-[#2563eb] px-4 py-3 font-bold text-white">Bloxistar Bot</div>
          <div className="h-72 overflow-y-auto p-3 space-y-2 text-sm" aria-live="polite">
            {msgs.map((m, i) => (
              <p key={i} dir="auto" className={`blx-msg w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${m.from === 'me' ? 'ms-auto bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-800'}`}>{m.text}</p>
            ))}
            {busy && <p className="blx-typing w-fit rounded-2xl bg-slate-100 px-3 py-2"><i /><i /><i /></p>}
            <div ref={end} />
          </div>
          <div className="flex gap-2 px-3 pb-2 text-xs">
            {['How do I sell?', 'Is it safe?'].map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="rounded-full border border-blue-200 px-3 py-1 text-blue-700">{s}</button>
            ))}
            <button type="button" onClick={() => { setOpen(false); onNavigate('support'); }} className="rounded-full border border-blue-200 px-3 py-1 text-blue-700">Support</button>
          </div>
          <div className="flex gap-2 border-t border-slate-100 p-3">
            <input value={text} dir="auto" maxLength={500} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ask(text)} placeholder="Type your message" aria-label="Message"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900" />
            <button type="button" onClick={() => ask(text)} aria-label="Send" className="rounded-xl bg-[#2563eb] px-3 text-white"><Send className="w-4 h-4" /></button>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close chat' : 'Open chat'}
        className={`blx-fab relative w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-xl flex items-center justify-center ${open ? '' : 'blx-wiggle'}`}>
        {open ? <X className="w-7 h-7" /> : <MessageCircle className="w-7 h-7" />}
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-400 border-2 border-white animate-pulse" />
      </button>
    </div>
  );
};
