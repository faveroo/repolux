import { IssueTimeline, PullTimeline } from '@/components/ActivityTimeline';
import type { AnalysisSection } from '@/components/AnalysisTabs';
import { RadarCoverage } from '@/components/ContributionRadar';
import { numberLabel } from '@/components/ExplorerShell';
import { IssueCoverage } from '@/components/RepositoryHealth';
import { timelineScale } from '@/lib/activity-timeline';
import {
    barPercent,
    comparisonScale,
    hasNoObservedIssueEvents,
    observedNumber,
} from '@/lib/comparison-charts';
import type { ContributionRadar, RepositoryHealth } from '@/types';

export type ChartProject = {
    requested: string;
    status: 'available' | 'unavailable' | 'deferred';
    evidence: {
        health?: RepositoryHealth | null;
        radar?: ContributionRadar | null;
    } | null;
};

const palette = ['#79d7cc', '#f1bd76', '#c7b1fa'];

function color(index: number) {
    return palette[index % palette.length];
}

function valueLabel(value: unknown, unit = '') {
    const number = observedNumber(value);

    return number === null ? 'Não disponível' : numberLabel(number) + unit;
}

function ProjectLabel({
    project,
    index,
}: {
    project: ChartProject;
    index: number;
}) {
    return (
        <span className="comparison-project-label">
            <span
                aria-hidden="true"
                className="comparison-swatch"
                style={{ background: color(index) }}
            />
            <span>{project.requested}</span>
        </span>
    );
}

function Bar({
    value,
    maximum,
    tint,
    unit,
    label,
}: {
    value: unknown;
    maximum: number;
    tint: string;
    unit?: string;
    label?: string;
}) {
    const width = barPercent(value, maximum);

    return (
        <div className="comparison-bar">
            <div className="comparison-bar-value">
                {label && <span className="muted">{label}</span>}
                <strong>{valueLabel(value, unit)}</strong>
            </div>
            {width === null ? (
                <div aria-hidden="true" className="comparison-bar-missing" />
            ) : (
                <svg
                    aria-hidden="true"
                    className="comparison-bar-track"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                >
                    <rect width="100" height="8" rx="2" fill="var(--border)" />
                    <rect width={width} height="8" rx="2" fill={tint} />
                </svg>
            )}
        </div>
    );
}

function MetricChart({
    title,
    explanation,
    projects,
    value,
    coverage,
    unit,
    fixed,
}: {
    title: string;
    explanation: string;
    projects: ChartProject[];
    value: (project: ChartProject) => number | null | undefined;
    coverage: (project: ChartProject) => string;
    unit?: string;
    fixed?: number;
}) {
    const values = projects.map(value);
    const maximum = comparisonScale(values, fixed);
    const hasValue = values.some((item) => observedNumber(item) !== null);

    return (
        <section className="comparison-chart">
            <h3>{title}</h3>
            <p className="muted comparison-explanation">{explanation}</p>
            <ol className="comparison-chart-rows">
                {projects.map((project, index) => (
                    <li key={project.requested}>
                        <ProjectLabel project={project} index={index} />
                        <Bar
                            value={value(project)}
                            maximum={maximum}
                            tint={color(index)}
                            unit={unit}
                        />
                        <p className="comparison-context muted">
                            {coverage(project)}
                        </p>
                    </li>
                ))}
            </ol>
            {hasValue ? (
                <p className="comparison-axis muted">
                    <span>0{unit}</span>
                    <span>{valueLabel(maximum, unit)}</span>
                </p>
            ) : (
                <p className="muted comparison-context">
                    Sem valores para comparar.
                </p>
            )}
        </section>
    );
}

function health(project: ChartProject) {
    return project.evidence?.health;
}

function radar(project: ChartProject) {
    return project.evidence?.radar;
}

function ProjectIssueCoverage({ project }: { project: ChartProject }) {
    const evidence = health(project);

    return evidence ? (
        <IssueCoverage health={evidence} />
    ) : (
        <p className="muted text-xs">Cobertura indisponível.</p>
    );
}

function ProjectRadarCoverage({ project }: { project: ChartProject }) {
    const evidence = radar(project);

    return evidence ? (
        <RadarCoverage radar={evidence} />
    ) : (
        <p className="muted text-xs">Cobertura indisponível.</p>
    );
}

function issueChartContext(project: ChartProject) {
    const evidence = health(project);

    return hasNoObservedIssueEvents(evidence?.opened, evidence?.closed)
        ? 'Nenhuma criação ou finalização na janela entre as issues observadas.'
        : null;
}

function IssueChart({ projects }: { projects: ChartProject[] }) {
    const maximum = comparisonScale(
        projects.flatMap((project) => [
            health(project)?.opened,
            health(project)?.closed,
        ]),
    );

    return (
        <section className="comparison-chart comparison-chart-wide">
            <h3>Fluxo de issues nos últimos 90 dias</h3>
            <p className="muted comparison-explanation">
                Cada par usa a mesma escala. Issues consultadas não são
                necessariamente criações ou encerramentos encontrados nessa
                janela. Encerramentos incluem todos os motivos finais
                observados. O saldo observado não é a variação real do backlog.
            </p>
            <ol className="comparison-issue-groups">
                {projects.map((project, index) => (
                    <li key={project.requested}>
                        <ProjectLabel project={project} index={index} />
                        <Bar
                            value={health(project)?.opened}
                            maximum={maximum}
                            tint={color(index)}
                            label="Criações na janela"
                        />
                        <Bar
                            value={health(project)?.closed}
                            maximum={maximum}
                            tint={color(index)}
                            label="Encerramentos na janela"
                        />
                        {issueChartContext(project) && (
                            <p className="comparison-context muted">
                                {issueChartContext(project)}
                            </p>
                        )}
                        <ProjectIssueCoverage project={project} />
                    </li>
                ))}
            </ol>
            <p className="comparison-axis muted">
                <span>0 registros</span>
                <span>{valueLabel(maximum)} registros</span>
            </p>
        </section>
    );
}

function healthCoverage(
    project: ChartProject,
    metric: (h: RepositoryHealth) => string,
) {
    const evidence = health(project);

    return evidence ? metric(evidence) : 'Dados de saúde indisponíveis.';
}

function radarCoverage(
    project: ChartProject,
    metric: (r: ContributionRadar) => string,
) {
    const evidence = radar(project);

    return evidence
        ? metric(evidence) + (evidence.pullsPartial ? ' · amostra parcial' : '')
        : 'Dados de contribuição indisponíveis.';
}

export function ComparisonCharts({
    projects,
    healthRequested,
    radarRequested,
    section,
}: {
    projects: ChartProject[];
    healthRequested: boolean;
    radarRequested: boolean;
    section: AnalysisSection;
}) {
    if (
        (section !== 'issues' &&
            section !== 'pulls' &&
            section !== 'activity') ||
        (!healthRequested && !radarRequested) ||
        (section === 'activity' && !healthRequested) ||
        (section === 'pulls' && !radarRequested)
    ) {
        return null;
    }

    const issueMaximum = timelineScale(
        projects.map((project) => health(project)?.timeline),
        'issues',
    );
    const pullMaximum = timelineScale(
        projects.map((project) => radar(project)?.timeline),
        'pulls',
    );

    return (
        <section
            className="comparison-visuals"
            aria-label="Gráficos comparativos"
        >
            <div className="comparison-visual-header">
                <p className="eyebrow">VISÃO COMPARATIVA</p>
                <h3>
                    {section === 'issues'
                        ? 'Fluxo e respostas de issues'
                        : section === 'pulls'
                          ? 'Respostas e encerramentos de pull requests'
                          : 'Histórico observado do projeto'}
                </h3>
                <p className="muted comparison-explanation">
                    A cor identifica o projeto, não sua qualidade. O tamanho das
                    barras compara valores observados na mesma unidade; zero é
                    um valor, não sinônimo de indisponível.
                </p>
                <ul className="comparison-legend">
                    {projects.map((project, index) => (
                        <li key={project.requested}>
                            <ProjectLabel project={project} index={index} />
                            <span className="comparison-context muted">
                                {project.status === 'deferred'
                                    ? 'Consulta adiada'
                                    : project.status === 'unavailable'
                                      ? 'Não encontrado ou não público'
                                      : 'Dados públicos do GitHub'}
                            </span>
                            {(section === 'pulls'
                                ? radar(project)?.observedAt
                                : (health(project)?.observedAt ??
                                  radar(project)?.observedAt)) && (
                                <span className="comparison-context muted">
                                    Coleta:{' '}
                                    {section === 'pulls'
                                        ? radar(project)?.observedAt
                                        : (health(project)?.observedAt ??
                                          radar(project)?.observedAt)}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
            {section === 'issues' && healthRequested && (
                <div className="comparison-chart-grid">
                    <section className="comparison-chart comparison-chart-wide">
                        <h3>Fluxo de issues ao longo do tempo</h3>
                        {projects.map((project) => (
                            <IssueTimeline
                                key={project.requested}
                                health={health(project)}
                                maximum={issueMaximum}
                                title={project.requested}
                            />
                        ))}
                    </section>
                    <IssueChart projects={projects} />
                    <MetricChart
                        title="Tempo mediano até conclusão"
                        explanation="Somente issues encerradas como concluídas nos últimos 90 dias."
                        projects={projects}
                        value={(p) => health(p)?.resolutionMedianDays}
                        unit=" dias"
                        coverage={(p) =>
                            healthCoverage(
                                p,
                                (h) =>
                                    valueLabel(
                                        h.issuesRead === null
                                            ? null
                                            : h.resolvedSample,
                                    ) +
                                    ' concluídas na amostra' +
                                    (h.issuesPartial ? ' · parcial' : ''),
                            )
                        }
                    />
                    <MetricChart
                        title="Issues sem resposta observada"
                        explanation="Percentual das issues recentes classificáveis; exclui respostas inconclusivas."
                        projects={projects}
                        value={(p) => health(p)?.noResponsePercent}
                        unit="%"
                        fixed={100}
                        coverage={(p) =>
                            healthCoverage(
                                p,
                                (h) =>
                                    valueLabel(h.responseUnanswered) +
                                    ' sem resposta · ' +
                                    valueLabel(h.responseResponded) +
                                    ' com resposta · ' +
                                    valueLabel(
                                        h.issuesRead === null
                                            ? null
                                            : h.responseUnknown,
                                    ) +
                                    ' inconclusivas' +
                                    (h.issuesPartial ? ' · parcial' : ''),
                            )
                        }
                    />
                </div>
            )}
            {section === 'activity' && healthRequested && (
                <div className="comparison-chart-grid">
                    <MetricChart
                        title="Autores para 50% dos commits"
                        explanation="Concentração entre autores identificados na amostra recente da branch padrão."
                        projects={projects}
                        value={(p) => health(p)?.contributorsForHalf}
                        coverage={(p) =>
                            healthCoverage(
                                p,
                                (h) =>
                                    numberLabel(h.commitsIdentified) +
                                    ' de ' +
                                    valueLabel(h.commitsObserved) +
                                    ' commits identificados' +
                                    (h.commitsPartial ? ' · parcial' : ''),
                            )
                        }
                    />
                    <MetricChart
                        title="Intervalo mediano entre releases"
                        explanation="Releases estáveis publicadas; não limitado aos últimos 90 dias."
                        projects={projects}
                        value={(p) => health(p)?.releaseMedianDays}
                        unit=" dias"
                        coverage={(p) =>
                            healthCoverage(
                                p,
                                (h) =>
                                    numberLabel(h.releaseSample) +
                                    ' releases observadas' +
                                    (h.releasesPartial ? ' · parcial' : ''),
                            )
                        }
                    />
                </div>
            )}
            {section === 'pulls' && radarRequested && (
                <div className="comparison-chart-grid">
                    <section className="comparison-chart comparison-chart-wide">
                        <h3>Fluxo de pull requests ao longo do tempo</h3>
                        {projects.map((project) => (
                            <PullTimeline
                                key={project.requested}
                                radar={radar(project)}
                                maximum={pullMaximum}
                                title={project.requested}
                            />
                        ))}
                    </section>
                    <section className="comparison-chart comparison-chart-wide">
                        <h3>Quais PRs entraram na análise?</h3>
                        <p className="muted comparison-explanation">
                            A cobertura começa com PRs consultados de qualquer
                            idade. A análise de respostas usa os criados na
                            janela de 90 dias e com autor elegível; o total de
                            encerramentos é independente.
                        </p>
                        <ol className="comparison-issue-groups">
                            {projects.map((project, index) => (
                                <li key={project.requested}>
                                    <ProjectLabel
                                        project={project}
                                        index={index}
                                    />
                                    <ProjectRadarCoverage project={project} />
                                </li>
                            ))}
                        </ol>
                    </section>
                    <MetricChart
                        title="Mediana até primeira resposta de PR"
                        explanation="Primeira resposta observada de outra conta; PRs criados nos últimos 90 dias."
                        projects={projects}
                        value={(p) => radar(p)?.responseMedianHours}
                        unit=" h"
                        coverage={(p) =>
                            radarCoverage(
                                p,
                                (r) =>
                                    valueLabel(
                                        r.pullsObserved === null
                                            ? null
                                            : r.responded,
                                    ) +
                                    ' com resposta · ' +
                                    valueLabel(
                                        r.pullsObserved === null
                                            ? null
                                            : r.responseLimited,
                                    ) +
                                    ' com observação limitada',
                            )
                        }
                    />
                    <MetricChart
                        title="PRs mesclados entre encerrados"
                        explanation="PRs com autor elegível e encerramento nos últimos 90 dias."
                        projects={projects}
                        value={(p) => radar(p)?.acceptancePercent}
                        unit="%"
                        fixed={100}
                        coverage={(p) =>
                            radarCoverage(
                                p,
                                (r) =>
                                    valueLabel(r.merged) +
                                    ' mesclados de ' +
                                    valueLabel(r.finalizedRecent) +
                                    ' encerrados · ' +
                                    valueLabel(r.closedWithoutMerge) +
                                    ' encerrados sem merge',
                            )
                        }
                    />
                </div>
            )}
            {section === 'issues' && radarRequested && (
                <div className="comparison-chart-grid">
                    <MetricChart
                        title="Issues para começar"
                        explanation='Issues atualmente abertas com o rótulo literal "good first issue".'
                        projects={projects}
                        value={(p) => radar(p)?.starterTotal}
                        coverage={(p) =>
                            radar(p)
                                ? numberLabel(radar(p)?.starterIssues.length) +
                                  ' na lista observada' +
                                  (radar(p)?.starterPartial
                                      ? ' · lista parcial'
                                      : '')
                                : 'Dados indisponíveis.'
                        }
                    />
                </div>
            )}
        </section>
    );
}
