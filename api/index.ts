// All /api routes. Runs as one Vercel serverless function, and locally inside server.ts.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { put } from '@vercel/blob';

/** Fixed-window, in-memory limiter. Per server instance only. */
function createRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (key: string): boolean => {
    const t = now();
    const h = hits.get(key);
    if (!h || t >= h.reset) {
      if (hits.size > 10000) hits.clear();
      hits.set(key, { count: 1, reset: t + windowMs });
      return true;
    }
    return ++h.count <= max;
  };
}


const ADMIN = 'mazenhaleem908@gmail.com';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
type Fields = Record<string, { stringValue?: string; booleanValue?: boolean }>;

function emailHtml(subject: string, text: string, site: string): string {
  const body = esc(text).replace(/\n/g, '<br>');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef2f9;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(text).slice(0, 140)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f9;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(10,40,99,0.12);">
<tr><td style="background:#0a2863;line-height:0;"><a href="${esc(site)}"><img src="${esc(site)}/email-header.png" width="600" alt="Bloxistar" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:36px 40px 8px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;">
<h1 style="margin:0 0 18px;font-size:22px;line-height:1.35;font-weight:800;color:#0b1736;">${esc(subject)}</h1>
<div style="background:#f6f8fd;border-left:4px solid #facc15;border-radius:10px;padding:18px 20px;font-size:15px;line-height:1.65;color:#334155;">${body}</div>
</td></tr>
<tr><td align="center" style="padding:28px 40px 36px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;">
<a href="${esc(site)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 34px;border-radius:999px;">Open Bloxistar</a>
</td></tr>
<tr><td style="border-top:1px solid #e5e9f2;padding:20px 40px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#94a3b8;text-align:center;">
Bloxistar &middot; Adopt Me pet support<br>We never ask for your Roblox password, cookies or login codes.
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

async function sendMail(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) { console.error('Set RESEND_API_KEY and RESEND_FROM_EMAIL'); return false; }
  const site = (process.env.APP_URL || 'https://www.bloxistar.com').replace(/\/+$/, '');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: `Bloxistar <${from}>`, to: [to], subject, text: `${subject}\n\n${text}\n\n${site}`,
      html: emailHtml(subject, text, site), ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!r.ok) console.error('Resend failed', r.status, await r.text());
  return r.ok;
}

function registerNotify(
  app: express.Express,
  projectId: string,
  databaseId: string,
  verify: (token: string) => Promise<string | null>,
) {
  const allowMail = createRateLimiter(30, 10 * 60 * 1000);
  const allowLookup = createRateLimiter(30, 60 * 1000);
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents`;

  app.post('/api/notify', express.json({ limit: '4kb' }), async (req, res) => {
    try {
      const token = (req.headers.authorization || '').replace(/^Bearer /, '');
      const uid = token ? await verify(token) : null;
      if (!uid) return void res.status(401).json({ ok: false });
      if (!allowMail(uid)) return void res.status(429).json({ ok: false });
      const { ticketId, event } = req.body ?? {};
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(String(ticketId)) || !['created', 'reply', 'status'].includes(event)) {
        return void res.status(400).json({ ok: false });
      }
      // Read with the caller's own token, so Firestore rules decide what they may see.
      const read = async (p: string): Promise<Fields | null> => {
        const r = await fetch(`${base}/${p}`, { headers: { authorization: `Bearer ${token}` } });
        return r.ok ? ((await r.json()) as { fields: Fields }).fields : null;
      };
      const t = await read(`support_tickets/${ticketId}`);
      if (!t) return void res.status(404).json({ ok: false });
      const owner = t.ownerId?.stringValue || '';
      const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { email?: string; email_verified?: boolean };
      const isAdmin = claims.email === ADMIN && claims.email_verified === true;
      if (!isAdmin && owner !== uid) return void res.status(403).json({ ok: false });

      const num = t.ticketNumber?.stringValue || String(ticketId);
      const status = t.status?.stringValue || '';
      const preview = t.lastMessagePreview?.stringValue || '';
      const contact = await read(`profiles/${owner}/private/contact`);
      const customer = contact?.notifyByEmail?.booleanValue ? contact.email?.stringValue : undefined;
      const jobs: Promise<boolean>[] = [];
      if (event === 'created') {
        jobs.push(sendMail(ADMIN, `New ticket ${num}`, preview));
        if (customer) jobs.push(sendMail(customer, `We received your ticket ${num}`, 'Our team will reply soon.'));
      } else if (isAdmin) {
        if (customer) jobs.push(event === 'status'
          ? sendMail(customer, `Ticket ${num} is now ${status}`, `Open the site for details.${status === 'Resolved' ? '\n\nSold to us? Share your honest review: https://www.trustpilot.com/review/bloxistar.com' : ''}`)
          : sendMail(customer, `New reply on ticket ${num}`, preview));
      } else {
        jobs.push(sendMail(ADMIN, `Customer update on ${num}`, `Status: ${status}\n${preview}`));
      }
      res.json({ ok: (await Promise.all(jobs)).every(Boolean) });
    } catch (err) {
      console.error('notify error', err);
      res.status(500).json({ ok: false });
    }
  });

  app.get('/api/roblox', async (req, res) => {
    const name = String(req.query.username || '').trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return void res.json({ found: false });
    if (!allowLookup(req.ip || 'x')) return void res.status(429).json({ error: true });
    try {
      const r = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ usernames: [name], excludeBannedUsers: true }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const u = ((await r.json()) as { data?: { id: number; name: string; displayName: string }[] }).data?.[0];
      if (!u) return void res.json({ found: false });
      const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${u.id}&size=420x420&format=Png`);
      const image = t.ok ? ((await t.json()) as { data?: { imageUrl?: string }[] }).data?.[0]?.imageUrl : '';
      res.json({ found: true, name: u.name, displayName: u.displayName, image });
    } catch {
      res.status(502).json({ error: true });
    }
  });

  const allowChat = createRateLimiter(20, 5 * 60 * 1000);
  const PROMPT = 'You are the Bloxistar support bot. Bloxistar lets users submit their Roblox Adopt Me pets to the Bloxistar team: pick pets on the Sell Your Pets page, sign in with Google, send the request, then talk to the team in a private ticket under My Requests. Never ask for Roblox passwords, cookies or codes. Never invent prices or promises; send those questions to a support ticket. Answer briefly in the language of the user.';

  app.post('/api/chat', express.json({ limit: '16kb' }), async (req, res) => {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY') return void res.status(503).json({ reply: '' });
    if (!allowChat(req.ip || 'x')) return void res.status(429).json({ reply: '' });
    const list: { from?: string; text?: string }[] = Array.isArray(req.body?.messages) ? req.body.messages.slice(-8) : [];
    const contents = list.map((m) => ({ role: m.from === 'me' ? 'user' : 'model', parts: [{ text: String(m.text || '').slice(0, 500) }] }));
    while (contents[0]?.role === 'model') contents.shift();
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: PROMPT }] }, contents }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      res.json({ reply: data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '' });
    } catch (err) {
      console.error('chat error', err);
      res.status(502).json({ reply: '' });
    }
  });

  // General support message from the Support page (no pet submission needed).
  const allowContact = createRateLimiter(5, 60 * 60 * 1000);
  const TOPICS = ['Pet submission', 'Payment', 'Account', 'Bug or problem', 'Other'];
  app.post('/api/contact', express.json({ limit: '8kb' }), async (req, res) => {
    try {
      const token = (req.headers.authorization || '').replace(/^Bearer /, '');
      const uid = token ? await verify(token) : null;
      if (!uid) return void res.status(401).json({ ok: false, error: 'Please sign in first.' });
      if (!allowContact(uid)) return void res.status(429).json({ ok: false, error: 'Too many messages. Please try again later.' });
      const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { email?: string; email_verified?: boolean; name?: string };
      if (!claims.email || claims.email_verified !== true) return void res.status(403).json({ ok: false, error: 'Please verify your email first.' });
      const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, max);
      const topic = TOPICS.includes(String(req.body?.topic)) ? String(req.body.topic) : 'Other';
      const subject = clean(req.body?.subject, 120);
      const message = clean(req.body?.message, 2000);
      const roblox = clean(req.body?.robloxUsername, 40);
      if (subject.length < 3 || message.length < 10) {
        return void res.status(400).json({ ok: false, error: 'Please add a subject and a message of at least 10 characters.' });
      }
      const name = clean(claims.name, 80) || 'Player';
      const ok = await sendMail(ADMIN, `Support: ${subject}`,
        `From: ${name} <${claims.email}>\nTopic: ${topic}${roblox ? `\nRoblox: ${roblox}` : ''}\n\n${message}\n\nReply to this email to answer the customer.`,
        claims.email);
      if (!ok) return void res.status(502).json({ ok: false, error: 'We could not send your message. Please try again.' });
      void sendMail(claims.email, 'We received your message', `Thanks ${name}! Our team got your message about "${subject}" and will reply to this email soon.`);
      res.json({ ok: true });
    } catch (err) {
      console.error('contact error', err);
      res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
    }
  });

}

// Public Firebase identifiers (same values as firebase-applet-config.json).
const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'tera-framework-54flp',
  firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || 'ai-studio-1040b41d-c39b-44fe-b318-31659d882320',
};
const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

const app = express();
app.set('trust proxy', 1); // behind a host's proxy, rate limits must use the visitor's IP

// On Vercel, screenshots go to Vercel Blob (BLOB_READ_WRITE_TOKEN).
// Locally, without that token, they are saved to ./uploads.
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const UPLOADS_DIR = path.resolve(process.env.VERCEL ? '/tmp' : process.cwd(), 'uploads');
if (!useBlob) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIMES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3 MB (Vercel caps request bodies at 4.5 MB)

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch token signing certificates');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const match = cc.match(/max-age=(\d+)/);
  const maxAgeMs = match ? Math.min(Number(match[1]) * 1000, 6 * 3600 * 1000) : 3600 * 1000;
  cachedCerts = { certs, expiresAt: Date.now() + maxAgeMs };
  return certs;
}

function base64UrlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<string | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      exp?: number;
      iat?: number;
      sub?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300 ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      payload.sub.length > 128
    ) {
      return null;
    }

    const certs = await getGoogleCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const valid = verifier.verify(cert, base64UrlDecode(parts[2]));
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
}

function verifyMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

registerNotify(app, FIREBASE_PROJECT_ID, firebaseConfig.firestoreDatabaseId || '(default)', verifyFirebaseIdToken);

// Health check
app.get('/api/health', (_req, res) => {
  // Reports only whether settings exist, never their values.
  res.json({
    ok: true,
    email: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL),
    uploads: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    chat: Boolean(process.env.GEMINI_API_KEY),
  });
});

const allowUpload = createRateLimiter(20, 10 * 60 * 1000);

// Authenticate and rate limit before reading the request body
const requireUploader: express.RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization;
  const uid = header?.startsWith('Bearer ') ? await verifyFirebaseIdToken(header.slice(7).trim()) : null;
  if (!uid) {
    res.status(401).json({ error: 'Please sign in again to upload screenshots.' });
    return;
  }
  if (!allowUpload(uid)) {
    res.status(429).json({ error: 'Too many uploads. Please wait a few minutes.' });
    return;
  }
  next();
};

// Safe image upload endpoint (cryptographically verified Firebase ID token)
app.post('/api/uploads', requireUploader, express.json({ limit: '4.4mb' }), async (req, res) => {
  try {
    const { fileName, mimeType, dataBase64 } = req.body ?? {};
    if (
      typeof fileName !== 'string' ||
      typeof mimeType !== 'string' ||
      typeof dataBase64 !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }

    const ext = ALLOWED_MIMES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
      return;
    }

    const cleanedBase64 = dataBase64.replace(/^data:image\/(png|jpeg|webp);base64,/, '');
    const buffer = Buffer.from(cleanedBase64, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      res.status(413).json({ error: 'Image must be smaller than 3 MB.' });
      return;
    }

    if (!verifyMagicBytes(buffer, mimeType)) {
      res.status(400).json({ error: 'File contents do not match the declared image format.' });
      return;
    }

    const safeId = crypto.randomUUID().replace(/-/g, '');
    const diskName = `${safeId}.${ext}`;
    let url = `/api/uploads/${diskName}`;

    if (useBlob) {
      const blob = await put(`screenshots/${diskName}`, buffer, {
        access: 'public',
        contentType: mimeType,
        addRandomSuffix: true,
      });
      url = blob.url;
    } else {
      const targetPath = path.resolve(UPLOADS_DIR, diskName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid destination path.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
    }

    const sanitizedOriginal =
      fileName
        .replace(/[^a-zA-Z0-9._\-\s]/g, '')
        .trim()
        .slice(0, 100) || `screenshot.${ext}`;

    res.status(201).json({
      url,
      fileName: sanitizedOriginal,
      mimeType,
      sizeBytes: buffer.length,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Unable to save screenshot right now.' });
  }
});

// Serve uploaded images safely with nosniff and path confinement
app.get('/api/uploads/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }

  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }

  if (!fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(targetPath);
});

export default app;
