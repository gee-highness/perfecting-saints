// Fonts are bundled locally via @fontsource so every typeface works offline.
const files = import.meta.glob('/node_modules/@fontsource/*/{latin-400,latin-700}.css');
const idMap: Record<string, string> = { 'Source Sans Pro': 'source-sans-3', 'Fredoka One': 'fredoka' };
const loaded = new Set<string>();

export const loadFont = async (googleFontName: string) => {
  const id = idMap[googleFontName] || googleFontName.toLowerCase().replace(/ /g, '-');
  if (loaded.has(id)) return;
  loaded.add(id);
  await Promise.all(
    ['latin-400', 'latin-700'].map(w => files[`/node_modules/@fontsource/${id}/${w}.css`]?.()).filter(Boolean)
  ).catch(() => loaded.delete(id));
};
