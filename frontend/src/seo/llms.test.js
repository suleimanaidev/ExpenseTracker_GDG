import { describe, expect, it } from 'vitest';
import { DEFINITION, FAQ, SITE } from './content';
import { buildLlmsFullTxt, buildLlmsTxt } from './llms';

describe('llms.txt builders', () => {
  it('writes the short index from the shared content', () => {
    const text = buildLlmsTxt('https://ledger.app');

    expect(text).toContain(`# ${SITE.name}`);
    expect(text).toContain(DEFINITION);
    expect(text).toContain('Pakistan');
    expect(text).toContain('PKR');
    expect(text).toContain('(https://ledger.app/about)');
    expect(text).toContain('(https://ledger.app/llms-full.txt)');
    FAQ.forEach((item) => {
      expect(text).toContain(item.question);
      expect(text).toContain(item.answer);
    });
  });

  it('keeps links relative when no origin is configured', () => {
    const text = buildLlmsTxt('');

    expect(text).toContain('(/about)');
    expect(text).toContain('(/llms-full.txt)');
    expect(text).not.toContain('undefined');
  });

  it('includes the full public copy, including the privacy answer', () => {
    const text = buildLlmsFullTxt('https://ledger.app');
    const privacy = FAQ.find((item) => item.id === 'privacy');

    expect(text).toContain('full public content');
    expect(text).toContain('built for Pakistan');
    expect(text).toContain(privacy.answer);
    expect(text).toContain('## Who it is not for');
    expect(text).not.toContain('undefined');
  });
});
