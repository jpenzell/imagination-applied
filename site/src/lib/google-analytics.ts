import { readUsagePreference } from './usage-preference.ts';
import { knownPage, optedIn } from './usage-counts.ts';

const id = 'G-T0B1PVRBKN';
const disable = `ga-disable-${id}` as const;
type TagWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  [disable]?: boolean;
};

// The original permission covers anonymous totals only.
export function allowsGoogleAnalytics(browser: Navigator, read: () => string | null) {
  try {
    const raw = read();
    return optedIn(browser, () => raw) && JSON.parse(raw ?? '{}')?.googleAnalytics === true;
  } catch {
    return false;
  }
}

export function initGoogleAnalytics(win: TagWindow, read = readUsagePreference) {
  const { document, location } = win;
  if (!['https://imaginationapplied.ai', 'https://www.imaginationapplied.ai'].includes(location.origin)) return;

  if (win[disable] === true) return; // Respect an existing browser opt-out.
  let configured = false;
  let paused = false;
  let lastConsent: boolean | undefined;
  function gtag(..._args: unknown[]) {
    (win.dataLayer ??= []).push(arguments);
  }

  function sync() {
    const consent = !paused && allowsGoogleAnalytics(win.navigator, read);
    if (consent === lastConsent) return;
    lastConsent = consent;
    // The Google tag can read its own URL even with page_location configured.
    // Avoid loading it where an arbitrary query could reach a measurement request.
    const enabled = consent && knownPage(location.pathname)
      && !location.search && !document.referrer?.includes('?');
    win[disable] = !enabled;
    if (!enabled) {
      if (configured) gtag('consent', 'update', { analytics_storage: 'denied' });
      if (!consent) {
        // Remove this property's cookies even if consent was withdrawn on an untracked page.
        try {
          const names = new Set(document.cookie.split(';').map(part => part.trim().split('=')[0]));
          // The live Google tag can use the default names even with cookie_prefix.
          for (const base of ['_ga', 'ia_ga']) {
            const session = `${base}_${id.slice(2)}`;
            if (!names.has(session)) continue;
            // Google may use the parent domain even on www. Keep a shared client
            // cookie if another GA property is using it.
            const shared = [...names].some(name => name.startsWith(base + '_') && name !== session);
            for (const name of shared ? [session] : [session, base]) {
              for (const domain of ['', '; Domain=imaginationapplied.ai']) {
                document.cookie = `${name}=; Path=/; Max-Age=0; Secure; SameSite=Lax${domain}`;
              }
            }
          }
        } catch { /* Cookie access can be blocked independently of storage. */ }
      }
      return;
    }

    if (configured) {
      gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    configured = true;
    win.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied',
    });
    gtag('js', new Date());
    gtag('config', id, {
      page_location: location.origin + location.pathname,
      page_referrer: '',
      cookie_domain: 'none',
      cookie_prefix: 'ia',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.append(script);
  }

  document.addEventListener('ia-usage-save-error', () => {
    paused = true;
    sync();
  });
  document.addEventListener('ia-usage-saved', () => {
    paused = false;
    sync();
  });
  document.addEventListener('ia-usage-preference-change', sync);
  win.addEventListener('pageshow', sync);
  sync();
}
