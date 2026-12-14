import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';
import { BellRing, BellOff, Volume2, VolumeX } from 'lucide-react';
import { crmApi, type InAppNotification } from '@/api/endpoints/crmApi';

const SOUND_KEY = 'crm_alert_sound';
const lastSeenKey = (who: string) => `crm_notif_last_seen:${who}`;
const PROMPTED_KEY = 'crm_alert_prompted';

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export const isAlertSoundOn = () => {
  try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
};

/** Short three-note chime made with WebAudio (no audio file needed). */
export function playStaffChime() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    ctx.resume?.();
    [660, 880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + i * 0.16;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
    setTimeout(() => ctx.close?.(), 1500);
  } catch {
    /* sound is best-effort */
  }
}

/** Current browser permission for desktop alerts, kept in sync when it changes. */
export function useAlertPermission() {
  const [perm, setPerm] = React.useState<NotificationPermission | 'unsupported'>(
    supported() ? Notification.permission : 'unsupported',
  );
  React.useEffect(() => {
    if (!supported()) return;
    const sync = () => setPerm(Notification.permission);
    const id = window.setInterval(sync, 5000);
    window.addEventListener('focus', sync);
    let status: PermissionStatus | null = null;
    navigator.permissions?.query({ name: 'notifications' as PermissionName })
      .then((s) => { status = s; s.onchange = sync; })
      .catch(() => {});
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', sync);
      if (status) status.onchange = null;
    };
  }, []);
  const request = React.useCallback(async () => {
    if (!supported()) {
      toast.error('This browser does not support desktop alerts. Please use Chrome or Edge.');
      return;
    }
    if (Notification.permission === 'denied') {
      toast.error('Alerts are blocked for this site', {
        description: 'Click the lock icon left of the web address → Notifications → Allow, then reload the page.',
        duration: 12000,
      });
      return;
    }
    const result = await Notification.requestPermission();
    setPerm(result);
    if (result === 'granted') {
      if (isAlertSoundOn()) playStaffChime();
      try { new Notification('SWEAT CRM alerts are on', { body: 'You will be alerted when a lead is assigned to you.', tag: 'crm-alerts-on' }); } catch { /* ignore */ }
      toast.success('Alerts turned on. You will hear a sound and see a pop-up for new leads.');
    } else if (result === 'denied') {
      toast.error('Alerts were blocked', {
        description: 'Click the lock icon left of the web address → Notifications → Allow, then reload the page.',
        duration: 12000,
      });
    }
  }, []);
  return { perm, request };
}

function openDeepLink(router: ReturnType<typeof useRouter>, link?: string) {
  if (!link) return;
  if (link.includes('?')) {
    const [path, searchStr] = link.split('?');
    void router.navigate({ to: path as any, search: Object.fromEntries(new URLSearchParams(searchStr)) as any });
  } else {
    void router.navigate({ to: link as any });
  }
}

/**
 * Staff background watcher: polls in-app notifications (also while the tab is in the background)
 * and, for each new one, plays a chime, shows a toast and a desktop pop-up (when allowed).
 */
export function StaffNotificationAlerts({ who }: { who: string }) {
  const router = useRouter();
  const { request } = useAlertPermission();

  const { data } = useQuery({
    queryKey: ['in-app-notifications'],
    queryFn: () => crmApi.getNotifications(),
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
    staleTime: 10000,
    enabled: !!who,
  });

  // Ask once per login session when the browser has not been asked yet.
  React.useEffect(() => {
    if (!supported() || Notification.permission !== 'default') return;
    try {
      if (sessionStorage.getItem(PROMPTED_KEY)) return;
      sessionStorage.setItem(PROMPTED_KEY, '1');
    } catch { /* ignore */ }
    const t = window.setTimeout(() => {
      toast('Turn on lead alerts', {
        description: 'Get a sound and a pop-up when a new lead is assigned to you.',
        action: { label: 'Turn on', onClick: () => { void request(); } },
        duration: 30000,
      });
    }, 2500);
    return () => window.clearTimeout(t);
  }, [request]);

  React.useEffect(() => {
    if (!data || !who) return;
    const key = lastSeenKey(who);
    let last = '';
    try { last = localStorage.getItem(key) || ''; } catch { /* ignore */ }
    const newest = data.reduce((m, n) => (n.created_at && n.created_at > m ? n.created_at : m), last);
    if (!last) {
      // First run on this browser: start from now, don't replay old notifications.
      try { localStorage.setItem(key, newest || new Date().toISOString()); } catch { /* ignore */ }
      return;
    }
    const fresh: InAppNotification[] = data
      .filter((n) => !n.is_read && n.created_at && n.created_at > last)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (newest > last) {
      try { localStorage.setItem(key, newest); } catch { /* ignore */ }
    }
    if (fresh.length === 0) return;

    if (isAlertSoundOn()) playStaffChime();
    fresh.slice(-3).forEach((n) => {
      const open = () => {
        crmApi.markNotificationRead(n.id).catch(() => {});
        openDeepLink(router, n.deep_link);
      };
      toast(n.title, {
        description: n.message,
        action: n.deep_link ? { label: 'Open', onClick: open } : undefined,
        duration: 15000,
      });
      try {
        if (supported() && Notification.permission === 'granted') {
          const pop = new Notification(n.title, { body: (n.message || '').slice(0, 240), tag: `crm-${n.id}` });
          pop.onclick = () => { window.focus(); open(); pop.close(); };
        }
      } catch { /* desktop alerts are best-effort */ }
    });
    if (fresh.length > 3) toast(`${fresh.length - 3} more new notification(s)`);
  }, [data, who, router]);

  return null;
}

/** Highly visible top-bar button shown until desktop alerts are allowed. */
export function EnableAlertsButton() {
  const { perm, request } = useAlertPermission();
  if (perm === 'granted' || perm === 'unsupported') return null;
  const blocked = perm === 'denied';
  return (
    <button
      type="button"
      onClick={() => { void request(); }}
      title={blocked ? 'Alerts are blocked in this browser. Click for how to allow them.' : 'Turn on sound and pop-up alerts for new leads'}
      className={`relative flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
        blocked
          ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300'
          : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300'
      }`}
    >
      {blocked ? <BellOff className="size-3.5" /> : <BellRing className="size-3.5" />}
      <span className="hidden lg:inline">{blocked ? 'Alerts blocked' : 'Turn on alerts'}</span>
      {!blocked && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-amber-500 ring-2 ring-background animate-pulse" />}
    </button>
  );
}

/** Footer row for the notifications dropdown: desktop alerts status and sound on/off. */
export function AlertSettingsRow() {
  const { perm, request } = useAlertPermission();
  const [soundOn, setSoundOn] = React.useState(isAlertSoundOn());
  const toggleSound = () => {
    const next = !soundOn;
    try { localStorage.setItem(SOUND_KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
    setSoundOn(next);
    if (next) playStaffChime();
  };
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2 text-[11px]">
      {perm === 'granted' ? (
        <span className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <BellRing className="size-3.5" /> Desktop alerts on
        </span>
      ) : perm === 'unsupported' ? (
        <span className="text-muted-foreground">Desktop alerts not supported</span>
      ) : (
        <button type="button" onClick={(e) => { e.preventDefault(); void request(); }}
          className="flex items-center gap-1.5 font-semibold text-amber-700 hover:underline dark:text-amber-400">
          <BellOff className="size-3.5" /> {perm === 'denied' ? 'Alerts blocked – how to allow' : 'Turn on desktop alerts'}
        </button>
      )}
      <button type="button" onClick={(e) => { e.preventDefault(); toggleSound(); }}
        className="flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground">
        {soundOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
        Sound {soundOn ? 'on' : 'off'}
      </button>
    </div>
  );
}
