import { useId } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { nextAnalysisIndex } from '@/lib/analysis-tabs';

const sections = [
    { id: 'overview', label: 'Visão geral' },
    { id: 'issues', label: 'Issues' },
    { id: 'pulls', label: 'Pull requests' },
    { id: 'activity', label: 'Atividade e releases' },
    { id: 'adoption', label: 'Adoção' },
] as const;

export type AnalysisSection = (typeof sections)[number]['id'];

export function initialAnalysisSection(
    health: boolean,
    radar: boolean,
): AnalysisSection {
    return radar && !health ? 'pulls' : health ? 'issues' : 'overview';
}

export function AnalysisTabs({
    active,
    onSelect,
    children,
}: {
    active: AnalysisSection;
    onSelect: (section: AnalysisSection) => void;
    children: ReactNode;
}) {
    const id = useId();

    function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const next = nextAnalysisIndex(event.key, index, sections.length);

        if (next === null) {
            return;
        }

        event.preventDefault();
        onSelect(sections[next].id);
        event.currentTarget.parentElement
            ?.querySelectorAll('button')
            [next]?.focus();
    }

    return (
        <div className="analysis-sections">
            <div
                className="analysis-tablist"
                role="tablist"
                aria-label="Seções da análise"
                aria-orientation="horizontal"
            >
                {sections.map(({ id: section, label }, index) => (
                    <button
                        key={section}
                        type="button"
                        role="tab"
                        className="analysis-tab"
                        id={id + '-tab-' + section}
                        aria-selected={active === section}
                        aria-controls={id + '-panel-' + section}
                        tabIndex={active === section ? 0 : -1}
                        onClick={() => onSelect(section)}
                        onKeyDown={(event) => keyDown(event, index)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {sections.map(({ id: section }) => (
                <section
                    key={section}
                    role="tabpanel"
                    id={id + '-panel-' + section}
                    aria-labelledby={id + '-tab-' + section}
                    hidden={active !== section}
                    tabIndex={active === section ? 0 : -1}
                >
                    {active === section && children}
                </section>
            ))}
        </div>
    );
}
