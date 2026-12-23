import { useState } from 'react';
import { PullTimeline } from '@/components/ActivityTimeline';
import { dateLabel, numberLabel } from '@/components/ExplorerShell';
import { assignmentStatus, filterStarterIssues } from '@/lib/starter-issues';
import type {
    AssignmentFilter,
    IssueSort,
    StarterIssue,
} from '@/lib/starter-issues';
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
                    contribuidor. Issues para começar usam dois rótulos
                    literais, good first issue e help wanted, cada um com
                    amostra e total próprios. Não garantem disponibilidade nem
                    dificuldade.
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

type StarterRadar = ContributionRadar & {
    starterIssues: StarterIssue[];
    helpTotal?: number | null;
    helpPartial?: boolean;
    helpIssues?: StarterIssue[];
};

const assignmentLabels = {
    all: 'Todas da amostra',
    unassigned: 'Sem responsável atribuído',
    assigned: 'Com responsável atribuído',
    unknown: 'Atribuição desconhecida',
} as const;

export function StarterIssuesPanel({
    radar,
    repoUrl,
    repositoryName,
}: {
    radar: StarterRadar;
    repoUrl: string;
    repositoryName?: string;
}) {
    const [label, setLabel] = useState<'good first issue' | 'help wanted'>(
        'good first issue',
    );
    const [assignment, setAssignment] = useState<AssignmentFilter>('all');
    const [sort, setSort] = useState<IssueSort>('updated');
    const isStarter = label === 'good first issue';
    const total = isStarter ? radar.starterTotal : radar.helpTotal;
    const partial = isStarter ? radar.starterPartial : radar.helpPartial;
    const issues = isStarter ? radar.starterIssues : (radar.helpIssues ?? []);
    const shown = filterStarterIssues(issues, assignment, sort);
    const sourceQuery = encodeURIComponent(
        'is:issue is:open label:"' + label + '"',
    );

    return (
        <section
            className="panel my-5"
            aria-label={
                repositoryName
                    ? 'Issues para contribuir · ' + repositoryName
                    : 'Issues para contribuir'
            }
        >
            <h2>
                Issues para contribuir
                {repositoryName && (
                    <span className="muted block text-sm">
                        {repositoryName}
                    </span>
                )}
            </h2>
            <p className="muted mt-2 text-sm">
                Issues abertas pelos rótulos literais good first issue e help
                wanted. Os totais são separados: uma issue pode ter os dois
                rótulos. Fonte: GitHub · Coleta:{' '}
                <time dateTime={radar.observedAt}>{radar.observedAt}</time>.
            </p>
            <p className="mt-4 text-sm">
                <strong>{metric(radar.starterTotal)}</strong> good first issue
                {' · '}
                <strong>{metric(radar.helpTotal)}</strong> help wanted
            </p>
            <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-3">
                <label className="muted flex min-w-0 flex-col gap-1 text-xs">
                    Rótulo
                    <select
                        className="min-h-11 w-full min-w-0"
                        value={label}
                        onChange={(event) =>
                            setLabel(event.currentTarget.value as typeof label)
                        }
                    >
                        <option value="good first issue">
                            good first issue
                        </option>
                        <option value="help wanted">help wanted</option>
                    </select>
                </label>
                <label className="muted flex min-w-0 flex-col gap-1 text-xs">
                    Atribuição
                    <select
                        className="min-h-11 w-full min-w-0"
                        value={assignment}
                        onChange={(event) =>
                            setAssignment(
                                event.currentTarget.value as AssignmentFilter,
                            )
                        }
                    >
                        {Object.entries(assignmentLabels).map(
                            ([value, text]) => (
                                <option key={value} value={value}>
                                    {text}
                                </option>
                            ),
                        )}
                    </select>
                </label>
                <label className="muted flex min-w-0 flex-col gap-1 text-xs">
                    Ordenar amostra
                    <select
                        className="min-h-11 w-full min-w-0"
                        value={sort}
                        onChange={(event) =>
                            setSort(event.currentTarget.value as IssueSort)
                        }
                    >
                        <option value="updated">
                            Atualização mais recente
                        </option>
                        <option value="comments">Mais comentários</option>
                        <option value="sample">Ordem de coleta</option>
                    </select>
                </label>
            </div>
            <p className="muted mt-3 text-xs" aria-live="polite">
                {total == null
                    ? 'Não foi possível obter a lista deste rótulo.'
                    : numberLabel(shown.length) +
                      (shown.length === 1 ? ' exibida de ' : ' exibidas de ') +
                      numberLabel(issues.length) +
                      (issues.length === 1
                          ? ' consultada; '
                          : ' consultadas; ') +
                      numberLabel(total) +
                      (total === 1
                          ? ' aberta com este rótulo'
                          : ' abertas com este rótulo') +
                      (partial ? ' · amostra parcial' : '') +
                      '.'}
            </p>
            {shown.length > 0 && (
                <ul className="mt-4 space-y-3 text-sm">
                    {shown.map((issue) => (
                        <li
                            key={issue.number}
                            className="min-w-0 border-t border-current/15 pt-3"
                        >
                            <a
                                className="block break-words underline"
                                href={repoUrl + '/issues/' + issue.number}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                #{issue.number} {issue.title}
                            </a>
                            <p className="muted mt-1 text-xs">
                                {assignmentLabels[assignmentStatus(issue)]}
                                {' · '}
                                {issue.commentCount == null
                                    ? 'Comentários não informados'
                                    : numberLabel(issue.commentCount) +
                                      ' comentários'}
                                {' · Atualizada: '}
                                {dateLabel(issue.updatedAt)}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
            {total !== null && total !== undefined && shown.length === 0 && (
                <p className="mt-3 text-sm">
                    {issues.length === 0
                        ? 'Nenhuma issue observada neste rótulo.'
                        : 'Nenhuma issue da amostra corresponde ao filtro.'}
                </p>
            )}
            <p className="muted mt-4 text-xs">
                Até 10 issues mais recentemente criadas por rótulo. Filtrar ou
                ordenar não consulta mais dados. Atribuição zero não significa
                que ninguém esteja trabalhando; atualização e número de
                comentários não comprovam resposta de mantenedores. Leia as
                instruções e a discussão antes de contribuir.
            </p>
            <a
                className="mt-3 inline-block text-sm underline"
                href={repoUrl + '/issues?q=' + sourceQuery}
                target="_blank"
                rel="noopener noreferrer"
            >
                Ver todas com este rótulo no GitHub
            </a>
            {' · '}
            <a
                className="mt-3 inline-block text-sm underline"
                href="https://opensource.guide/pt/how-to-contribute/"
                target="_blank"
                rel="noopener noreferrer"
            >
                Guia de contribuição
            </a>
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
