import { PullTimeline } from '@/components/ActivityTimeline';
import { numberLabel } from '@/components/ExplorerShell';
import type { ContributionRadar } from '@/types';

const metric = (value: number | null | undefined, unit = '') =>
    value == null ? 'Não disponível' : numberLabel(value) + unit;

export const radarMetrics = [
    {
        label: 'Mediana até primeira resposta observada',
        value: (r: ContributionRadar) => metric(r.responseMedianHours, ' h'),
        context: (r: ContributionRadar) =>
            r.pullsObserved === null
                ? 'Observação indisponível'
                : `${r.responded} PRs com resposta · ${r.responseLimited} com observação limitada`,
    },
    {
        label: 'PRs recentes sem resposta observada',
        value: (r: ContributionRadar) => metric(r.unanswered),
        context: (r: ContributionRadar) =>
            metric(r.responseUnknown) +
            ' inconclusivos (não classificados como ausência de resposta)',
    },
    {
        label: 'PRs mesclados entre os encerrados (90 dias)',
        value: (r: ContributionRadar) => metric(r.acceptancePercent, '%'),
        context: (r: ContributionRadar) =>
            `${metric(r.merged)} mesclados de ${metric(r.finalizedRecent)} encerrados · ${metric(r.closedWithoutMerge)} sem merge`,
    },
    {
        label: 'Issues abertas: good first issue',
        value: (r: ContributionRadar) => metric(r.starterTotal),
        context: (r: ContributionRadar) =>
            r.starterTotal === null
                ? 'Consulta indisponível'
                : `${r.starterIssues.length} na lista observada${r.starterPartial ? ' · lista parcial' : ''}`,
    },
];

export function RadarMethodology() {
    return (
        <details className="muted mt-4 text-sm">
            <summary className="cursor-pointer font-medium">
                Como funciona o radar de contribuição?
            </summary>
            <div className="mt-2 space-y-2">
                <p>
                    Fonte: API pública do GitHub. Janela de 90 dias (UTC);
                    amostra de até 30 PRs pela última atualização, cinco
                    comentários e cinco revisões por PR. Excluímos autores
                    desconhecidos e contas reconhecidas como bots. Contas
                    automatizadas comuns podem não ser identificáveis.
                </p>
                <p>
                    A resposta é o primeiro comentário ou revisão enviada de
                    outra conta User observada. A mediana considera apenas PRs
                    com resposta observada e informa os casos limitados; uma
                    resposta anterior pode estar fora da amostra. Não contamos a
                    resposta do próprio autor. PRs recentes podem ter tido pouco
                    tempo para receber resposta. Sem evidência completa, a
                    ausência de resposta fica inconclusiva.
                </p>
                <p>
                    Taxa de mesclagem = PRs mesclados divididos pelos PRs
                    mesclados ou encerrados sem merge, com data final dentro da
                    janela. Dados são estados atuais e incluem contribuições de
                    mantenedores; não estimam chance de aceitação de um novo
                    contribuidor. Issues para começar usam exclusivamente o
                    rótulo literal good first issue, não garantem
                    disponibilidade nem dificuldade.
                </p>
                <p>
                    Referência:{' '}
                    <a
                        className="underline"
                        href="https://www.chaoss.community/kb/metrics-model-development-responsiveness/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        CHAOSS
                    </a>
                    . Não há ranking ou avaliação individual.
                </p>
            </div>
        </details>
    );
}

export function RadarMetricValues({
    radar,
    metricIndex,
}: {
    radar: ContributionRadar | null | undefined;
    metricIndex: number;
}) {
    if (!radar) {
        return 'Não disponível';
    }

    const field = radarMetrics[metricIndex];

    return (
        <>
            <strong>{field.value(radar)}</strong>
            <p className="muted mt-1 text-xs">{field.context(radar)}</p>
        </>
    );
}

export function RadarCoverage({ radar }: { radar: ContributionRadar }) {
    const rows = [
        ['PRs consultados (qualquer idade)', radar.pullsObserved],
        ['Criados na janela, com autor elegível', radar.eligibleRecent],
        ['Criados antes, com autor elegível', radar.eligibleOlder],
        ['Autor não elegível (bot ou desconhecido)', radar.authorsExcluded],
        ['Registros inválidos', radar.invalidPulls],
        [
            'Com resposta observada de outra conta',
            radar.pullsObserved === null ? null : radar.responded,
        ],
        ['Sem resposta observada (consulta completa)', radar.unanswered],
        ['Resposta inconclusiva', radar.responseUnknown],
    ] as const;

    return (
        <div className="analysis-coverage">
            <p className="muted text-xs">
                {metric(radar.pullsObserved)} de {metric(radar.pullsTotal)} PRs
                consultados{radar.pullsPartial ? ' · amostra parcial' : ''}.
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
                As três últimas contagens dividem apenas os PRs criados na
                janela com autor elegível. PRs anteriores, autores excluídos e
                registros inválidos não entram nessa análise. A mesclagem usa
                outra base: {metric(radar.finalizedRecent)} PRs elegíveis
                encerrados na janela, mesmo se criados antes.
            </p>
        </div>
    );
}

export function StarterIssuesPanel({
    radar,
    repoUrl,
}: {
    radar: ContributionRadar;
    repoUrl: string;
}) {
    return (
        <section className="panel my-5">
            <h2>Issues para começar</h2>
            <p className="muted mt-2 text-sm">
                Issues atualmente abertas com o rótulo literal good first issue.
                Estas issues não garantem disponibilidade ou facilidade. Fonte:
                GitHub · Coleta:{' '}
                <time dateTime={radar.observedAt}>{radar.observedAt}</time>.
            </p>
            <p className="mt-4 text-lg">
                <strong>{metric(radar.starterTotal)}</strong> com o rótulo
            </p>
            <p className="muted text-xs">
                {radar.starterTotal === null
                    ? 'Não foi possível obter a lista.'
                    : numberLabel(radar.starterIssues.length) +
                      ' listadas' +
                      (radar.starterPartial ? ' · lista parcial' : '')}
                .
            </p>
            {radar.starterIssues.length > 0 && (
                <ul className="mt-3 space-y-2 text-sm">
                    {radar.starterIssues.map((issue) => (
                        <li key={issue.number}>
                            <a
                                className="underline"
                                href={repoUrl + '/issues/' + issue.number}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                #{issue.number} {issue.title}
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export function ContributionRadarPanel({
    radar,
    repoUrl,
}: {
    radar: ContributionRadar;
    repoUrl: string;
}) {
    return (
        <section className="panel my-5" aria-labelledby="radar-heading">
            <h2 id="radar-heading">Pull requests e respostas</h2>
            <p className="muted mt-2 text-sm">
                Métricas observadas · últimos {radar.windowDays} dias (UTC).
                Coleta:{' '}
                <time dateTime={radar.observedAt}>{radar.observedAt}</time>.
            </p>
            <RadarCoverage radar={radar} />
            <PullTimeline radar={radar} />
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                {[0, 1, 2].map((index) => (
                    <div
                        key={radarMetrics[index].label}
                        className="border-t border-current/15 pt-3"
                    >
                        <dt className="muted text-xs">
                            {radarMetrics[index].label}
                        </dt>
                        <dd className="mt-2 text-lg">
                            <RadarMetricValues
                                radar={radar}
                                metricIndex={index}
                            />
                        </dd>
                    </div>
                ))}
            </dl>
            <a
                className="mt-4 inline-block text-sm underline"
                href={repoUrl + '/pulls'}
                target="_blank"
                rel="noopener noreferrer"
            >
                Ver pull requests no GitHub
            </a>
            <RadarMethodology />
        </section>
    );
}
