import { resolveSiteUrl } from '../../src/seo/content';
import { buildLlmsFullTxt } from '../../src/seo/llms';

/**
 * Complete public copy for answer engines that prefer one file over crawling
 * every page. Discovered from `/llms.txt` and linked in the page metadata.
 */
export function GET() {
  const siteUrl = resolveSiteUrl();
  const content = buildLlmsFullTxt(siteUrl);

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
