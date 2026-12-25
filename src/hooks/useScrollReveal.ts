import { useEffect } from 'react';

// Gently fades + lifts page content into view as the user scrolls down.
const SELECTOR = 'main section, main section > div > *, main .grid > *, main ul > li, footer > div > *';

export function useScrollReveal(dep: unknown) {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('blx-sr-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (seen.has(el) || el.closest('header, [role="dialog"], .blx-no-sr')) return;
        seen.add(el);
        // Already on screen when the page opens: leave it alone (the page already fades in)
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) return;
        const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
        const idx = Math.max(0, siblings.indexOf(el)) % 6;
        el.style.setProperty('--blx-sr-delay', `${idx * 70}ms`);
        el.classList.add('blx-sr');
        io.observe(el);
      });
    };

    scan();
    const mo = new MutationObserver(() => scan());
    const root = document.querySelector('main')?.parentElement || document.body;
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [dep]);
}
