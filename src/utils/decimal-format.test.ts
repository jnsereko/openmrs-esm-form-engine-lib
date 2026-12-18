import { describe, it, expect } from 'vitest';
import { decimalTextPattern, formatDecimal, getDecimalSeparator, parseDecimalText } from './decimal-format';

describe('parseDecimalText', () => {
  it.each([
    ['36.4', 36.4],
    ['36,4', 36.4],
    ['36.', 36],
    ['36,', 36],
    [' 70,5 ', 70.5],
    ['-1,5', -1.5],
    ['0', 0],
    ['', undefined],
    [',', undefined],
    ['-', undefined],
  ])('reads "%s" as %s', (text, expected) => {
    expect(parseDecimalText(text)).toBe(expected);
  });
});

describe('decimalTextPattern', () => {
  it.each(['', '-', '36', '36.', '36,4', '-0.5', ',5'])('accepts "%s"', (text) => {
    expect(decimalTextPattern.test(text)).toBe(true);
  });

  it.each(['abc', '3a', '1.2.3', '1,2,3', '1.2,3', '--1', '1-', '1 000', '1e5'])('rejects "%s"', (text) => {
    expect(decimalTextPattern.test(text)).toBe(false);
  });
});

describe('getDecimalSeparator', () => {
  it.each([
    ['en', '.'],
    ['en_GB', '.'],
    ['fr', ','],
    ['es', ','],
    ['not a locale', '.'],
  ])('is the separator of %s: "%s"', (locale, expected) => {
    expect(getDecimalSeparator(locale)).toBe(expected);
  });
});

describe('formatDecimal', () => {
  it('writes the decimal separator of the locale', () => {
    expect(formatDecimal(36.4, 'fr')).toBe('36,4');
    expect(formatDecimal(36.4, 'en')).toBe('36.4');
  });

  it('neither rounds nor groups the digits', () => {
    expect(formatDecimal(1234567.891, 'fr')).toBe('1234567,891');
    expect(formatDecimal(0.12345, 'en')).toBe('0.12345');
    expect(formatDecimal(-1.5, 'fr')).toBe('-1,5');
    expect(formatDecimal(120, 'fr')).toBe('120');
  });
});
