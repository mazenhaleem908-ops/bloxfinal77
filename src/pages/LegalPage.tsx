import React from 'react';

const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    sections: [
      ['What we collect', 'Your Google name, email and profile photo when you sign in; your Roblox username; the pets, payment method and notes you submit; screenshots you upload; and your ticket messages.'],
      ['Why we use it', 'To review your request, talk to you in your ticket and send the email notifications you choose.'],
      ['Services we use', 'Google Firebase (sign-in and database), Resend (email) and Roblox (username lookup). Chat bot messages may be processed by Google Gemini. Your browser also stores small preferences, such as recently viewed pets.'],
      ['Children', 'If you are under 18, you need a parent or guardian’s permission before sending a request.'],
      ['Your choices', 'Open a support ticket to ask for a copy of your data, a correction or deletion. Never send passwords, cookies or login codes.'],
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      ['Who can use Bloxistar', 'You must be 18 or older, or have your parent or guardian’s permission. You may only offer pets that belong to you.'],
      ['Requests', 'Sending a request is not a sale. Nothing is agreed until you and our team confirm it in your ticket.'],
      ['Payment', 'Before you hand over any pet, your ticket must state the price, the payment method and when you will be paid. Do not send pets until you have read and accepted all three.'],
      ['If a payment does not arrive', 'Reply in the same ticket with a screenshot of the trade. Keep your screenshots until you are paid.'],
      ['Roblox rules', 'Bloxistar is not affiliated with Roblox or Uplift Games. Trading items for real money is against Roblox’s Terms of Use and can get accounts suspended or banned. You take part at your own risk.'],
    ],
  },
} as const;

export const LegalPage: React.FC<{ page: keyof typeof PAGES }> = ({ page }) => (
  <article className="max-w-3xl mx-auto px-4 py-12">
    <h1 className="font-display text-3xl font-bold text-slate-900">{PAGES[page].title}</h1>
    {PAGES[page].sections.map(([heading, body]) => (
      <section key={heading} className="mt-8">
        <h2 className="font-bold text-slate-900">{heading}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
      </section>
    ))}
  </article>
);
