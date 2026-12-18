import React, { useState } from 'react';
import { vi, describe, it, expect, beforeEach, afterEach, type Mock } from 'vitest';
import userEvent from '@testing-library/user-event';
import { act, render, screen } from '@testing-library/react';
import { type FormField } from '../../../types';
import { useFormProviderContext } from '../../../provider/form-provider';
import NumberField from './number.component';

vi.mock('../../../provider/form-provider', () => ({
  useFormProviderContext: vi.fn(),
}));

const mockUseFormProviderContext = useFormProviderContext as Mock;

const numberFieldMock: FormField = {
  label: 'Weight(kg):',
  type: 'obs',
  id: 'weight',
  questionOptions: {
    rendering: 'number',
    concept: '5089AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  },
  isHidden: false,
  isDisabled: false,
  readonly: false,
};

const renderNumberField = async (props) => {
  await act(() => render(<NumberField {...props} />));
};

const mockProviderValues = {
  layoutType: 'small-desktop',
  sessionMode: 'enter',
  workspaceLayout: 'minimized',
  formFieldAdapters: {},
};

describe('NumberField Component', () => {
  beforeEach(() => {
    mockUseFormProviderContext.mockReturnValue(mockProviderValues);
  });

  it('renders correctly', async () => {
    await renderNumberField({
      field: numberFieldMock,
      value: '',
      errors: [],
      warnings: [],
      setFieldValue: vi.fn(),
    });

    expect(screen.getByLabelText('Weight(kg):')).toBeInTheDocument();
  });

  it('should render with NaN value', async () => {
    await renderNumberField({
      field: numberFieldMock,
      value: NaN,
      errors: [],
      warnings: [],
      setFieldValue: vi.fn(),
    });

    const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
    expect(inputElement.value).toBe('');
  });

  it('calls setFieldValue on input change', async () => {
    const user = userEvent.setup();
    const mockSetFieldValue = vi.fn();

    // Pass each change back in like the form renderer does
    const ControlledNumberField = () => {
      const [value, setValue] = useState<number | ''>('');

      return (
        <NumberField
          field={numberFieldMock}
          value={value}
          errors={[]}
          warnings={[]}
          setFieldValue={(newValue) => {
            mockSetFieldValue(newValue);
            setValue(newValue);
          }}
        />
      );
    };

    await act(() => render(<ControlledNumberField />));

    const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
    await user.type(inputElement, '150');

    expect(mockSetFieldValue).toHaveBeenCalledWith(150);
  });

  it('displays error message when invalid', async () => {
    await renderNumberField({
      field: numberFieldMock,
      value: '',
      errors: [{ message: 'Invalid value' }],
      warnings: [],
      setFieldValue: vi.fn(),
    });

    expect(screen.getByText('Invalid value')).toBeInTheDocument();
  });

  it('disables input when field is disabled', async () => {
    await renderNumberField({
      field: { ...numberFieldMock, isDisabled: true },
      value: '',
      errors: [],
      warnings: [],
      setFieldValue: vi.fn(),
    });

    const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
    expect(inputElement).toBeDisabled();
  });

  describe('decimals typed with a dot or a comma', () => {
    it.each([
      ['36.4', 36.4],
      ['36,4', 36.4],
      ['36.', 36],
      ['36,', 36],
      ['-1,5', -1.5],
    ])('keeps "%s" as typed and sets the value %s', async (typed, expected) => {
      const user = userEvent.setup();
      const mockSetFieldValue = vi.fn();
      await renderNumberField({
        field: numberFieldMock,
        value: '',
        errors: [],
        warnings: [],
        setFieldValue: mockSetFieldValue,
      });

      const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
      expect(inputElement).toHaveAttribute('inputmode', 'decimal');
      await user.type(inputElement, typed);

      expect(inputElement.value).toBe(typed);
      expect(mockSetFieldValue).toHaveBeenLastCalledWith(expected);
    });

    it('ignores letters and a second decimal separator', async () => {
      const user = userEvent.setup();
      const mockSetFieldValue = vi.fn();
      await renderNumberField({
        field: numberFieldMock,
        value: '',
        errors: [],
        warnings: [],
        setFieldValue: mockSetFieldValue,
      });

      const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
      await user.type(inputElement, '7a0,5.2');

      expect(inputElement.value).toBe('70,52');
      expect(mockSetFieldValue).toHaveBeenLastCalledWith(70.52);
    });

    it('sets the value to null when the field is cleared', async () => {
      const user = userEvent.setup();
      const mockSetFieldValue = vi.fn();
      await renderNumberField({
        field: numberFieldMock,
        value: 65,
        errors: [],
        warnings: [],
        setFieldValue: mockSetFieldValue,
      });

      const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
      await user.clear(inputElement);

      expect(inputElement.value).toBe('');
      expect(mockSetFieldValue).toHaveBeenLastCalledWith(null);
    });

    it('shows a stored value', async () => {
      await renderNumberField({
        field: numberFieldMock,
        value: 70.5,
        errors: [],
        warnings: [],
        setFieldValue: vi.fn(),
      });

      expect((screen.getByLabelText('Weight(kg):') as HTMLInputElement).value).toBe('70.5');
    });
  });

  describe('in a locale that writes decimals with a comma', () => {
    let language: string;

    beforeEach(() => {
      language = window.i18next.language;
      window.i18next.language = 'fr';
    });

    afterEach(() => {
      window.i18next.language = language;
    });

    it('shows a stored value with a comma', async () => {
      await renderNumberField({
        field: numberFieldMock,
        value: 70.5,
        errors: [],
        warnings: [],
        setFieldValue: vi.fn(),
      });

      expect((screen.getByLabelText('Weight(kg):') as HTMLInputElement).value).toBe('70,5');
    });

    it('shows a value set from elsewhere, such as a calculated one, with a comma', async () => {
      const props = {
        field: numberFieldMock,
        value: undefined,
        errors: [],
        warnings: [],
        setFieldValue: vi.fn(),
      };
      const { rerender } = render(<NumberField {...props} />);

      rerender(<NumberField {...props} value={23.8} />);

      expect((screen.getByLabelText('Weight(kg):') as HTMLInputElement).value).toBe('23,8');
    });

    it('keeps a value typed with a dot as typed', async () => {
      const user = userEvent.setup();
      const TypedNumberField = () => {
        const [value, setValue] = useState<number | null>(null);
        return <NumberField field={numberFieldMock} value={value} errors={[]} warnings={[]} setFieldValue={setValue} />;
      };
      await act(() => render(<TypedNumberField />));

      const inputElement = screen.getByLabelText('Weight(kg):') as HTMLInputElement;
      await user.type(inputElement, '36.4');

      expect(inputElement.value).toBe('36.4');
    });

    it('shows the value with a comma in view mode', async () => {
      mockUseFormProviderContext.mockReturnValue({ ...mockProviderValues, sessionMode: 'view' });
      await renderNumberField({
        field: numberFieldMock,
        value: 70.5,
        errors: [],
        warnings: [],
        setFieldValue: vi.fn(),
      });

      expect(screen.getByText('70,5')).toBeInTheDocument();
      expect(screen.queryByText('70.5')).not.toBeInTheDocument();
    });
  });
});
