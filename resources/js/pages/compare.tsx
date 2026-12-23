import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { AdoptionBrief } from '@/components/AdoptionBrief';
import {
    AnalysisTabs,
    initialAnalysisSection,
} from '@/components/AnalysisTabs';
import type { AnalysisSection } from '@/components/AnalysisTabs';
import { ComparisonCharts } from '@/components/ComparisonCharts';
import {
    RadarCoverage,
    RadarMethodology,
    RadarMetricValues,
    StarterIssuesPanel,
    radarMetrics,
} from '@/components/ContributionRadar';
import { ExplorerShell, numberLabel } from '@/components/ExplorerShell';
import {
    HealthMethodology,
    HealthMetricValues,
    healthMetrics,
} from '@/components/RepositoryHealth';
import { decodeAdoptionPolicy, illustrativePolicy } from '@/lib/adoption-brief';
import type { AdoptionPolicy } from '@/lib/adoption-brief';
import type { ContributionRadar, RepositoryHealth } from '@/types';

type Evidence = {
    radar?: ContributionRadar | null;
    health?: RepositoryHealth | null;
    stars: number | null;
    forks: number | null;
    openIssues: number | null;
    pushedAt: string | null;
    observedAt: string | null;
    archived: boolean | null;
    fork: boolean | null;
    license: string | null;
    latestRelease: { tag: string | null; publishedAt: string | null };
    languages: Record<string, number> | null;
};

type Result = {
    requested: string;
    status: 'available' | 'unavailable' | 'deferred';
    evidence: Evidence | null;
};

type Props = {
    requested: string[];
    results: Result[];
    inputError: string | null;
    radarRequested?: boolean;
    healthRequested?: boolean;
};

function date(value: string | null, withTime = false) {
    if (!value) {
        return 'Não informado';
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return 'Não informado';
    }

    return (
        new Intl.DateTimeFormat('pt-BR', {
            dateStyle: 'medium',
            ...(withTime ? { timeStyle: 'short' as const } : {}),
            timeZone: 'UTC',
        }).format(parsed) + (withTime ? ' UTC' : '')
    );
}

function source(path: string, suffix = '') {
    return (
        'https://github.com/' +
        path.split('/').map(encodeURIComponent).join('/') +
        suffix
    );
}

function yesNo(value: boolean | null) {
    return value === null ? 'Não informado' : value ? 'Sim' : 'Não';
}

const fields: { label: string; render: (e: Evidence) => ReactNode }[] = [
    { label: 'Último push registrado', render: (e) => date(e.pushedAt) },
    {
        label: 'Última release publicada',
        render: (e) =>
            e.latestRelease.tag ? (
                <>
                    {e.latestRelease.tag}
                    <br />
                    <span className="muted">
                        {date(e.latestRelease.publishedAt)}
                    </span>
                </>
            ) : (
                'Não informada'
            ),
    },
    {
        label: 'Licença declarada',
        render: (e) =>
            e.license === 'NOASSERTION' || !e.license
                ? 'Não informada'
                : e.license,
    },
    { label: 'Arquivado', render: (e) => yesNo(e.archived) },
    { label: 'Fork', render: (e) => yesNo(e.fork) },
    {
        label: 'Estrelas',
        render: (e) =>
            e.stars === null ? 'Não informado' : numberLabel(e.stars),
    },
    {
        label: 'Forks',
        render: (e) =>
            e.forks === null ? 'Não informado' : numberLabel(e.forks),
    },
    {
        label: 'Issues abertas agora',
        render: (e) =>
            e.openIssues === null ? 'Não informado' : numberLabel(e.openIssues),
    },
    {
        label: 'Linguagens (% dos bytes reportados)',
        render: (e) =>
            e.languages && Object.keys(e.languages).length > 0 ? (
                <ul className="space-y-1">
                    {Object.entries(e.languages).map(([language, percent]) => (
                        <li key={language}>
                            {language}: {numberLabel(percent)}%
                        </li>
                    ))}
                </ul>
            ) : (
                'Não informado'
            ),
    },
    { label: 'Dados coletados em', render: (e) => date(e.observedAt, true) },
];

export default function Compare({
    requested,
    results,
    inputError,
    radarRequested = false,
    healthRequested = false,
}: Props) {
    const [section, setSection] = useState<AnalysisSection>(() =>
        typeof window !== 'undefined' &&
        decodeAdoptionPolicy(window.location.hash)
            ? 'adoption'
            : initialAnalysisSection(healthRequested, radarRequested),
    );
    const [policy, setPolicy] = useState<AdoptionPolicy>(
        () =>
            (typeof window !== 'undefined' &&
                decodeAdoptionPolicy(window.location.hash)) ||
            illustrativePolicy,
    );
    const [includeRadar, setIncludeRadar] = useState(radarRequested);
    const [includeHealth, setIncludeHealth] = useState(healthRequested);
    const [inputs, setInputs] = useState(() =>
        [0, 1, 2].map((index) => requested[index] ?? ''),
    );
    const [processing, setProcessing] = useState(false);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const repos = inputs.map((value) => value.trim()).filter(Boolean);

        if (section === 'overview' && (includeHealth || includeRadar)) {
            setSection(initialAnalysisSection(includeHealth, includeRadar));
        }

        router.get(
            '/compare',
            {
                repos,
                ...(includeHealth ? { health: '1' } : {}),
                ...(includeRadar ? { radar: '1' } : {}),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }

    function loadAnalysis(kind: 'health' | 'radar') {
        const nextHealth = healthRequested || kind === 'health';
        const nextRadar = radarRequested || kind === 'radar';
        setIncludeHealth(nextHealth);
        setIncludeRadar(nextRadar);
        router.get(
            '/compare',
            {
                repos: requested,
                ...(nextHealth ? { health: '1' } : {}),
                ...(nextRadar ? { radar: '1' } : {}),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }

    const baseRows = fields.filter((field) => {
        if (field.label === 'Dados coletados em') {
            return true;
        }

        if (section === 'issues') {
            return field.label === 'Issues abertas agora';
        }

        if (section === 'activity') {
            return [
                'Último push registrado',
                'Última release publicada',
            ].includes(field.label);
        }

        return (
            section === 'overview' &&
            ![
                'Issues abertas agora',
                'Último push registrado',
                'Última release publicada',
            ].includes(field.label)
        );
    });
    const healthIndexes =
        section === 'issues'
            ? [0, 6, 1, 2, 3]
            : section === 'activity'
              ? [4, 5]
              : [];
    const radarIndexes =
        section === 'pulls' ? [0, 1, 2] : section === 'issues' ? [3] : [];
    const rows = [
        ...(healthRequested
            ? healthIndexes.map((metricIndex) => ({
                  label: healthMetrics[metricIndex].label,
                  render: (e: Evidence) => (
                      <HealthMetricValues
                          health={e.health}
                          metricIndex={metricIndex}
                      />
                  ),
              }))
            : []),
        ...(radarRequested
            ? radarIndexes.map((metricIndex) => ({
                  label: radarMetrics[metricIndex].label,
                  render: (e: Evidence) => (
                      <RadarMetricValues
                          radar={e.radar}
                          metricIndex={metricIndex}
                      />
                  ),
              }))
            : []),
        ...(radarRequested && section === 'pulls'
            ? [
                  {
                      label: 'Cobertura de PRs',
                      render: (e: Evidence) =>
                          e.radar ? (
                              <RadarCoverage radar={e.radar} />
                          ) : (
                              'Não disponível'
                          ),
                  },
              ]
            : []),
        ...baseRows,
    ];
    const sources =
        section === 'issues'
            ? [
                  { path: '/issues', label: 'Issues no GitHub' },
                  ...(radarRequested
                      ? [
                            {
                                path: '/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22',
                                label: 'Issues para começar',
                            },
                        ]
                      : []),
              ]
            : section === 'pulls'
              ? [{ path: '/pulls', label: 'Pull requests no GitHub' }]
              : section === 'activity'
                ? [
                      { path: '/commits', label: 'Commits no GitHub' },
                      { path: '/releases', label: 'Releases no GitHub' },
                  ]
                : [{ path: '', label: 'Projeto no GitHub' }];

    return (
        <ExplorerShell>
            <Head title="Comparar repositórios · Repolux" />
            <header className="section-heading">
                <div>
                    <p className="eyebrow">EVIDÊNCIAS PÚBLICAS</p>
                    <h1 className="text-3xl font-semibold">
                        Comparar repositórios
                    </h1>
                    <p className="muted">
                        Compare até três projetos, inclusive do mesmo
                        proprietário. Sem notas ou rankings artificiais.
                    </p>
                </div>
            </header>
            <form onSubmit={submit} className="panel">
                <div className="grid gap-4 md:grid-cols-3">
                    {inputs.map((value, index) => (
                        <div key={index}>
                            <label htmlFor={'repo-' + index}>
                                Repositório {index + 1}
                                {index === 2 ? ' (opcional)' : ''}
                            </label>
                            <div className="search-input">
                                <input
                                    id={'repo-' + index}
                                    value={value}
                                    maxLength={140}
                                    required={index < 2}
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    placeholder="organização/projeto"
                                    onChange={(event) =>
                                        setInputs((previous) =>
                                            previous.map((input, i) =>
                                                i === index
                                                    ? event.target.value
                                                    : input,
                                            ),
                                        )
                                    }
                                />
                            </div>
                        </div>
                    ))}
                </div>
                <label className="mt-4 flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={includeHealth}
                        onChange={(event) =>
                            setIncludeHealth(event.target.checked)
                        }
                    />
                    Incluir análise de saúde (consulta ampliada)
                </label>
                <label className="mt-4 flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={includeRadar}
                        onChange={(event) =>
                            setIncludeRadar(event.target.checked)
                        }
                    />
                    Incluir radar de contribuição (consulta ampliada)
                </label>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                        className="primary"
                        type="submit"
                        disabled={processing}
                    >
                        {processing ? 'Consultando…' : 'Comparar'}
                    </button>
                    <span className="muted text-sm">
                        Formato: proprietário/repositório. Apenas dados
                        públicos.
                    </span>
                </div>
                {inputError && (
                    <p role="alert" className="error-text mt-3">
                        {inputError}
                    </p>
                )}
            </form>
            <div aria-live="polite" aria-busy={processing} className="mt-6">
                {processing && (
                    <p className="muted mb-4" role="status">
                        Atualizando resultados…
                    </p>
                )}
                {results.length > 0 ? (
                    <>
                        <h2 className="text-xl font-semibold">
                            Resultado da comparação
                        </h2>
                        <p className="muted mt-2 mb-4 text-sm">
                            Métricas são um recorte dos dados do GitHub, podem
                            estar em cache e não medem qualidade ou segurança.
                            Horários em UTC.
                        </p>
                        {results.some((item) => item.status === 'deferred') && (
                            <p role="status" className="panel mb-4">
                                Serviço temporariamente indisponível ou com
                                limite de consultas. Tente mais tarde.
                            </p>
                        )}
                        <AnalysisTabs active={section} onSelect={setSection}>
                            {section === 'adoption' ? (
                                <AdoptionBrief
                                    subjects={results.map((item) => ({
                                        path: item.requested,
                                        status: item.status,
                                        evidence: item.evidence,
                                    }))}
                                    policy={policy}
                                    onChange={setPolicy}
                                    kind="compare"
                                    healthRequested={healthRequested}
                                    radarRequested={radarRequested}
                                    processing={processing}
                                    onLoadHealth={() => loadAnalysis('health')}
                                />
                            ) : (
                                <>
                                    {section === 'overview' && (
                                        <p className="muted my-4 text-sm">
                                            Metadados gerais dos projetos.
                                            Escolha uma aba para analisar
                                            issues, pull requests ou atividade
                                            ou preparar um parecer de adoção.
                                        </p>
                                    )}
                                    {(section === 'issues' ||
                                        section === 'activity') &&
                                        !healthRequested && (
                                            <section className="panel my-5">
                                                <h3>
                                                    Consulta ampliada de saúde
                                                </h3>
                                                <p className="muted mt-2 mb-3 text-sm">
                                                    Carregue criações,
                                                    encerramentos e respostas de
                                                    issues, concentração de
                                                    commits e releases. Nenhuma
                                                    análise ampliada ocorre até
                                                    você solicitar.
                                                </p>
                                                <button
                                                    type="button"
                                                    className="secondary"
                                                    disabled={processing}
                                                    onClick={() =>
                                                        loadAnalysis('health')
                                                    }
                                                >
                                                    {processing
                                                        ? 'Consultando…'
                                                        : 'Carregar análise de saúde'}
                                                </button>
                                            </section>
                                        )}
                                    {section === 'pulls' && !radarRequested && (
                                        <section className="panel my-5">
                                            <h3>Pull requests e respostas</h3>
                                            <p className="muted mt-2 mb-3 text-sm">
                                                Carregue métricas de PRs,
                                                respostas de outras contas,
                                                encerramentos e issues para
                                                começar.
                                            </p>
                                            <button
                                                type="button"
                                                className="secondary"
                                                disabled={processing}
                                                onClick={() =>
                                                    loadAnalysis('radar')
                                                }
                                            >
                                                {processing
                                                    ? 'Consultando…'
                                                    : 'Carregar análise de pull requests'}
                                            </button>
                                        </section>
                                    )}
                                    {section === 'issues' &&
                                        !radarRequested && (
                                            <section className="panel my-5">
                                                <h3>Issues para começar</h3>
                                                <p className="muted mt-2 mb-3 text-sm">
                                                    Carregue issues abertas com
                                                    rótulo good first issue.
                                                    Esta consulta também obtém
                                                    métricas de pull requests.
                                                </p>
                                                <button
                                                    type="button"
                                                    className="secondary"
                                                    disabled={processing}
                                                    onClick={() =>
                                                        loadAnalysis('radar')
                                                    }
                                                >
                                                    {processing
                                                        ? 'Consultando…'
                                                        : 'Carregar issues para começar'}
                                                </button>
                                            </section>
                                        )}
                                    <ComparisonCharts
                                        projects={results}
                                        healthRequested={healthRequested}
                                        radarRequested={radarRequested}
                                        section={section}
                                    />
                                    {section === 'issues' &&
                                        radarRequested &&
                                        results.some(
                                            (item) => item.evidence?.radar,
                                        ) && (
                                            <section
                                                className="adoption-projects"
                                                aria-label="Issues para começar por repositório"
                                            >
                                                {results.map((item) =>
                                                    item.evidence?.radar ? (
                                                        <div
                                                            key={item.requested}
                                                        >
                                                            <h3 className="mt-4 break-all">
                                                                {item.requested}
                                                            </h3>
                                                            <StarterIssuesPanel
                                                                radar={
                                                                    item
                                                                        .evidence
                                                                        .radar
                                                                }
                                                                repoUrl={source(
                                                                    item.requested,
                                                                )}
                                                            />
                                                        </div>
                                                    ) : null,
                                                )}
                                            </section>
                                        )}
                                    <details
                                        className="comparison-details"
                                        open={
                                            section === 'overview'
                                                ? true
                                                : undefined
                                        }
                                    >
                                        <summary>
                                            Dados detalhados e fontes
                                        </summary>
                                        <div
                                            className="panel overflow-x-auto"
                                            tabIndex={0}
                                            role="region"
                                            aria-label="Tabela de comparação de repositórios"
                                        >
                                            <table className="w-full min-w-[34rem] table-fixed text-left text-sm">
                                                <caption className="sr-only">
                                                    Comparação lado a lado de
                                                    evidências públicas do
                                                    GitHub
                                                </caption>
                                                <thead>
                                                    <tr>
                                                        <th
                                                            scope="col"
                                                            className="w-36 p-3"
                                                        >
                                                            Evidência
                                                        </th>
                                                        {results.map((item) => (
                                                            <th
                                                                scope="col"
                                                                className="p-3 align-top break-all"
                                                                key={
                                                                    item.requested
                                                                }
                                                            >
                                                                {item.evidence ? (
                                                                    <a
                                                                        className="underline underline-offset-4"
                                                                        href={source(
                                                                            item.requested,
                                                                        )}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                    >
                                                                        {
                                                                            item.requested
                                                                        }
                                                                    </a>
                                                                ) : (
                                                                    item.requested
                                                                )}
                                                                <p className="muted mt-1 font-normal">
                                                                    {item.status ===
                                                                    'unavailable'
                                                                        ? 'Não encontrado ou não público'
                                                                        : item.status ===
                                                                            'deferred'
                                                                          ? 'Consulta adiada'
                                                                          : 'Fonte: GitHub'}
                                                                </p>
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {rows.map((field) => (
                                                        <tr
                                                            key={field.label}
                                                            className="border-t border-current/15"
                                                        >
                                                            <th
                                                                scope="row"
                                                                className="muted p-3 align-top font-medium"
                                                            >
                                                                {field.label}
                                                            </th>
                                                            {results.map(
                                                                (item) => (
                                                                    <td
                                                                        key={
                                                                            item.requested
                                                                        }
                                                                        className="p-3 align-top break-words"
                                                                    >
                                                                        {item.evidence
                                                                            ? field.render(
                                                                                  item.evidence,
                                                                              )
                                                                            : 'Não disponível'}
                                                                    </td>
                                                                ),
                                                            )}
                                                        </tr>
                                                    ))}
                                                    <tr className="border-t border-current/15">
                                                        <th
                                                            scope="row"
                                                            className="muted p-3"
                                                        >
                                                            Verificar fonte
                                                        </th>
                                                        {results.map((item) => (
                                                            <td
                                                                key={
                                                                    item.requested
                                                                }
                                                                className="p-3 align-top"
                                                            >
                                                                {item.evidence ? (
                                                                    <ul className="space-y-2">
                                                                        {sources.map(
                                                                            ({
                                                                                path,
                                                                                label,
                                                                            }) => (
                                                                                <li
                                                                                    key={
                                                                                        path
                                                                                    }
                                                                                >
                                                                                    <a
                                                                                        className="underline"
                                                                                        href={source(
                                                                                            item.requested,
                                                                                            path,
                                                                                        )}
                                                                                        target="_blank"
                                                                                        rel="noopener noreferrer"
                                                                                    >
                                                                                        {
                                                                                            label
                                                                                        }
                                                                                    </a>
                                                                                </li>
                                                                            ),
                                                                        )}
                                                                    </ul>
                                                                ) : (
                                                                    'Não disponível'
                                                                )}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </details>
                                    {radarRequested && section === 'pulls' && (
                                        <RadarMethodology />
                                    )}
                                    {healthRequested &&
                                        (section === 'issues' ||
                                            section === 'activity') && (
                                            <HealthMethodology />
                                        )}
                                    <p className="muted mt-4 text-sm">
                                        Dados públicos, não classificação de
                                        qualidade ou segurança.
                                    </p>
                                </>
                            )}
                        </AnalysisTabs>
                    </>
                ) : (
                    !inputError && (
                        <div className="panel empty">
                            <p>
                                Informe dois projetos para visualizar o
                                comparativo. Você pode compartilhar a URL
                                resultante; os valores serão consultados
                                novamente ou reutilizados do cache.
                            </p>
                        </div>
                    )
                )}
            </div>
        </ExplorerShell>
    );
}
