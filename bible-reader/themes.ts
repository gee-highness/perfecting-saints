
import { Theme } from './types';

// Common textures
const paperTexture = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E")`;
const darkTexture = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.08'/%3E%3C/svg%3E")`;

export const availableThemes: Theme[] = [
  { 
    id: 'light-paper', 
    name: 'Classic Paper', 
    base: 'light',
    colors: {
      '--bg-color': '#fdf6e3',
      '--bg-gradient': 'none',
      '--bg-texture': paperTexture,
      '--surface-color': 'rgba(253, 246, 227, 0.9)',
      '--text-color': '#5d4037',
      '--text-color-muted': '#6f5d57',
      '--accent-color': '#8b4513',
      '--accent-color-rgb': '139, 69, 19',
      '--border-color': 'rgba(139, 69, 19, 0.15)',
      '--accent-text-color': '#ffffff'
    }
  },
  { 
    id: 'dark-paper', 
    name: 'Midnight', 
    base: 'dark',
    colors: {
      '--bg-color': '#1a1614',
      '--bg-gradient': 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.05) 0%, transparent 60%)',
      '--bg-texture': darkTexture,
      '--surface-color': 'rgba(30, 26, 24, 0.85)',
      '--text-color': '#e6e0d4',
      '--text-color-muted': '#a89f91',
      '--accent-color': '#cfa176',
      '--accent-color-rgb': '207, 161, 118',
      '--border-color': 'rgba(207, 161, 118, 0.25)',
      '--accent-text-color': '#1a1614'
    }
  },
  { 
    id: 'light-sunrise', 
    name: 'Sunrise', 
    base: 'light',
    colors: {
      '--bg-color': '#fff7ed',
      '--bg-gradient': 'linear-gradient(180deg, #ffedd5 0%, #fff7ed 100%)',
      '--surface-color': 'rgba(255, 247, 237, 0.85)',
      '--text-color': '#7c2d12',
      '--text-color-muted': '#9a3412',
      '--accent-color': '#c2410c',
      '--accent-color-rgb': '194, 65, 12',
      '--border-color': 'rgba(194, 65, 12, 0.2)',
      '--accent-text-color': '#ffffff'
    }
  },
  { 
    id: 'light-meadow', 
    name: 'Meadow', 
    base: 'light',
    colors: {
      '--bg-color': '#f0fdf4',
      '--bg-gradient': 'radial-gradient(circle at top left, #dcfce7, transparent 50%)',
      '--surface-color': 'rgba(240, 253, 244, 0.9)',
      '--text-color': '#14532d',
      '--text-color-muted': '#166534',
      '--accent-color': '#15803d',
      '--accent-color-rgb': '21, 128, 61',
      '--border-color': 'rgba(21, 128, 61, 0.2)',
      '--accent-text-color': '#ffffff'
    }
  },
  { 
    id: 'light-sky', 
    name: 'Sky', 
    base: 'light',
    colors: {
      '--bg-color': '#f0f9ff',
      '--bg-gradient': 'linear-gradient(to right, #e0f2fe, #f0f9ff)',
      '--surface-color': 'rgba(240, 249, 255, 0.9)',
      '--text-color': '#0c4a6e',
      '--text-color-muted': '#0369a1',
      '--accent-color': '#0369a1',
      '--accent-color-rgb': '2, 132, 199',
      '--border-color': 'rgba(2, 132, 199, 0.2)',
      '--accent-text-color': '#ffffff'
    }
  },
  { 
    id: 'light-rose', 
    name: 'Rose', 
    base: 'light',
    colors: {
      '--bg-color': '#fff1f2',
      '--bg-gradient': 'linear-gradient(-45deg, #ffe4e6, #fff1f2)',
      '--surface-color': 'rgba(255, 241, 242, 0.9)',
      '--text-color': '#881337',
      '--text-color-muted': '#be123c',
      '--accent-color': '#be123c',
      '--accent-color-rgb': '190, 18, 60',
      '--border-color': 'rgba(190, 18, 60, 0.2)',
      '--accent-text-color': '#ffffff'
    }
  },
  { 
    id: 'dark-celestial', 
    name: 'Celestial', 
    base: 'dark',
    colors: {
      '--bg-color': '#0f172a',
      '--bg-gradient': 'radial-gradient(circle at 50% 100%, #1e293b 0%, #0f172a 80%)',
      '--surface-color': 'rgba(15, 23, 42, 0.85)',
      '--text-color': '#f1f5f9',
      '--text-color-muted': '#94a3b8',
      '--accent-color': '#38bdf8',
      '--accent-color-rgb': '56, 189, 248',
      '--border-color': 'rgba(56, 189, 248, 0.25)',
      '--accent-text-color': '#0f172a'
    }
  },
  { 
    id: 'dark-ocean', 
    name: 'Ocean', 
    base: 'dark',
    colors: {
      '--bg-color': '#000428',
      '--bg-gradient': 'linear-gradient(120deg, #000428, #004e92)',
      '--surface-color': 'rgba(0, 4, 40, 0.8)',
      '--text-color': '#e0f7fa',
      '--text-color-muted': '#81d4fa',
      '--accent-color': '#4fc3f7',
      '--accent-color-rgb': '79, 195, 247',
      '--border-color': 'rgba(79, 195, 247, 0.3)',
      '--accent-text-color': '#000428'
    }
  },
  { 
    id: 'dark-vineyard', 
    name: 'Vineyard', 
    base: 'dark',
    colors: {
      '--bg-color': '#2e1065',
      '--bg-gradient': 'radial-gradient(circle at top right, #581c87, #2e1065)',
      '--surface-color': 'rgba(46, 16, 101, 0.85)',
      '--text-color': '#f3e8ff',
      '--text-color-muted': '#d8b4fe',
      '--accent-color': '#d8b4fe',
      '--accent-color-rgb': '216, 180, 254',
      '--border-color': 'rgba(216, 180, 254, 0.25)',
      '--accent-text-color': '#2e1065'
    }
  },
  { 
    id: 'dark-ember', 
    name: 'Ember', 
    base: 'dark',
    colors: {
      '--bg-color': '#1c1917',
      '--bg-gradient': 'radial-gradient(circle at bottom left, #451a03, #1c1917)',
      '--surface-color': 'rgba(28, 25, 23, 0.9)',
      '--text-color': '#fed7aa',
      '--text-color-muted': '#fdba74',
      '--accent-color': '#fb923c',
      '--accent-color-rgb': '251, 146, 60',
      '--border-color': 'rgba(251, 146, 60, 0.25)',
      '--accent-text-color': '#2e1065'
    }
  },
  {
    id: 'dark-oled',
    name: 'OLED Black',
    base: 'dark',
    colors: {
      '--bg-color': '#000000',
      '--bg-gradient': 'none',
      '--surface-color': 'rgba(10, 10, 10, 0.92)',
      '--text-color': '#e8e8e8',
      '--text-color-muted': '#a0a0a0',
      '--accent-color': '#e0b070',
      '--accent-color-rgb': '224, 176, 112',
      '--border-color': 'rgba(224, 176, 112, 0.28)',
      '--accent-text-color': '#000000'
    }
  },
  {
    id: 'light-contrast',
    name: 'High Contrast',
    base: 'light',
    colors: {
      '--bg-color': '#ffffff',
      '--bg-gradient': 'none',
      '--surface-color': 'rgba(255, 255, 255, 0.97)',
      '--text-color': '#000000',
      '--text-color-muted': '#3d3d3d',
      '--accent-color': '#0b3d91',
      '--accent-color-rgb': '11, 61, 145',
      '--border-color': 'rgba(0, 0, 0, 0.45)',
      '--accent-text-color': '#ffffff'
    }
  },
  {
    id: 'dark-contrast',
    name: 'High Contrast Dark',
    base: 'dark',
    colors: {
      '--bg-color': '#000000',
      '--bg-gradient': 'none',
      '--surface-color': 'rgba(0, 0, 0, 0.97)',
      '--text-color': '#ffffff',
      '--text-color-muted': '#d0d0d0',
      '--accent-color': '#ffd23f',
      '--accent-color-rgb': '255, 210, 63',
      '--border-color': 'rgba(255, 255, 255, 0.5)',
      '--accent-text-color': '#000000'
    }
  },
  {
    id: 'light-sepia',
    name: 'Sepia',
    base: 'light',
    colors: {
      '--bg-color': '#f4ecd8',
      '--bg-gradient': 'none',
      '--surface-color': 'rgba(244, 236, 216, 0.92)',
      '--text-color': '#3b2f20',
      '--text-color-muted': '#65543f',
      '--accent-color': '#8a4b14',
      '--accent-color-rgb': '138, 75, 20',
      '--border-color': 'rgba(138, 75, 20, 0.22)',
      '--accent-text-color': '#ffffff'
    }
  },
];
