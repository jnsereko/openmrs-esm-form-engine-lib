import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type FormSection, type FormPage } from '../../../types';
import { isTrue } from '../../../utils/boolean-utils';
import { useTranslation } from 'react-i18next';
import { SectionRenderer } from '../section/section-renderer.component';
import { Waypoint } from 'react-waypoint';
import styles from './page.renderer.scss';
import { Accordion, AccordionItem } from '@carbon/react';
import { ChevronDownIcon, ChevronUpIcon } from '@openmrs/esm-framework';
import classNames from 'classnames';
import { pageObserver } from '../../sidebar/page-observer';
import { isSectionInitiallyExpanded, REVEAL_FIELD_EVENT } from '../../../utils/form-page-utils';

interface PageRendererProps {
  page: FormPage;
  isFormExpanded: boolean;
}

interface CollapsibleSectionContainerProps {
  section: FormSection;
  sectionIndex: number;
  visibleSections: FormSection[];
  isFormExpanded: boolean;
}

function PageRenderer({ page, isFormExpanded }: PageRendererProps) {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const visibleSections = useMemo(
    () =>
      page.sections.filter((section) => {
        const hasVisibleQuestions = section.questions.some((question) => !isTrue(question.isHidden));
        return !isTrue(section.isHidden) && hasVisibleQuestions;
      }),
    [page.sections],
  );

  const toggleCollapse = () => setIsCollapsed(!isCollapsed);

  useEffect(() => {
    setIsCollapsed(!isFormExpanded);

    return () => {
      pageObserver.removeInactivePage(page.id);
    };
  }, [isFormExpanded]);

  return (
    <div>
      <Waypoint
        key={page.id}
        onEnter={() => pageObserver.addActivePage(page.id)}
        onLeave={() => pageObserver.removeInactivePage(page.id)}
        topOffset="40%"
        bottomOffset="40%">
        <div id={page.id} className={styles.pageContent}>
          <div className={styles.pageHeader} onClick={toggleCollapse}>
            <p className={styles.pageTitle}>
              {t(page.label)}
              <span className={styles.collapseIconWrapper}>
                {isCollapsed ? (
                  <ChevronDownIcon className={styles.collapseIcon} aria-label="Expand" />
                ) : (
                  <ChevronUpIcon className={styles.collapseIcon} aria-label="Collapse" />
                )}
              </span>
            </p>
          </div>
          <div
            className={classNames({
              [styles.hiddenAccordion]: isCollapsed,
              [styles.accordionContainer]: !isCollapsed,
            })}>
            <Accordion>
              {visibleSections.map((section, index) => (
                <CollapsibleSectionContainer
                  key={`section-${section.label}`}
                  section={section}
                  sectionIndex={index}
                  visibleSections={visibleSections}
                  isFormExpanded={isFormExpanded}
                />
              ))}
            </Accordion>
          </div>
        </div>
      </Waypoint>
    </div>
  );
}

function CollapsibleSectionContainer({
  section,
  sectionIndex,
  visibleSections,
  isFormExpanded,
}: CollapsibleSectionContainerProps) {
  const { t } = useTranslation();
  const [isSectionOpen, setIsSectionOpen] = useState(() => isSectionInitiallyExpanded(section, isFormExpanded));
  const contentRef = useRef<HTMLDivElement>(null);
  const lastFormExpanded = useRef(isFormExpanded);

  // Only a change of the form-level toggle overrides the section's own state, so a section that starts
  // collapsed by its schema stays so until the toggle is used.
  useEffect(() => {
    if (lastFormExpanded.current !== isFormExpanded) {
      lastFormExpanded.current = isFormExpanded;
      setIsSectionOpen(isFormExpanded);
    }
  }, [isFormExpanded]);

  useEffect(() => {
    const openForField = (event: Event) => {
      const fieldId = (event as CustomEvent<{ fieldId: string }>).detail?.fieldId;
      const holdsField = Array.from(
        contentRef.current?.querySelectorAll<HTMLElement>('[data-form-field-id]') ?? [],
      ).some((element) => element.dataset.formFieldId === fieldId);
      if (holdsField) {
        flushSync(() => setIsSectionOpen(true));
      }
    };
    window.addEventListener(REVEAL_FIELD_EVENT, openForField);
    return () => window.removeEventListener(REVEAL_FIELD_EVENT, openForField);
  }, []);

  return (
    <AccordionItem
      title={t(section.label)}
      open={isSectionOpen}
      onHeadingClick={({ isOpen }) => setIsSectionOpen(isOpen)}
      className={classNames(styles.sectionContainer, {
        [styles.firstSection]: sectionIndex === 0,
        [styles.lastSection]: sectionIndex === visibleSections.length - 1,
      })}>
      <div className={styles.formSection} ref={contentRef}>
        <SectionRenderer section={section} />
      </div>
    </AccordionItem>
  );
}

export default PageRenderer;
