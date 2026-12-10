import { resolveSiteUrl } from '../../src/seo/content';
import { buildLlmsTxt } from '../../src/seo/llms';

export function GET() {
  const siteUrl = resolveSiteUrl();
  const content = buildLlmsTxt(siteUrl);

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
