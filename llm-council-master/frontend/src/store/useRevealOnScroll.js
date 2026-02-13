import { useEffect } from 'react';

export function useRevealOnScroll(rootSelector = '.store') {
  useEffect(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return;

    const els = Array.from(root.querySelectorAll('[data-reveal]'));
    if (els.length === 0) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      for (const el of els) el.classList.add('is-in');
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '40px 0px -10% 0px' },
    );

    for (const el of els) io.observe(el);
    return () => io.disconnect();
  }, [rootSelector]);
}

