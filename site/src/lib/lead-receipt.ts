// A Pages or Replit fallback can return successful HTML without saving an inquiry.
// Keyed submissions require the same key on fresh and duplicate receipts.
export async function leadReceipt(response: Response, submissionId?: string): Promise<'created' | 'duplicate' | null> {
  const mediaType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (![200, 201].includes(response.status) || mediaType !== 'application/json') return null;
  try {
    const receipt: unknown = await response.json();
    if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) return null;
    if (!('success' in receipt) || receipt.success !== true || !('leadId' in receipt)) return null;
    if (typeof receipt.leadId !== 'number' || !Number.isSafeInteger(receipt.leadId) || receipt.leadId < 1) return null;
    if (submissionId && (!('submissionId' in receipt) || receipt.submissionId !== submissionId)) return null;
    const duplicate = 'duplicate' in receipt && receipt.duplicate === true;
    if (response.status === 200) return submissionId && duplicate ? 'duplicate' : null;
    return duplicate ? null : 'created';
  } catch { return null; }
}

// The independent book waitlist has no company inquiry submission ID.
export async function hasLeadReceipt(response: Response): Promise<boolean> {
  return await leadReceipt(response) === 'created';
}
