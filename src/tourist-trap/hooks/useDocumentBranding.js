/* ============================================================================
   TOURIST TRAP — DOCUMENT BRANDING
   While the game is open the browser tab carries the game's own name and
   TT monogram favicon, and phone browsers tint their toolbar to the table's
   dark slate. Everything is put back as it was on the way out, so the rest
   of joelsanto.ch keeps its JS favicon and title.
   ============================================================================ */

import { useEffect } from 'react';
import { ttFaviconHref } from '../ui/brand/monograms.js';

export const GAME_TITLE = 'Tourist Trap · Joel Santo';
const THEME_COLOR = '#0B0D11';

export function useDocumentBranding() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = GAME_TITLE;

    const icons = [...document.querySelectorAll('link[rel~="icon"]')];
    const previousIcons = icons.map((link) => ({ link, href: link.getAttribute('href'), type: link.getAttribute('type') }));
    let added = null;
    const href = ttFaviconHref();
    if (icons.length) {
      icons.forEach((link) => {
        link.setAttribute('type', 'image/svg+xml');
        link.setAttribute('href', href);
      });
    } else {
      added = document.createElement('link');
      added.rel = 'icon';
      added.type = 'image/svg+xml';
      added.href = href;
      document.head.appendChild(added);
    }

    let theme = document.querySelector('meta[name="theme-color"]');
    const previousTheme = theme ? theme.getAttribute('content') : null;
    const addedTheme = !theme;
    if (!theme) {
      theme = document.createElement('meta');
      theme.name = 'theme-color';
      document.head.appendChild(theme);
    }
    theme.setAttribute('content', THEME_COLOR);

    return () => {
      document.title = previousTitle;
      previousIcons.forEach(({ link, href: old, type }) => {
        if (old === null) link.removeAttribute('href');
        else link.setAttribute('href', old);
        if (type === null) link.removeAttribute('type');
        else link.setAttribute('type', type);
      });
      added?.remove();
      if (addedTheme) theme.remove();
      else theme.setAttribute('content', previousTheme);
    };
  }, []);
}
