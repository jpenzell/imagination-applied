// A rejected storage write must not leave an older permission active.
const key = 'cookieConsent';
const blockedKey = 'ia-usage-save-failed';
const denied = '{"analytics":false}';
let blockedHere = false;
let writable = false;

export function readUsagePreference(): string | null {
  if (blockedHere) return denied;
  try {
    if (sessionStorage.getItem(blockedKey) === '1') return denied;
  } catch { /* The in-memory guard still works without session storage. */ }
  try {
    const raw = localStorage.getItem(key);
    // A stale grant may survive an unsuccessful withdrawal in another document.
    // Check once before trusting it. Never test writes for a new or opted-out visitor.
    if (!writable && JSON.parse(raw ?? '{}')?.analytics === true) {
      blockedHere = true;
      const check = 'ia-usage-write-check';
      localStorage.setItem(check, '1');
      const saved = localStorage.getItem(check) === '1';
      localStorage.removeItem(check);
      if (!saved || localStorage.getItem(check) !== null) return denied;
      blockedHere = false;
      writable = true;
    }
    return raw;
  } catch { return denied; }
}

function persist(value: string) {
  localStorage.setItem(key, value);
  if (localStorage.getItem(key) !== value) throw new Error('Preference did not persist');
}

export function saveUsagePreference(analytics: boolean, googleAnalytics = false): boolean {
  try {
    const raw = localStorage.getItem(key);
    let preferences: Record<string, unknown> = {};
    try {
      const prior = JSON.parse(raw ?? '{}');
      if (prior && typeof prior === 'object' && !Array.isArray(prior)) preferences = prior;
    } catch { /* Replace malformed preference. */ }
    // The additional Google choice never survives a sitewide withdrawal.
    if (analytics && googleAnalytics) preferences.googleAnalytics = true;
    else delete preferences.googleAnalytics;
    try {
      persist(JSON.stringify({...preferences, analytics}));
    } catch (error) {
      if (analytics || preferences.analytics !== true) throw error;
      // At quota, "false" may be one character too long. A stored object
      // without analytics also denies both counts and attribution.
      delete preferences.analytics;
      persist(JSON.stringify(preferences));
    }
    blockedHere = false;
    writable = true;
    try { sessionStorage.removeItem(blockedKey); } catch { /* Storage may be disabled. */ }
    return !analytics || JSON.parse(readUsagePreference() ?? '{}')?.analytics === true;
  } catch {
    blockedHere = true;
    try { sessionStorage.setItem(blockedKey, '1'); } catch { /* Current document only. */ }
    return false;
  }
}
