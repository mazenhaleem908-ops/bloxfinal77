import { getAuth } from 'firebase/auth';

/** Ask the server to email the people on a ticket. Never blocks the UI. */
export async function notifyEmail(ticketId: string, event: 'created' | 'reply' | 'status'): Promise<void> {
  try {
    const token = await getAuth().currentUser?.getIdToken();
    if (!token) return;
    const res = await fetch('/api/notify', {
      method: 'POST',
      keepalive: true, // still sent if the page is closed right after submitting
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ ticketId, event }),
    });
    if (!res.ok) console.warn('Email notification failed', res.status);
  } catch (err) {
    console.warn('Email notification failed', err);
  }
}
