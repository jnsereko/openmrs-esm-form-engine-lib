import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormPage } from '../../../types';
import { type TFunction } from 'i18next';
import { revealInvalidFields } from '../../../provider/form-factory-helper';
import { buildField } from '../../../test-support';
import PageRenderer from './page.renderer.component';

vi.mock('../section/section-renderer.component', () => ({
  SectionRenderer: ({ section }: { section: { questions: Array<{ id: string }> } }) => (
    <div>
      {section.questions.map((question) => (
        <div key={question.id} data-form-field-id={question.id}>
          <input aria-label={question.id} />
        </div>
      ))}
    </div>
  ),
}));

const buildPage = (secondSectionExpanded?: string | boolean): FormPage =>
  ({
    id: 'page-1',
    label: 'Page',
    sections: [
      { label: 'First section', questions: [{ id: 'first', isHidden: false }] },
      {
        label: 'Second section',
        ...(secondSectionExpanded === undefined ? {} : { isExpanded: secondSectionExpanded }),
        questions: [{ id: 'second', isHidden: false }],
      },
    ],
  } as unknown as FormPage);

const heading = (name: string) => screen.getByRole('button', { name });
const isOpen = (name: string) => heading(name).getAttribute('aria-expanded') === 'true';

describe('PageRenderer section state (UVL-EMR #863)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens a section whose schema says isExpanded "false" collapsed, and the others open', () => {
    render(<PageRenderer page={buildPage('false')} isFormExpanded={true} />);

    expect(isOpen('First section')).toBe(true);
    expect(isOpen('Second section')).toBe(false);
  });

  it('opens a section collapsed when isExpanded is the boolean false', () => {
    render(<PageRenderer page={buildPage(false)} isFormExpanded={true} />);

    expect(isOpen('Second section')).toBe(false);
  });

  it('opens every section as before when none says false', () => {
    render(<PageRenderer page={buildPage(undefined)} isFormExpanded={true} />);
    expect(isOpen('First section')).toBe(true);
    expect(isOpen('Second section')).toBe(true);

    document.body.innerHTML = '';
    render(<PageRenderer page={buildPage('true')} isFormExpanded={true} />);
    expect(isOpen('Second section')).toBe(true);
  });

  it('keeps a form that starts collapsed collapsed', () => {
    render(<PageRenderer page={buildPage(undefined)} isFormExpanded={false} />);

    expect(isOpen('First section')).toBe(false);
    expect(isOpen('Second section')).toBe(false);
  });

  it('opens a collapsed section on click', async () => {
    const user = userEvent.setup();
    render(<PageRenderer page={buildPage('false')} isFormExpanded={true} />);

    await user.click(heading('Second section'));

    expect(isOpen('Second section')).toBe(true);
  });

  it('lets the form-level toggle close and open every section, the collapsed one included', () => {
    const { rerender } = render(<PageRenderer page={buildPage('false')} isFormExpanded={true} />);

    rerender(<PageRenderer page={buildPage('false')} isFormExpanded={false} />);
    expect(isOpen('First section')).toBe(false);
    expect(isOpen('Second section')).toBe(false);

    rerender(<PageRenderer page={buildPage('false')} isFormExpanded={true} />);
    expect(isOpen('First section')).toBe(true);
    expect(isOpen('Second section')).toBe(true);
  });

  it('opens a collapsed section holding the first invalid field when a save is blocked, and only that one', () => {
    const other = { label: 'Third section', isExpanded: 'false', questions: [{ id: 'third', isHidden: false }] };
    const page = buildPage('false');
    page.sections.push(other as unknown as FormPage['sections'][number]);
    render(<PageRenderer page={page} isFormExpanded={true} />);
    const scrollIntoView = vi.fn();
    (screen.getByLabelText('second').parentElement as HTMLElement).scrollIntoView = scrollIntoView;

    act(() => {
      revealInvalidFields(
        [buildField({ id: 'second', label: 'Second' })],
        ((key: string, fallback: string) => fallback ?? key) as unknown as TFunction,
      );
    });

    expect(isOpen('Second section')).toBe(true);
    expect(isOpen('Third section')).toBe(false);
    expect(scrollIntoView).toHaveBeenCalled();
  });
});
