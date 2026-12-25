// Sends one real email through Resend: npm run test:email -- you@example.com
import 'dotenv/config';

const to = process.argv[2];
const { RESEND_API_KEY: key, RESEND_FROM_EMAIL: from } = process.env;
if (!to || !key || !from) {
  console.error('Usage: npm run test:email -- you@example.com (needs RESEND_API_KEY and RESEND_FROM_EMAIL in .env)');
  process.exit(1);
}
const r = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
  body: JSON.stringify({ from: `Bloxistar <${from}>`, to: [to], subject: 'Bloxistar test email', text: 'Resend works.' }),
});
console.log(r.status, await r.text());
process.exit(r.ok ? 0 : 1);
