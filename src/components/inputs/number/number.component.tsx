import React, { useCallback, useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Layer, TextInput } from '@carbon/react';
import { isTrue } from '../../../utils/boolean-utils';
import { decimalTextPattern, formatDecimal, parseDecimalText } from '../../../utils/decimal-format';
import { type FormFieldInputProps } from '../../../types';
import { shouldUseInlineLayout } from '../../../utils/form-helper';
import { useFormProviderContext } from '../../../provider/form-provider';
import FieldLabel from '../../field-label/field-label.component';
import FieldValueView from '../../value/view/field-value-view.component';
import styles from './number.scss';

const NumberField: React.FC<FormFieldInputProps> = ({ field, value, errors, warnings, setFieldValue }) => {
  const { t } = useTranslation();
  const { layoutType, sessionMode, workspaceLayout } = useFormProviderContext();

  const getNumericValue = useCallback(
    (value: string | number) =>
      typeof value === 'undefined' || value === null || value === '' || isNaN(Number(value))
        ? undefined
        : Number(value),
    [],
  );

  // The text is kept as typed ("36," on the way to "36,4"); the field's value is the number it stands for
  const [text, setText] = useState(() => {
    const number = getNumericValue(value);
    return number === undefined ? '' : formatDecimal(number);
  });

  // Show a value that was set from elsewhere (a loaded encounter, a calculated field), unless the text
  // already stands for it
  useEffect(() => {
    setText((current) => {
      const number = getNumericValue(value);
      if (parseDecimalText(current) === number) {
        return current;
      }
      return number === undefined ? '' : formatDecimal(number);
    });
  }, [value, getNumericValue]);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const nextText = event.target.value.trim();
      if (!decimalTextPattern.test(nextText)) {
        return;
      }
      setText(nextText);
      // An undefined value would bring back the field's default value, so an empty field is stored as null
      setFieldValue(parseDecimalText(nextText) ?? null);
    },
    [setFieldValue],
  );

  const isInline = useMemo(() => {
    if (['view', 'embedded-view'].includes(sessionMode) || isTrue(field.readonly)) {
      return shouldUseInlineLayout(field.inlineRendering, layoutType, workspaceLayout, sessionMode);
    }
    return false;
  }, [sessionMode, field.readonly, field.inlineRendering, layoutType, workspaceLayout]);

  const numericValue = getNumericValue(value);

  return sessionMode == 'view' || sessionMode == 'embedded-view' ? (
    <div className={styles.formField}>
      <FieldValueView
        label={t(field.label)}
        value={numericValue === undefined ? value : formatDecimal(numericValue)}
        conceptName={field.meta?.concept?.display}
        isInline={isInline}
      />
    </div>
  ) : (
    !field.isHidden && (
      <Layer>
        <TextInput
          id={field.id}
          invalid={errors.length > 0}
          invalidText={errors[0]?.message}
          labelText={<FieldLabel field={field} />}
          name={field.id}
          value={text}
          onChange={handleChange}
          inputMode="decimal"
          autoComplete="off"
          size="lg"
          disabled={field.isDisabled}
          readOnly={isTrue(field.readonly)}
          className={classNames(styles.controlWidthConstrained, styles.boldedLabel)}
          warn={warnings.length > 0}
          warnText={warnings[0]?.message}
        />
      </Layer>
    )
  );
};

export default NumberField;
