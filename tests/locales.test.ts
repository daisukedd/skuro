import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Messages = Record<string, { message: string }>;

const DIR = 'public/_locales';
const read = (locale: string) =>
  JSON.parse(readFileSync(`${DIR}/${locale}/messages.json`, 'utf8')) as Messages;
const reference = read('en');

describe.each(readdirSync(DIR))('locale %s', (locale) => {
  const messages = read(locale);

  it('has the same messages and substitutions as English', () => {
    expect(Object.keys(messages)).toEqual(Object.keys(reference));
    for (const [key, { message }] of Object.entries(messages)) {
      expect(message, key).not.toBe('');
      expect(message.match(/\$\d/g), key).toEqual(reference[key]?.message.match(/\$\d/g) ?? null);
    }
  });

  it('respects the Chrome Web Store description limit', () => {
    expect(messages['extDescription']?.message.length).toBeLessThanOrEqual(132);
  });
});
