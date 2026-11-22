import { type FormExpanded, type FormSection } from '../types';
import { isTrue } from './boolean-utils';

export function isSectionExpanded(section: FormSection, isFormExpanded: FormExpanded): FormExpanded {
  if (isFormExpanded !== undefined) {
    return isFormExpanded;
  }

  if (section?.isExpanded !== undefined && section?.isExpanded !== null) {
    return isTrue(section.isExpanded);
  }
  return true;
}

/**
 * Whether a section starts open: collapsed when the schema sets its `isExpanded` explicitly to false
 * (boolean or the string "false"), otherwise as the form-level state says. The form-level collapse
 * toggle still drives the section afterwards (UVL-EMR #863).
 */
export function isSectionInitiallyExpanded(section: FormSection, isFormExpanded: boolean): boolean {
  if (section?.isExpanded !== undefined && section?.isExpanded !== null && !isTrue(section.isExpanded)) {
    return false;
  }
  return isFormExpanded;
}

/**
 * Window event sent before the first invalid field is scrolled to: the section holding the field
 * opens itself, since a field in a collapsed section cannot be scrolled to or focused (UVL-EMR #863).
 */
export const REVEAL_FIELD_EVENT = 'openmrs:form-reveal-field';
