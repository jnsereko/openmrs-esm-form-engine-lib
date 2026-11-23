import {
  clearSubmission,
  flattenObsList,
  getDateWithinVisitWindow,
  isBeforeVisitStart,
  getEncounterDateWithinVisit,
  gracefullySetSubmission,
  hasRendering,
  hasSubmission,
  isViewMode,
  parseToLocalDateTime,
  pxToRem,
  translateAnswerLabels,
  updateFormSectionReferences,
} from './common-utils';
import { vi, describe, it, expect, type Mock } from 'vitest';
import { type Visit } from '@openmrs/esm-framework';
import { isEmpty } from '../validators/form-validator';
import { obsList } from '__mocks__/forms';
import { type FormField } from '../types';
import { type TFunction } from 'i18next';

vi.mock('../validators/form-validator', () => ({
  isEmpty: vi.fn(),
}));

describe('utils functions', () => {
  describe('flattenObsList', () => {
    it('should flatten a nested obs list', () => {
      const result = flattenObsList(obsList);
      expect(result).toHaveLength(2);
    });
  });

  describe('hasRendering', () => {
    it('should return true if the field has the specified rendering', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: { rendering: 'text' },
        id: 'testFieldId',
      } as FormField;

      expect(hasRendering(field, 'text')).toBe(true);
    });

    it('should return false if the field does not have the specified rendering', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: { rendering: 'textarea' },
        id: 'testFieldId',
      } as FormField;

      expect(hasRendering(field, 'text')).toBe(false);
    });
  });

  describe('clearSubmission', () => {
    it('should initialize the submission object if not present and clear values', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: {},
        id: 'testFieldId',
        meta: {},
      } as FormField;

      clearSubmission(field);

      expect(field.meta.submission).toEqual({
        voidedValue: null,
        newValue: null,
      });
    });
  });

  describe('gracefullySetSubmission', () => {
    it('should set the newValue and voidedValue correctly', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: {},
        id: 'testFieldId',
        meta: {},
      } as FormField;

      (isEmpty as Mock).mockReturnValueOnce(false).mockReturnValueOnce(false);

      const newValue = 'new value';
      const voidedValue = 'voided value';

      gracefullySetSubmission(field, newValue, voidedValue);

      expect(field.meta.submission).toEqual({
        voidedValue: 'voided value',
        newValue: 'new value',
      });
    });

    it('should not set values if they are empty', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: {},
        id: 'testFieldId',
        meta: {},
      } as FormField;

      (isEmpty as Mock).mockReturnValueOnce(true).mockReturnValueOnce(true);

      gracefullySetSubmission(field, '', '');

      expect(field.meta.submission).toEqual({});
    });
  });

  describe('hasSubmission', () => {
    it('should return true if there is a newValue or voidedValue', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: {},
        id: 'testFieldId',
        meta: {
          submission: {
            newValue: 'new value',
            voidedValue: 'voided value',
          },
        },
      } as FormField;

      expect(hasSubmission(field)).toBe(true);
    });

    it('should return false if there is no newValue or voidedValue', () => {
      const field: FormField = {
        label: 'Test Field',
        type: 'obs',
        questionOptions: {},
        id: 'testFieldId',
        meta: {},
      } as FormField;

      expect(hasSubmission(field)).toBe(false);
    });
  });
});

describe('getDateWithinVisitWindow', () => {
  const date = new Date('2026-06-11T12:00:00.000Z');

  it('should return the date unchanged when there is no visit', () => {
    expect(getDateWithinVisitWindow(date, undefined)).toEqual(date);
  });

  it('should return the date unchanged when it falls within the visit window', () => {
    const visit = {
      startDatetime: '2026-06-11T09:00:00.000Z',
      stopDatetime: '2026-06-11T17:00:00.000Z',
    } as Visit;

    expect(getDateWithinVisitWindow(date, visit)).toEqual(date);
  });

  it('should return the date unchanged for an active visit with no stop datetime', () => {
    const visit = {
      startDatetime: '2026-06-11T09:00:00.000Z',
      stopDatetime: null,
    } as Visit;

    expect(getDateWithinVisitWindow(date, visit)).toEqual(date);
  });

  it('should return the visit stop datetime when the date is after the visit window (retrospective entry)', () => {
    const visit = {
      startDatetime: '2026-06-10T09:00:00.000Z',
      stopDatetime: '2026-06-10T17:00:00.000Z',
    } as Visit;

    expect(getDateWithinVisitWindow(date, visit)).toEqual(new Date('2026-06-10T17:00:00.000Z'));
  });

  it('should accept the bounds of the window as they are', () => {
    const visit = {
      startDatetime: '2026-06-11T09:00:00.000Z',
      stopDatetime: '2026-06-11T17:00:00.000Z',
    } as Visit;

    expect(getDateWithinVisitWindow(new Date(visit.startDatetime), visit)).toEqual(new Date(visit.startDatetime));
    expect(getDateWithinVisitWindow(new Date(visit.stopDatetime), visit)).toEqual(new Date(visit.stopDatetime));
  });

  it('should return the visit start datetime when the date is before the visit window', () => {
    const visit = {
      startDatetime: '2026-06-12T09:00:00.000Z',
      stopDatetime: null,
    } as Visit;

    expect(getDateWithinVisitWindow(date, visit)).toEqual(new Date('2026-06-12T09:00:00.000Z'));
  });
});

describe('getEncounterDateWithinVisit', () => {
  const visit = {
    startDatetime: new Date(2026, 5, 10, 9, 30).toISOString(),
    stopDatetime: new Date(2026, 5, 12, 11, 0).toISOString(),
  } as Visit;

  it('should return the visit start for a date-only date on the first day (00:00 of the day)', () => {
    expect(getEncounterDateWithinVisit(new Date(2026, 5, 10, 0, 0), visit)).toEqual(new Date(visit.startDatetime));
  });

  it('should return the visit stop for a date after the stop on the day the visit stopped', () => {
    expect(getEncounterDateWithinVisit(new Date(2026, 5, 12, 18, 0), visit)).toEqual(new Date(visit.stopDatetime));
  });

  it('should keep a date within the window', () => {
    const inside = new Date(2026, 5, 11, 0, 0);
    expect(getEncounterDateWithinVisit(inside, visit)).toEqual(inside);
  });

  it('should keep a date on another day than the visit start or stop, for the server to refuse', () => {
    const before = new Date(2026, 5, 9, 12, 0);
    const after = new Date(2026, 5, 14, 12, 0);
    expect(getEncounterDateWithinVisit(before, visit)).toEqual(before);
    expect(getEncounterDateWithinVisit(after, visit)).toEqual(after);
  });

  it('should keep the date when there is no visit or the visit is open', () => {
    const date = new Date(2026, 5, 10, 0, 0);
    expect(getEncounterDateWithinVisit(date, undefined)).toEqual(date);
    expect(getEncounterDateWithinVisit(new Date(2026, 5, 14, 0, 0), { ...visit, stopDatetime: null } as Visit)).toEqual(
      new Date(2026, 5, 14, 0, 0),
    );
  });
});

describe('isViewMode', () => {
  it('returns true for view and embedded-view', () => {
    expect(isViewMode('view')).toBe(true);
    expect(isViewMode('embedded-view')).toBe(true);
  });

  it('returns false for enter and edit', () => {
    expect(isViewMode('enter')).toBe(false);
    expect(isViewMode('edit')).toBe(false);
  });
});

describe('translateAnswerLabels', () => {
  const french = { Yes: 'Oui', Mask: 'Masque', 'Dorsal (supine)': 'Dorsale' };
  const t = vi.fn((key: string) => french[key] ?? key) as unknown as TFunction;

  it('translates a single answer label', () => {
    expect(translateAnswerLabels(t, 'Dorsal (supine)')).toBe('Dorsale');
  });

  it('translates each label of a multi-answer value', () => {
    expect(translateAnswerLabels(t, ['Yes', 'Mask'])).toEqual(['Oui', 'Masque']);
  });

  it('keeps a label the translations do not cover', () => {
    expect(translateAnswerLabels(t, 'Masque laryngé')).toBe('Masque laryngé');
  });

  it('passes empty and non-text values through untranslated', () => {
    expect(translateAnswerLabels(t, undefined)).toBeUndefined();
    expect(translateAnswerLabels(t, '')).toBe('');
    expect(translateAnswerLabels(t, 12)).toBe(12);
    expect(t).not.toHaveBeenCalled();
  });
});

describe('updateFormSectionReferences', () => {
  it('returns a new top-level object with new sections arrays but the same page objects', () => {
    const section = { label: 'Section', isExpanded: 'true', questions: [] };
    const page = { label: 'Page', sections: [section] };
    const originalSections = page.sections;
    const formJson = { name: 'Form', pages: [page] } as any;

    const result = updateFormSectionReferences(formJson);

    expect(result).not.toBe(formJson);
    expect(result.pages[0]).toBe(page);
    expect(result.pages[0].sections).not.toBe(originalSections);
    expect(result.pages[0].sections[0]).toBe(section);
  });

  it('reassigns the pages array on the input object (mutating it)', () => {
    const originalPages = [{ label: 'Page', sections: [] }];
    const formJson = { name: 'Form', pages: originalPages } as any;

    updateFormSectionReferences(formJson);

    expect(formJson.pages).not.toBe(originalPages);
  });
});

describe('pxToRem', () => {
  it('divides by the default 16px font size', () => {
    expect(pxToRem(32)).toBe(2);
    expect(pxToRem(8)).toBe(0.5);
  });

  it('honors a custom font size', () => {
    expect(pxToRem(32, 8)).toBe(4);
  });
});

describe('parseToLocalDateTime', () => {
  it('should parse valid date string with time correctly', () => {
    const dateString = '2023-06-27T14:30:00';
    const expectedDate = new Date(2023, 5, 27, 14, 30, 0);
    const parsedDate = parseToLocalDateTime(dateString);

    expect(parsedDate).toEqual(expectedDate);
  });

  it('should parse valid date string without time correctly', () => {
    const dateString = '2023-06-27';
    const expectedDate = new Date(2023, 5, 27);
    const parsedDate = parseToLocalDateTime(dateString);

    // Set hours, minutes, and seconds to 0 since the input doesn't contain time
    expectedDate.setHours(0, 0, 0, 0);

    expect(parsedDate).toEqual(expectedDate);
  });

  it('should read the instant from a date string with a UTC offset', () => {
    const parsedDate = parseToLocalDateTime('2026-10-07T23:30:00.000+0530');

    expect(parsedDate.toISOString()).toBe('2026-10-07T18:00:00.000Z');
  });

  it('should handle invalid date string format gracefully', () => {
    const dateString = 'invalid-date-string';
    const parsedDate = parseToLocalDateTime(dateString);

    // Check if the parsedDate is an Invalid Date
    expect(isNaN(parsedDate.getTime())).toBe(true);
  });
});

describe('isBeforeVisitStart', () => {
  const visit = { startDatetime: '2026-06-11T03:01:27.000Z' } as Visit;

  it('is false when there is no visit, no start or no date', () => {
    expect(isBeforeVisitStart(new Date('2026-06-11T02:41:00.000Z'), undefined)).toBe(false);
    expect(isBeforeVisitStart(new Date('2026-06-11T02:41:00.000Z'), {} as Visit)).toBe(false);
    expect(isBeforeVisitStart(null, visit)).toBe(false);
  });

  it('is true for a time before the visit start', () => {
    expect(isBeforeVisitStart(new Date('2026-06-11T02:41:00.000Z'), visit)).toBe(true);
    expect(isBeforeVisitStart('2026-06-11T02:41:00.000Z', visit)).toBe(true);
  });

  it('is false for the minute that holds the start, and for a later time', () => {
    expect(isBeforeVisitStart(new Date('2026-06-11T03:01:00.000Z'), visit)).toBe(false);
    expect(isBeforeVisitStart(new Date('2026-06-11T03:22:00.000Z'), visit)).toBe(false);
  });
});
