// A Pages or Replit fallback can return successful HTML without saving an inquiry.
// Keyed submissions require the same key on fresh and duplicate receipts.
export async function leadReceipt(response: Response, submissionId?: string): Promise<'created' | 'duplicate' | null> {
  const mediaType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (![200, 201].includes(response.status) || mediaType !== 'application/json') return null;
  try {
    const receipt = await response.json();
    if (!receipt || receipt.success !== true || !Number.isSafeInteger(receipt.leadId) || receipt.leadId < 1) return null;
    if (submissionId && receipt.submissionId !== submissionId) return null;
    if (response.status === 200) return submissionId && receipt.duplicate === true ? 'duplicate' : null;
    return receipt.duplicate === true ? null : 'created';
  } catch { return null; }
}

// The independent book waitlist has no company inquiry submission ID.
export async function hasLeadReceipt(response: Response): Promise<boolean> {
  return await leadReceipt(response) === 'created';
}
