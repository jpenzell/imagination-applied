// Each native contact form gets an independent retry key, including with JavaScript off.
// Keep the shared static document cacheable upstream; never cache the personalized response.
export const onRequestGet: PagesFunction = async (context) => {
  const asset = await context.next();
  if (!asset.ok || !asset.headers.get('content-type')?.includes('text/html')) return asset;
  const submissionId = crypto.randomUUID();
  const transformed = new HTMLRewriter().on('input[name="submissionId"]', {
    element(element) { element.setAttribute('value', submissionId); },
  }).transform(asset);
  const response = new Response(transformed.body, transformed);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.delete('etag');
  response.headers.delete('last-modified');
  response.headers.delete('content-length');
  return response;
};
