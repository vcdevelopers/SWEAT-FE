import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { pulsecubeApi, type PulseCubeAlertItem } from '@/api/endpoints/pulsecubeApi';

const LAST_KEY = 'pulsecube_last_alert_at';
export const PULSECUBE_SOUND_KEY = 'pulsecube_sound';

export const isPulseCubeSoundOn = () => {
  try { return localStorage.getItem(PULSECUBE_SOUND_KEY) !== 'off'; } catch { return true; }
};

/** Short two-tone chime made with WebAudio (no audio file needed). */
export function playPulseCubeChime() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const tones = [880, 1320];
    tones.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
    setTimeout(() => ctx.close?.(), 1200);
  } catch {
    /* sound is best-effort */
  }
}

export const REASON_TEXT: Record<string, string> = {
  META_FORM_AUTO_CONNECTED: 'New Meta form connected automatically',
  META_FORM_HIRING_SKIPPED: 'Hiring form - leads not added',
  META_FORM_NOT_CONNECTED: 'Meta form needs connecting',
  STAFF_LEADS_REASSIGNED: 'Leads moved from inactive staff',
  STAFF_LEADS_NOT_REASSIGNED: 'Leads stuck with inactive staff',
  GATE_OFFLINE: 'Gate offline',
  GATE_SERVER_UNREACHABLE: 'Gate server unreachable',
};

/**
 * Admin-only background watcher: every 30s checks PulseCube for new items and alerts with a
 * chime, a browser notification (when allowed) and an in-app toast with an "Open" action.
 */
export function PulseCubeAlerts() {
  const navigate = useNavigate();
  const baselineSet = useRef(false);

  const { data } = useQuery({
    queryKey: ['pulsecube-summary'],
    queryFn: () => pulsecubeApi.summary(),
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
    retry: false,
  });

  useEffect(() => {
    const latest: PulseCubeAlertItem[] = data?.latest || [];
    if (!data) return;
    let last = '';
    try { last = localStorage.getItem(LAST_KEY) || ''; } catch { /* ignore */ }
    const newest = latest.reduce((m, e) => (e.created_at > m ? e.created_at : m), last);
    if (!last) {
      // First run on this browser: start from now, don't replay history.
      try { localStorage.setItem(LAST_KEY, newest || new Date().toISOString()); } catch { /* ignore */ }
      baselineSet.current = true;
      return;
    }
    const fresh = latest.filter((e) => e.created_at > last).sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (fresh.length === 0) return;
    try { localStorage.setItem(LAST_KEY, newest); } catch { /* ignore */ }

    if (isPulseCubeSoundOn()) playPulseCubeChime();
    const open = () => navigate({ to: '/pulsecube' } as any);
    fresh.slice(-3).forEach((e) => {
      const label = REASON_TEXT[e.reason_code] || e.reason_code.replace(/_/g, ' ').toLowerCase();
      const head = e.status === 'AUTO_FIXED' ? 'PulseCube - fixed by system' : 'PulseCube - needs attention';
      toast(head, { description: `${e.title}: ${label}`, action: { label: 'Open', onClick: open }, duration: 15000 });
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          const n = new Notification(head, { body: `${e.title}\n${e.message || label}`.slice(0, 240), tag: `pulsecube-${e.id}` });
          n.onclick = () => { window.focus(); open(); n.close(); };
        }
      } catch { /* notifications are best-effort */ }
    });
    if (fresh.length > 3) toast(`PulseCube: ${fresh.length - 3} more new item(s)`, { action: { label: 'Open', onClick: open } });
  }, [data, navigate]);

  return null;
}
