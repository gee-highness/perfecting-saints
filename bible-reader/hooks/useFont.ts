import { useState, useEffect, useCallback, useRef } from 'react';
import { Font } from '../types';
import { fontCategories } from '../fonts';
import { loadFont } from '../utils/fontLoader';

const defaultFont = fontCategories.serif[0]; // Cardo
const defaultFontSize = 18;

export const useFont = (): [Font, (font: Font) => void, number, (size: number) => void] => {
  const [font, setFontState] = useState<Font>(defaultFont);
  const [fontSize, setFontSizeState] = useState<number>(defaultFontSize);
  const initialLogSent = useRef(false);
  
  // Load saved font from localStorage on initial render
  useEffect(() => {
    const savedFontName = localStorage.getItem('font_name');
    const savedFontSize = localStorage.getItem('font_size');
    
    if (savedFontName) {
      const allFonts = Object.values(fontCategories).flat();
      const foundFont = allFonts.find(f => f.name === savedFontName);
      if (foundFont) {
        console.log(`[Font] Found saved font: ${foundFont.name}`);
        setFontState(foundFont);
      }
    }
    
    if (savedFontSize) {
      const size = parseInt(savedFontSize, 10);
      if (!isNaN(size)) {
        console.log(`[Font] Found saved font size: ${size}px`);
        setFontSizeState(size);
      }
    }
  }, []);

  const applyFont = useCallback((selectedFont: Font, size: number) => {
    console.log(`[Font] Applying font: ${selectedFont.name} at ${size}px`);
    
    // 1. Load the font from Google Fonts dynamically
    loadFont(selectedFont.googleFont);

    // 2. Apply the font family via CSS variable so Tailwind picks it up
    document.documentElement.style.setProperty('--reader-font', selectedFont.family);
    document.body.style.fontFamily = selectedFont.family; // Fallback for non-tailwind elements
    
    // 3. Apply font size variable
    document.body.style.setProperty('--reader-font-size', `${size}px`); 
    
    // 4. Force update headers directly just in case they have overrides
    const headerFont = selectedFont.family.includes('serif') ? selectedFont.family : "'Cardo', serif";
    document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(el => {
        (el as HTMLElement).style.fontFamily = headerFont;
    });

  }, []);
  
  // Effect to apply font when state changes
  useEffect(() => {
    applyFont(font, fontSize);
    if (!initialLogSent.current && (window as any).logToInitialLoader) {
        (window as any).logToInitialLoader(`Applying font: ${font.name} (${fontSize}px)`);
        initialLogSent.current = true;
    }
  }, [font, fontSize, applyFont]);

  const setFont = (newFont: Font) => {
    console.log(`[Font] Setting font to ${newFont.name}`);
    localStorage.setItem('font_name', newFont.name);
    setFontState(newFont);
  };

  const setFontSize = (newSize: number) => {
    console.log(`[Font] Setting font size to ${newSize}px`);
    localStorage.setItem('font_size', String(newSize));
    setFontSizeState(newSize);
  };

  return [font, setFont, fontSize, setFontSize];
};