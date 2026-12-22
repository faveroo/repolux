import { numberLabel } from '@/components/ExplorerShell';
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
    const maximum = comparisonScale(projects.map(value), fixed);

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
            <p className="comparison-axis muted">
                <span>0{unit}</span>
                <span>{valueLabel(maximum, unit)}</span>
            </p>
        </section>
    );
}

function health(project: ChartProject) {
    return project.evidence?.health;
}

function radar(project: ChartProject) {
    return project.evidence?.radar;
}

function issueContext(project: ChartProject) {
    const evidence = health(project);

    if (!evidence || evidence.issuesObserved === null) {
        return 'Cobertura de issues indisponível.';
    }

    const coverage =
        evidence.issuesTotal === null
            ? numberLabel(evidence.issuesObserved) + ' issues consultadas'
            : numberLabel(evidence.issuesObserved) +
              ' de ' +
              numberLabel(evidence.issuesTotal) +
              ' issues consultadas';

    return (
        coverage +
        (evidence.issuesPartial ? ' · amostra parcial' : '') +
        '. Inclui registros de qualquer idade.'
    );
}

function issueChartContext(project: ChartProject) {
    const evidence = health(project);

    if (hasNoObservedIssueEvents(evidence?.opened, evidence?.closed)) {
        return (
            issueContext(project) +
            ' Nenhuma abertura ou finalização na janela entre as issues observadas.'
        );
    }

    return issueContext(project);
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
                observados; O saldo observado não é a variação real do backlog.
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
                        <p className="comparison-context muted">
                            {issueChartContext(project)}
                        </p>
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
}: {
    projects: ChartProject[];
    healthRequested: boolean;
    radarRequested: boolean;
}) {
    if (!healthRequested && !radarRequested) {
        return null;
    }

    return (
        <section
            className="comparison-visuals"
            aria-label="Gráficos comparativos"
        >
            <div className="comparison-visual-header">
                <p className="eyebrow">VISÃO COMPARATIVA</p>
                <h3>O que os dados mostram</h3>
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
                        </li>
                    ))}
                </ul>
            </div>
            {healthRequested && (
                <div className="comparison-chart-grid">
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
                                    numberLabel(h.resolvedSample) +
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
                                    numberLabel(h.responseClassified) +
                                    ' issues classificadas (com ou sem resposta) · ' +
                                    numberLabel(h.responseUnknown) +
                                    ' inconclusivas' +
                                    (h.issuesPartial ? ' · parcial' : ''),
                            )
                        }
                    />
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
            {radarRequested && (
                <div className="comparison-chart-grid">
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
                                    numberLabel(r.responded) +
                                    ' com resposta · ' +
                                    numberLabel(r.responseLimited) +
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
                                    ' mesclados · ' +
                                    valueLabel(r.closedWithoutMerge) +
                                    ' encerrados sem merge',
                            )
                        }
                    />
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
