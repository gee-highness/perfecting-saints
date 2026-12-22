import { useEffect } from 'react';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Esc-to-close, focus trap, focus restore for full-screen panels. Mark the panel root with `data-dialog`. */
export const useDialog = (isOpen: boolean, onClose: () => void) => {
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const getPanel = () => { const all = document.querySelectorAll<HTMLElement>('[data-dialog]'); return all[all.length - 1] || null; };
    const t = setTimeout(() => {
      const p = getPanel();
      (p?.querySelector<HTMLElement>('[data-autofocus]') || p?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab') return;
      const p = getPanel(); if (!p) return;
      const items = (Array.from(p.querySelectorAll(FOCUSABLE)) as HTMLElement[]).filter(el => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); previous?.focus?.(); };
  }, [isOpen, onClose]);
};
