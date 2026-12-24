/* ============================================================================
   MOUNTAIN MADNESS — PWA INSTALL & METADATA HOOK
   - Dynamically activates the Mountain Madness manifest, Apple touch icon &
     theme color ONLY while `#mountain-madness` is mounted (keeps joelsanto.ch
     untouched for recruiters on the main portfolio!)
   - Registers `/sw.js` and exposes native Android/Chrome `install()` prompt +
     iOS Safari "Add to Home Screen" detection.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true
  );
}

function detectIosSafari() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIosDevice;
}

export function useMountainPwa() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(detectStandalone);
  const [isIos] = useState(detectIosSafari);

  // Swap head manifest/icon/theme tags while Mountain Madness is active
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const createdNodes = [];
    const restoreTasks = [];

    const ensureLink = (rel, href) => {
      let el = document.querySelector(`link[rel="${rel}"]`);
      if (el) {
        const prevHref = el.getAttribute('href');
        el.setAttribute('href', href);
        restoreTasks.push(() => {
          if (prevHref === null) el.removeAttribute('href');
          else el.setAttribute('href', prevHref);
        });
      } else {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        el.setAttribute('href', href);
        document.head.appendChild(el);
        createdNodes.push(el);
      }
    };

    const ensureMeta = (name, content) => {
      let el = document.querySelector(`meta[name="${name}"]`);
      if (el) {
        const prev = el.getAttribute('content');
        el.setAttribute('content', content);
        restoreTasks.push(() => {
          if (prev === null) el.removeAttribute('content');
          else el.setAttribute('content', prev);
        });
      } else {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        el.setAttribute('content', content);
        document.head.appendChild(el);
        createdNodes.push(el);
      }
    };

    ensureLink('manifest', '/manifest-mountain-madness.webmanifest');
    ensureLink('apple-touch-icon', '/icons/mountain-madness-180.png');
    ensureMeta('apple-mobile-web-app-title', 'Mountain Madness');
    ensureMeta('theme-color', '#0d1321');

    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    return () => {
      restoreTasks.forEach((fn) => fn());
      createdNodes.forEach((node) => node.remove());
    };
  }, []);

  // Capture Android / Chrome / Edge native install prompt
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
    setDeferredPrompt(null);
    return choice?.outcome === 'accepted';
  }, [deferredPrompt]);

  return {
    canNativeInstall: Boolean(deferredPrompt) && !isStandalone,
    isIos,
    isStandalone,
    promptInstall,
  };
}
