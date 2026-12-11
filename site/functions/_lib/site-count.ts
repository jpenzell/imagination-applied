export interface CountEnv { PARTNER_SECRET?: string; LEADS_ENDPOINT?: string }

// Only the company production origin can contribute to the production report.
export async function forwardCount(env: CountEnv, origin: string, event: string, page: string, source: string): Promise<boolean> {
  if (!env.PARTNER_SECRET || origin !== 'https://imaginationapplied.ai') return false;
  try {
    const endpoint = new URL('/api/partner/site-counts', env.LEADS_ENDPOINT ?? 'https://joshpenzell.com');
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4000),
      headers: {'Content-Type': 'application/json', 'x-partner-secret': env.PARTNER_SECRET},
      body: JSON.stringify({event, page, source}),
    });
    return response.status === 204;
  } catch { return false; }
}
