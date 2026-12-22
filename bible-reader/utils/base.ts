// The reader is served under /bible/ inside the church app (same origin as the Angular site + API).
// Vite rewrites the leading base for imports/assets; these runtime fetch paths need it explicitly.
export const BASE = import.meta.env.BASE_URL || '/bible/';
/** Prefix an app-absolute path ('/bibles/kjv.json') with the deployed base. */
export const asset = (p: string) => BASE + p.replace(/^\//, '');
