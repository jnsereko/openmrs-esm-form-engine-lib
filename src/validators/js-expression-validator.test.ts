import dayjs from 'dayjs';
import { vi, describe, it, expect, test } from 'vitest';
import { type FormField } from '../types';
import { type ExpressionContext } from '../utils/expression-runner';
import { testFields } from '../utils/expression-runner.test';
import { ExpressionValidator } from './js-expression-validator';

describe('ExpressionValidator - validate', () => {
  // base setup
  const allFields = JSON.parse(JSON.stringify(testFields));
  let values = {
    linkedToCare: '',
    patientIdentificationNumber: '',
    htsProviderRemarks: '',
    referredToPreventionServices: [],
    bodyTemperature: 0,
    testDate: null,
  };
  const expressionContext: ExpressionContext = { mode: 'enter', patient: {} };

  it('should evaluate js expressions', () => {
    // setup
    const field = allFields.find((f) => f.id == 'htsProviderRemarks');
    const failsWhenExpression = '!isEmpty(myValue) && isEmpty(referredToPreventionServices)';

    // replay
    let errors = ExpressionValidator.validate(field, 'Remarks..', {
      failsWhenExpression,
      expressionContext,
      values,
      message: 'At least one type of Prevention Services must be selected',
      formFields: allFields,
    });

    // verify
    expect(errors).toEqual([
      {
        errCode: 'value.invalid',
        message: 'At least one type of Prevention Services must be selected',
        resultType: 'error',
      },
    ]);

    // provide some value(s) for Prevention Services
    values['referredToPreventionServices'] = ['1691AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'];

    // replay
    errors = ExpressionValidator.validate(field, 'Remarks..', {
      failsWhenExpression,
      expressionContext,
      values,
      message: 'Atleast one type of Prevention Services must be selected',
      formFields: allFields,
    });

    // verify
    expect(errors).toEqual([]);
  });

  it('should fail if date value is not within the configured bounds', () => {
    // setup
    const dateField: FormField = {
      label: 'Test Date',
      type: 'obs',
      questionOptions: {
        rendering: 'date',
        concept: '637d1e25-evav-481c-aabc-01fw1c6cdefo',
      },
      validators: [
        {
          type: 'js_expression',
          failsWhenExpression: "isDateBefore(myValue, '2020-12-01') || myValue > today()",
          message: "Value cannot be before '2020-12-01' or after today",
        },
      ],
      id: 'testDate',
    };
    allFields.push(dateField);

    // replay
    let errors = ExpressionValidator.validate(dateField, dayjs('2020-11-13', 'YYYY-MM-DD', true).toDate(), {
      ...dateField.validators[0],
      expressionContext,
      values,
      formFields: allFields,
    });

    // verify
    expect(errors).toEqual([
      { errCode: 'value.invalid', message: "Value cannot be before '2020-12-01' or after today", resultType: 'error' },
    ]);

    // set & replay
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    errors = ExpressionValidator.validate(dateField, futureDate, {
      ...dateField.validators[0],
      expressionContext,
      values,
      formFields: allFields,
    });

    // verify
    expect(errors).toEqual([
      { errCode: 'value.invalid', message: "Value cannot be before '2020-12-01' or after today", resultType: 'error' },
    ]);

    // replay
    errors = ExpressionValidator.validate(dateField, dayjs('2021-11-12', 'YYYY-MM-DD', true).toDate(), {
      ...dateField.validators[0],
      expressionContext,
      values,
      formFields: allFields,
    });

    // verify
    expect(errors).toEqual([]);
  });

  it('should refuse a date-time before the start of the visit with isBeforeVisitStart', () => {
    const field = allFields.find((f) => f.id == 'testDate');
    const config = {
      failsWhenExpression: '!isEmpty(myValue) && isBeforeVisitStart(myValue)',
      expressionContext: {
        ...expressionContext,
        visit: { startDatetime: '2026-06-11T03:01:27.000Z' } as ExpressionContext['visit'],
      },
      values,
      message: "L'heure de l'intervention ne peut pas précéder le début de la visite",
      formFields: allFields,
    };

    expect(ExpressionValidator.validate(field, new Date('2026-06-11T02:41:00.000Z'), config)).toHaveLength(1);
    expect(ExpressionValidator.validate(field, new Date('2026-06-11T03:22:00.000Z'), config)).toEqual([]);
    expect(
      ExpressionValidator.validate(field, new Date('2026-06-11T02:41:00.000Z'), {
        ...config,
        expressionContext,
      }),
    ).toEqual([]);
  });
});
