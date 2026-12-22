import { numberLabel } from '@/components/ExplorerShell';
import type { RepositoryHealth } from '@/types';

const metric = (value: number | null, unit = '') =>
    value === null ? 'Não disponível' : numberLabel(value) + unit;

export const healthMetrics = [
    {
        label: 'Criações / encerramentos encontrados (90 dias)',
        value: (h: RepositoryHealth) =>
            metric(h.opened) + ' / ' + metric(h.closed),
        context: (h: RepositoryHealth) =>
            `${metric(h.issuesObserved)} de ${metric(h.issuesTotal)} issues consultadas${h.issuesPartial ? ' · amostra parcial' : ''}`,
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
            `${metric(h.resolvedSample)} encerradas como concluídas${h.issuesPartial ? ' · amostra parcial' : ''}`,
    },
    {
        label: 'Sem resposta de outra conta não identificada como bot',
        value: (h: RepositoryHealth) => metric(h.noResponsePercent, '%'),
        context: (h: RepositoryHealth) =>
            `${metric(h.responseClassified)} classificadas · ${metric(h.responseUnknown)} inconclusivas${h.issuesPartial ? ' · amostra parcial' : ''}`,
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

export function RepositoryHealthPanel({
    health,
}: {
    health: RepositoryHealth;
}) {
    return (
        <section className="panel my-5" aria-labelledby="health-heading">
            <h2 id="health-heading">Saúde do repositório</h2>
            <p className="muted mt-2 text-sm">
                Métricas observadas · últimos {health.windowDays} dias (UTC),
                salvo intervalos entre releases. Coleta:{' '}
                <time dateTime={health.observedAt}>{health.observedAt}</time>.
            </p>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {healthMetrics.map((field, index) => (
                    <div
                        key={field.label}
                        className="border-t border-current/15 pt-3"
                    >
                        <dt className="muted text-xs">{field.label}</dt>
                        <dd className="mt-2 text-lg">
                            <HealthMetricValues
                                health={health}
                                metricIndex={index}
                            />
                        </dd>
                    </div>
                ))}
            </dl>
            <HealthMethodology />
        </section>
    );
}
