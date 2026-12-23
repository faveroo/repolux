import { Head, Link } from '@inertiajs/react';
import { GitCommitHorizontal } from 'lucide-react';
import {
    ExplorerShell,
    dateLabel,
    numberLabel,
    pathSegment,
} from '@/components/ExplorerShell';
import { contributionShare } from '@/lib/contributor-ranking';

type Contributor = {
    login: string;
    rank: number;
    commits: number;
};

type Ranking = {
    owner: string;
    name: string;
    branch: string | null;
    observedAt: string;
    limit: number;
    total: number | null;
    observed: number | null;
    nodesRead: number | null;
    linked: number | null;
    unlinked: number | null;
    invalid: number | null;
    duplicates: number | null;
    dated: number | null;
    oldest: string | null;
    newest: string | null;
    partial: boolean;
    contributors: Contributor[];
};

export default function Contributors({ ranking }: { ranking: Ranking }) {
    const project = ranking.owner + '/' + ranking.name;
    const path = [ranking.owner, ranking.name].map(pathSegment).join('/');
    const source = 'https://github.com/' + path + '/commits';
    const metrics = [
        {
            label: 'Commits examinados (sem duplicatas)',
            value: ranking.observed,
        },
        { label: 'Autores vinculados (commits)', value: ranking.linked },
        { label: 'Sem conta vinculada (commits)', value: ranking.unlinked },
        {
            label: 'Contas identificadas na amostra',
            value:
                ranking.observed === null ? null : ranking.contributors.length,
        },
    ];

    return (
        <ExplorerShell>
            <Head title={project + ' · Contribuidores'} />
            <p className="breadcrumb">
                <Link href="/">Explorar</Link>
                <span>/</span>
                <Link className="break-all" href={'/users/' + path}>
                    {project}
                </Link>
                <span>/</span> Contribuidores
            </p>
            <header className="section-heading">
                <div className="min-w-0">
                    <p className="eyebrow">ATIVIDADE NO REPOSITÓRIO</p>
                    <h1 className="text-3xl font-semibold">Contribuidores</h1>
                    <p className="muted break-words">{project}</p>
                </div>
            </header>
            <section className="panel mb-5" aria-labelledby="scope">
                <h2 id="scope" className="mb-3">
                    Escopo do ranking
                </h2>
                <p className="muted text-sm">
                    Até {ranking.limit} commits da branch padrão, na ordem do
                    histórico retornado pelo GitHub. Classificação por número de
                    commits do autor principal identificado; não mede
                    desempenho, mérito, qualidade de código ou senioridade.
                </p>
                <dl className="coverage-list mt-4">
                    <div>
                        <dt>Branch padrão</dt>
                        <dd className="break-all">
                            {ranking.branch ?? 'Não informada'}
                        </dd>
                    </div>
                    <div>
                        <dt>Cobertura de commits</dt>
                        <dd>
                            {ranking.observed === null
                                ? 'Não disponível'
                                : numberLabel(ranking.observed) +
                                  ' de ' +
                                  numberLabel(ranking.total) +
                                  (ranking.partial
                                      ? ' (histórico parcial ou incerto)'
                                      : ' (histórico retornado completo)')}
                        </dd>
                    </div>
                    <div>
                        <dt>Datas registradas na amostra (UTC)</dt>
                        <dd>
                            {ranking.oldest && ranking.newest
                                ? dateLabel(ranking.oldest) +
                                  ' a ' +
                                  dateLabel(ranking.newest)
                                : 'Não informadas'}
                            {ranking.dated !== null &&
                                ranking.dated !== ranking.observed &&
                                ' · Algumas datas não disponíveis'}
                        </dd>
                    </div>
                    <div>
                        <dt>Dados coletados (UTC)</dt>
                        <dd>
                            {new Intl.DateTimeFormat('pt-BR', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                                timeZone: 'UTC',
                            }).format(new Date(ranking.observedAt))}
                        </dd>
                    </div>
                </dl>
                <a
                    className="secondary mt-3"
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Conferir commits no GitHub
                </a>
            </section>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.map(({ label, value }) => (
                    <section key={label} className="panel min-w-0">
                        <p className="muted text-xs">{label}</p>
                        <p className="mt-2 text-2xl font-semibold">
                            {numberLabel(value)}
                        </p>
                    </section>
                ))}
            </div>
            <section className="panel my-5" aria-labelledby="ranking">
                <h2 id="ranking" className="mb-2">
                    Ranking de commits observados
                </h2>
                <p className="muted text-sm">
                    Cada barra representa a proporção de todos os commits
                    examinados, incluindo os sem conta vinculada. Empates
                    recebem a mesma posição.
                </p>
                {ranking.contributors.length > 0 ? (
                    <ul className="mt-4 divide-y divide-white/10">
                        {ranking.contributors.map((contributor) => {
                            const share = contributionShare(
                                contributor.commits,
                                ranking.observed,
                            );

                            return (
                                <li key={contributor.login} className="py-3">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <div className="flex min-w-0 items-baseline gap-2">
                                            <span className="muted shrink-0 text-sm tabular-nums">
                                                #{contributor.rank}
                                            </span>
                                            <span className="min-w-0 font-medium break-all">
                                                {contributor.login}
                                            </span>
                                        </div>
                                        <span className="shrink-0 text-sm tabular-nums">
                                            {numberLabel(contributor.commits)}{' '}
                                            {contributor.commits === 1
                                                ? 'commit'
                                                : 'commits'}
                                            {share !== null &&
                                                ' · ' +
                                                    new Intl.NumberFormat(
                                                        'pt-BR',
                                                        {
                                                            maximumFractionDigits: 1,
                                                        },
                                                    ).format(share) +
                                                    '%'}
                                        </span>
                                    </div>
                                    {share !== null && (
                                        <svg
                                            aria-hidden="true"
                                            className="mt-2 block h-2 w-full"
                                            viewBox="0 0 100 4"
                                            preserveAspectRatio="none"
                                        >
                                            <rect
                                                width="100"
                                                height="4"
                                                fill="#38434b"
                                            />
                                            <rect
                                                width={share}
                                                height="4"
                                                fill="#79d7cc"
                                            />
                                        </svg>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="empty mt-4">
                        <GitCommitHorizontal aria-hidden="true" />
                        <p>
                            {ranking.observed === null
                                ? 'Histórico indisponível.'
                                : ranking.observed === 0
                                  ? 'Nenhum commit válido retornado.'
                                  : 'Nenhum autor com conta vinculada na amostra.'}
                        </p>
                    </div>
                )}
            </section>
            <details className="panel">
                <summary className="cursor-pointer font-medium">
                    Metodologia e limitações
                </summary>
                <ul className="muted mt-3 list-disc space-y-2 pl-5 text-sm">
                    <li>
                        A contagem inclui merges, commits vazios e, quando
                        vinculadas, contas automatizadas (bots); não distingue
                        trabalho humano de automação. O GitHub pode não vincular
                        todos os autores a contas.
                    </li>
                    <li>
                        O autor principal recebe um commit por identificador
                        único; coautores, revisões, issues e PRs não entram
                        nesta classificação. Não há período fixo: as datas acima
                        são limites observados, não uma medição completa de
                        atividade no intervalo.
                    </li>
                    <li>
                        A amostra de um projeto fork pode conter commits
                        herdados do projeto original. Não comparamos pessoas
                        entre repositórios.
                    </li>
                    <li>
                        Entradas recebidas: {numberLabel(ranking.nodesRead)}.
                        Inválidas: {numberLabel(ranking.invalid)}. Duplicadas:{' '}
                        {numberLabel(ranking.duplicates)}. Datas válidas:{' '}
                        {numberLabel(ranking.dated)}.
                    </li>
                    <li>
                        Somente logins públicos ligados ao histórico são
                        exibidos; sem e-mails, nomes reais, dados de perfil ou
                        identificação de autores anônimos. Dados podem refletir
                        cache de até cinco minutos.
                    </li>
                </ul>
                <a
                    className="secondary mt-3"
                    href="https://docs.github.com/en/graphql/reference/commits"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Referência do histórico de commits
                </a>
            </details>
        </ExplorerShell>
    );
}
