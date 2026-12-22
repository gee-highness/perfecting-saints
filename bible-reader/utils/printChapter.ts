import { Verse } from '../types';

/** Prints a clean, ink-friendly copy of the chapter (works as "Save as PDF" on every platform). */
export const printChapter = (book: string, chapter: number, versionName: string, verses: Verse[]) => {
  const root = document.createElement('div');
  root.id = 'print-root';
  const h = document.createElement('h1'); h.textContent = `${book} ${chapter}`;
  const sub = document.createElement('p'); sub.className = 'print-sub'; sub.textContent = versionName;
  root.append(h, sub);
  verses.forEach(v => {
    const p = document.createElement('p');
    const n = document.createElement('sup'); n.textContent = String(v.verse);
    p.append(n, ' ', v.text);
    root.appendChild(p);
  });
  document.body.appendChild(root);
  document.body.classList.add('printing-chapter');
  const cleanup = () => { root.remove(); document.body.classList.remove('printing-chapter'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  setTimeout(() => window.print(), 50);
};
