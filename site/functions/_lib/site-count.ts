export interface CountEnv { PARTNER_SECRET?: string; LEADS_ENDPOINT?: string }

// Only a fixed failure category belongs in logs. Never include request or response data.
function countFailed(reason: 'unconfigured' | 'redirect' | 'authorization' | 'rejected' | 'unavailable'): false {
  console.warn('company daily count failed:', reason);
  return false;
}

// Only the company production origin can contribute to the production report.
export async function forwardCount(env: CountEnv, origin: string, event: string, page: string, source: string): Promise<boolean> {
  if (origin !== 'https://imaginationapplied.ai') return false;
  if (!env.PARTNER_SECRET) return countFailed('unconfigured');
  try {
    const endpoint = new URL('/api/partner/site-counts', env.LEADS_ENDPOINT ?? 'https://joshpenzell.com');
    const response = await fetch(endpoint, {
      // Workers requires manual redirect handling. Only a direct 204 counts.
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(4000),
      headers: {'Content-Type': 'application/json', 'x-partner-secret': env.PARTNER_SECRET},
      body: JSON.stringify({event, page, source}),
    });
    if (response.redirected || (response.status >= 300 && response.status < 400)) return countFailed('redirect');
    if (response.status === 401 || response.status === 403) return countFailed('authorization');
    if (response.status >= 500) return countFailed('unavailable');
    return response.status === 204 || countFailed('rejected');
  } catch { return countFailed('unavailable'); }
}
