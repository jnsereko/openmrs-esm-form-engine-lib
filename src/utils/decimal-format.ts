/** What a number field accepts while it is typed: digits, an optional leading minus, at most one dot or comma. */
export const decimalTextPattern = /^-?\d*([.,]\d*)?$/;

/**
 * The number a typed text stands for, reading a comma as the decimal separator; undefined when the text
 * holds no digit. "36.4" and "36,4" both give 36.4, whatever the locale of the browser.
 */
export function parseDecimalText(text: string): number | undefined {
  const normalized = text.trim().replace(',', '.');
  if (!/\d/.test(normalized)) {
    return undefined;
  }
  const number = Number(normalized);
  return isNaN(number) ? undefined : number;
}

/**
 * The decimal separator of a locale: "," in French, "." in English. Falls back to "." when `Intl` does
 * not know the locale.
 */
export function getDecimalSeparator(locale: string = window.i18next?.language): string {
  try {
    return (
      new Intl.NumberFormat(locale?.replace('_', '-')).formatToParts(1.5).find((part) => part.type === 'decimal')
        ?.value ?? '.'
    );
  } catch {
    return '.';
  }
}

/**
 * A number written with the decimal separator of the locale (the current i18next language by default):
 * 36.4 reads "36,4" in French. The digits are those of `String(value)`; nothing is rounded or grouped.
 */
export function formatDecimal(value: number, locale?: string): string {
  return String(value).replace('.', getDecimalSeparator(locale));
}
