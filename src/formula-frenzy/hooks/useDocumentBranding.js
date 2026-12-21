import { useEffect } from 'react';

function getFFFaviconDataUrl() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0B0D11"/><path d="M12 12H30L28.5 19H18L16.5 26H26L24.5 33H15L11.5 50H4.5L12 12Z" fill="#F1F5F9"/><path d="M31 12H38.5L31 50H23.5L31 12Z" fill="#F43F5E"/><path d="M31 12H60L57.5 15.5H30.3Z" fill="#F43F5E"/><path d="M30 17H55L52.5 20H29.4Z" fill="#FB7185" opacity="0.85"/><path d="M28 27H57L54.5 30.2H27.4Z" fill="#5EEAD4"/><path d="M27.2 31.8H51L48.5 34.8H26.6Z" fill="#2DD4BF" opacity="0.85"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function useDocumentBranding(title = 'Formula Frenzy · joelsanto.ch') {
  useEffect(() => {
    const prevTitle = document.title;
    const link = document.querySelector("link[rel~='icon']");
    const prevHref = link?.getAttribute('href') || null;

    document.title = title;
    if (link) {
      link.setAttribute('href', getFFFaviconDataUrl());
    }

    return () => {
      document.title = prevTitle;
      if (link && prevHref) {
        link.setAttribute('href', prevHref);
      }
    };
  }, [title]);
}
