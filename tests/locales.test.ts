import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Messages = Record<string, { message: string }>;

const DIR = 'public/_locales';
const read = (locale: string) =>
  JSON.parse(readFileSync(`${DIR}/${locale}/messages.json`, 'utf8')) as Messages;
const reference = read('en');

describe.each(readdirSync(DIR))('tradução %s', (locale) => {
  const messages = read(locale);

  it('tem as mesmas mensagens e substituições do inglês', () => {
    expect(Object.keys(messages)).toEqual(Object.keys(reference));
    for (const [key, { message }] of Object.entries(messages)) {
      expect(message, key).not.toBe('');
      expect(message.match(/\$\d/g), key).toEqual(reference[key]?.message.match(/\$\d/g) ?? null);
    }
  });

  it('respeita o limite de descrição da Chrome Web Store', () => {
    expect(messages['extDescription']?.message.length).toBeLessThanOrEqual(132);
  });
});
