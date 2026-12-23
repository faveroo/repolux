import { IssueTimeline } from '@/components/ActivityTimeline';
import { numberLabel } from '@/components/ExplorerShell';
import type { RepositoryHealth } from '@/types';

const metric = (value: number | null | undefined, unit = '') =>
    value == null ? 'Não disponível' : numberLabel(value) + unit;

export const healthMetrics = [
    {
        label: 'Issues criadas nos últimos 90 dias',
        value: (h: RepositoryHealth) => metric(h.opened),
        context: (h: RepositoryHealth) =>
            `${metric(h.issuesRead)} issues consultadas de ${metric(h.issuesTotal)} no total${h.issuesPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Saldo de issues observadas',
        value: (h: RepositoryHealth) =>
            h.net !== null && h.net > 0 ? '+' + metric(h.net) : metric(h.net),
        context: (h: RepositoryHealth) =>
            h.issuesPartial
                ? 'Parcial · criações menos encerramentos; não é o backlog'
                : 'Criações menos encerramentos; não é o backlog',
    },
    {
        label: 'Mediana até conclusão',
        value: (h: RepositoryHealth) => metric(h.resolutionMedianDays, ' dias'),
        context: (h: RepositoryHealth) =>
            h.issuesRead === null
                ? 'Observação indisponível'
                : `${metric(h.resolvedSample)} encerradas como concluídas${h.issuesPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Sem resposta de outra conta não identificada como bot',
        value: (h: RepositoryHealth) => metric(h.noResponsePercent, '%'),
        context: (h: RepositoryHealth) =>
            h.issuesRead === null
                ? 'Observação indisponível'
                : `${metric(h.responseUnanswered)} sem resposta, ${metric(h.responseResponded)} com resposta, ${metric(h.responseUnknown)} inconclusivas${h.issuesPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Autores para 50% dos commits identificados',
        value: (h: RepositoryHealth) => metric(h.contributorsForHalf),
        context: (h: RepositoryHealth) =>
            `${metric(h.commitsIdentified)} de ${metric(h.commitsObserved)} commits recentes identificados${h.commitsPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Mediana entre releases estáveis',
        value: (h: RepositoryHealth) => metric(h.releaseMedianDays, ' dias'),
        context: (h: RepositoryHealth) =>
            `${metric(h.releaseSample)} releases observadas${h.releasesPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Issues encerradas nos últimos 90 dias',
        value: (h: RepositoryHealth) => metric(h.closed),
        context: () =>
            'Todos os motivos finais observados; criações podem ser anteriores à janela.',
    },
];

export function HealthMethodology() {
    return (
        <details className="muted mt-4 text-sm">
            <summary className="cursor-pointer font-medium">
                Como calculamos estes indicadores?
            </summary>
            <div className="mt-2 space-y-2">
                <p>
                    Fonte: API pública do GitHub. Janela exata de 90 dias em
                    UTC. Observamos até 30 issues ordenadas por última
                    atualização, 5 comentários por issue, 50 commits da branch
                    padrão e 10 releases. Os resultados limitados são amostras,
                    não estimativas de toda a atividade.
                </p>
                <p>
                    Encerramento é o estado atual registrado, não um histórico
                    de eventos; issues reabertas não contam como encerradas. A
                    mediana de conclusão inclui apenas encerramentos como
                    concluído. Issues recentes podem ter tido pouco tempo para
                    receber resposta. Excluímos comentários do autor e bots
                    identificados; comentários incompletos sem resposta
                    comprovada ficam inconclusivos.
                </p>
                <p>
                    A concentração usa somente commits associados a contas
                    identificadas, sem divulgar identidades; não mede
                    conhecimento do código. Releases consideram as publicadas
                    não preliminares, entre as 10 observadas mais recentes por
                    criação. Dados indisponíveis não significam zero.
                </p>
                <p>
                    Referência de metodologia:{' '}
                    <a
                        className="underline"
                        href="https://www.chaoss.community/kb/metrics-model-starter-project-health/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        CHAOSS
                    </a>
                    . Nenhum indicador certifica qualidade ou segurança.
                </p>
            </div>
        </details>
    );
}

export function HealthMetricValues({
    health,
    metricIndex,
}: {
    health: RepositoryHealth | null | undefined;
    metricIndex: number;
}) {
    if (!health) {
        return 'Não disponível';
    }

    const field = healthMetrics[metricIndex];

    return (
        <>
            <strong>{field.value(health)}</strong>
            <p className="muted mt-1 text-xs">{field.context(health)}</p>
        </>
    );
}

export function IssueCoverage({ health }: { health: RepositoryHealth }) {
    const rows = [
        ['Issues consultadas (qualquer idade)', health.issuesRead],
        ['Criadas nos últimos 90 dias', health.issuesCreatedRecent],
        ['Criadas antes da janela', health.issuesCreatedOlder],
        ['Registros inválidos na amostra', health.issuesInvalid],
        ['Com resposta observada de outra conta', health.responseResponded],
        [
            'Sem resposta observada (consulta completa)',
            health.responseUnanswered,
        ],
        [
            'Resposta inconclusiva',
            health.issuesRead === null ? null : health.responseUnknown,
        ],
    ] as const;

    return (
        <div className="analysis-coverage">
            <p className="muted text-xs">
                Cobertura: {metric(health.issuesRead)} consultadas de{' '}
                {metric(health.issuesTotal)} registradas no GitHub{' '}
                {health.issuesPartial ? ' · amostra parcial' : ''}.
            </p>
            <dl className="coverage-list">
                {rows.map(([label, value]) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>{metric(value)}</dd>
                    </div>
                ))}
            </dl>
            <p className="muted text-xs">
                Respostas referem-se apenas às issues criadas na janela.
                Encerramentos recentes podem corresponder a issues mais antigas;
                não são uma partição das criações.
            </p>
        </div>
    );
}

export function RepositoryHealthPanel({
    health,
    section,
    sourceUrl,
}: {
    health: RepositoryHealth;
    section: 'issues' | 'activity';
    sourceUrl: string;
}) {
    const selectedIndices = section === 'issues' ? [0, 6, 1, 2, 3] : [4, 5];

    return (
        <section className="panel my-5" aria-labelledby="health-heading">
            <h2 id="health-heading">
                {section === 'issues'
                    ? 'Saúde das issues'
                    : 'Atividade e releases'}
            </h2>
            <p className="muted mt-2 text-sm">
                Métricas observadas · últimos {health.windowDays} dias (UTC),
                salvo intervalos entre releases. Coleta:{' '}
                <time dateTime={health.observedAt}>{health.observedAt}</time>.
            </p>
            {section === 'issues' && (
                <>
                    <IssueCoverage health={health} />
                    <IssueTimeline health={health} />
                </>
            )}
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {selectedIndices.map((index) => (
                    <div
                        key={healthMetrics[index].label}
                        className="border-t border-current/15 pt-3"
                    >
                        <dt className="muted text-xs">
                            {healthMetrics[index].label}
                        </dt>
                        <dd className="mt-2 text-lg">
                            <HealthMetricValues
                                health={health}
                                metricIndex={index}
                            />
                        </dd>
                    </div>
                ))}
            </dl>
            <div className="mt-4 text-sm">
                <a
                    className="underline"
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {section === 'issues'
                        ? 'Ver issues no GitHub'
                        : 'Ver releases no GitHub'}
                </a>
            </div>
            <HealthMethodology />
        </section>
    );
}
