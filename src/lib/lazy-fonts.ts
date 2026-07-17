/**
 * Lazy-loads the Google Fonts stylesheet for the Customize QR "Text Logo" feature.
 * Called on-demand when the Customize tool is activated, instead of loading
 * all 35 fonts on every page load. This saves ~50 HTTP requests on initial load.
 */

let fontsLoaded = false;
let fontsLoading = false;

import { logger } from '@/lib/logger';

export function loadCustomizeFonts(): void {
  if (fontsLoaded || fontsLoading) return;
  fontsLoading = true;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&family=Montserrat:wght@400;700&family=Inter:wght@400;700&family=Roboto:wght@400;700&family=Open+Sans:wght@400;700&family=Lato:wght@400;700&family=Raleway:wght@400;700&family=Nunito:wght@400;700&family=Work+Sans:wght@400;700&family=Playfair+Display:wght@400;700&family=Merriweather:wght@400;700&family=Lora:wght@400;700&family=Cormorant+Garamond:wght@400;700&family=PT+Serif:wght@400;700&family=Bebas+Neue&family=Anton&family=Archivo+Black&family=Righteous&family=Audiowide&family=Bungee&family=Russo+One&family=Permanent+Marker&family=Pacifico&family=Lobster&family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Sacramento&family=JetBrains+Mono:wght@400;700&family=Fira+Code:wght@400;700&family=Source+Code+Pro:wght@400;700&family=Rubik:wght@400;700&family=Jost:wght@400;700&family=Questrial&family=Oswald:wght@400;700&family=Quicksand:wght@400;700&display=swap';
  link.onload = () => {
    fontsLoaded = true;
    fontsLoading = false;
  };
  link.onerror = () => {
    fontsLoading = false;
    logger.warn('[lazy-fonts] Failed to load Google Fonts');
  };
  document.head.appendChild(link);
}

/** Check if fonts have been loaded */
export function areFontsLoaded(): boolean {
  return fontsLoaded;
}
