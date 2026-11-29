// Web / home-screen app: keep the screen on for as long as the app is open.
//
// Browsers drop a screen wake lock whenever the page is hidden (app switch,
// screen lock, notification shade) and never restore it, so we re-request it
// when the page becomes visible again and on every tap. iPhones that don't honor
// the wake lock (Safari < 16.4, and home-screen apps before iOS 18.4) get the
// standard fallback: a tiny silent looping video, which keeps iOS from dimming.

import { useEffect } from 'react';

type Sentinel = { released: boolean; release: () => Promise<void>; addEventListener: (t: 'release', fn: () => void) => void };

// 2-second, 16×16 black H.264 clip, no audio track (~1.5 KB).
const BLANK_MP4 = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMxbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAlt0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHTbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAAgABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABfm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAT5zdGJsAAAAtnN0c2QAAAAAAAAAAQAAAKZhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALGF2Y0MBQsAe/+EAFWdCwB7aewEQAAADABAAAAMAQPFi6gEABGjOPIAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAKrAAACqwAAAAYc3R0cwAAAAAAAAABAAAABAAAIAAAAAAUc3RzcwAAAAAAAAABAAAAAQAAABxzdHNjAAAAAAAAAAEAAAABAAAABAAAAAEAAAAkc3RzegAAAAAAAAAAAAAABAAAApAAAAAJAAAACQAAAAkAAAAUc3RjbwAAAAAAAAABAAADYQAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjAuMTYuMTAwAAAACGZyZWUAAAKzbWRhdAAAAnoGBf//dtxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0xIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDE6MHgxIG1lPWhleCBzdWJtZT0yIHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTAgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0wIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PTAgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBzdGl0Y2hhYmxlPTEgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj0yIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9MTAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAADmWIhAX///8PRQABPf+AAAAABUGaIBf1AAAABUGaQBf1AAAABUGaYBX1';

const isIOS = (): boolean => {
  const nav = navigator as Navigator & { standalone?: boolean };
  return /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
};

export function useKeepScreenOn(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let sentinel: Sentinel | null = null;
    let requesting = false;
    let video: HTMLVideoElement | null = null;
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock;

    const startVideo = () => {
      if (!video) {
        video = document.createElement('video');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('aria-hidden', 'true');
        video.muted = true;
        video.loop = true;
        video.src = BLANK_MP4;
        Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', bottom: '0', left: '0', opacity: '0.01', pointerEvents: 'none', zIndex: '-1' });
        document.body.appendChild(video);
      }
      if (video.paused) video.play().catch(() => {});
    };

    const acquire = () => {
      if (document.visibilityState !== 'visible') return;
      // iPhone: always run the video too — iOS may accept the wake lock and still dim.
      if (!wakeLock || isIOS()) startVideo();
      if (!wakeLock || requesting || (sentinel && !sentinel.released)) return;
      requesting = true;
      wakeLock
        .request('screen')
        .then((s) => {
          sentinel = s;
          s.addEventListener('release', () => {
            sentinel = null;
          });
        })
        .catch(() => startVideo()) // refused (no tap yet, low battery, policy) — fall back
        .finally(() => {
          requesting = false;
        });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') acquire();
    };

    acquire();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', acquire);
    document.addEventListener('pointerdown', acquire, true);
    document.addEventListener('touchend', acquire, true);
    document.addEventListener('click', acquire, true);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', acquire);
      document.removeEventListener('pointerdown', acquire, true);
      document.removeEventListener('touchend', acquire, true);
      document.removeEventListener('click', acquire, true);
      sentinel?.release().catch(() => {});
      if (video) {
        video.pause();
        video.remove();
      }
    };
  }, []);
}
