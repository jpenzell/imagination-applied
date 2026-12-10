// The partner route returns JSON. A Pages or Replit fallback can return a
// successful HTML page at the same URL without accepting the submission.
export async function hasLeadReceipt(response: Response): Promise<boolean> {
  const mediaType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (response.status !== 201 || mediaType !== 'application/json') return false;

  try {
    const receipt = await response.json();
    if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) return false;
    // The receiving service issues this acknowledgement only after saving the lead.
    return receipt.success === true && Number.isSafeInteger(receipt.leadId) && receipt.leadId > 0;
  } catch {
    return false;
  }
}
