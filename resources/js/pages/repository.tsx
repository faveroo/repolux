import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    GitBranch,
    GitFork,
    Star,
    CircleDot,
    GitCommitHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { AdoptionBrief } from '@/components/AdoptionBrief';
import {
    AnalysisTabs,
    initialAnalysisSection,
} from '@/components/AnalysisTabs';
import type { AnalysisSection } from '@/components/AnalysisTabs';
import {
    ContributionRadarPanel,
    StarterIssuesPanel,
} from '@/components/ContributionRadar';
import {
    ExplorerShell,
    dateLabel,
    numberLabel,
    pathSegment,
    publicUrl,
} from '@/components/ExplorerShell';
import { Readme } from '@/components/Readme';
import { RepositoryHealthPanel } from '@/components/RepositoryHealth';
import { decodeAdoptionPolicy, illustrativePolicy } from '@/lib/adoption-brief';
import type { AdoptionPolicy } from '@/lib/adoption-brief';
import { getLangColor } from '@/lib/colors';
import type { RepositoryType } from '@/types';

export default function Repository() {
    const { props } = usePage<RepositoryType>();
    const repo = props.repo;
    const [section, setSection] = useState<AnalysisSection>(() =>
        typeof window !== 'undefined' &&
        decodeAdoptionPolicy(window.location.hash)
            ? 'adoption'
            : initialAnalysisSection(
                  Boolean(repo?.health),
                  Boolean(repo?.radar),
              ),
    );
    const [policy, setPolicy] = useState<AdoptionPolicy>(
        () =>
            (typeof window !== 'undefined' &&
                decodeAdoptionPolicy(window.location.hash)) ||
            illustrativePolicy,
    );
    const [processing, setProcessing] = useState(false);

    if (!repo) {
        return (
            <ExplorerShell>
                <Head title="Repositório indisponível" />
                <div className="panel empty">
                    <h1>Repositório indisponível</h1>
                    <p>Não foi possível obter os dados deste projeto.</p>
                    <Link href="/" className="primary">
                        Nova busca
                    </Link>
                </div>
            </ExplorerShell>
        );
    }

    const searchedUser =
        props.searchedUser &&
        /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(
            props.searchedUser,
        )
            ? props.searchedUser
            : repo.owner.login;
    const gitUrl =
        publicUrl(repo.url, 'github.com') ||
        `https://github.com/${pathSegment(repo.owner.login)}/${pathSegment(repo.name)}`;
    const homepage = publicUrl(repo.homepageUrl);
    const langs = Object.entries(repo.languages ?? {})
        .filter(
            ([, percent]) =>
                Number.isFinite(percent) && percent >= 0 && percent <= 100,
        )
        .sort((a, b) => b[1] - a[1]);
    const repositoryPath = `/users/${pathSegment(repo.owner.login)}/${pathSegment(repo.name)}?searchedUser=${pathSegment(searchedUser)}`;
    const healthUrl =
        repositoryPath + '&health=1' + (repo.radar ? '&radar=1' : '');
    const radarUrl =
        repositoryPath + '&radar=1' + (repo.health ? '&health=1' : '');
    const metrics = [
        { label: 'Estrelas', value: repo.stargazerCount, Icon: Star },
        { label: 'Forks', value: repo.forkCount, Icon: GitFork },
        { label: 'Issues', value: repo.issues?.totalCount, Icon: CircleDot },
        {
            label: 'Commits na branch padrão',
            value: repo.defaultBranchRef?.target?.history?.totalCount,
            Icon: GitCommitHorizontal,
        },
    ];

    return (
        <ExplorerShell>
            <Head title={repo.nameWithOwner} />
            <p className="breadcrumb">
                <Link href="/">Explorar</Link>
                <span>/</span>
                <Link href={`/users/${pathSegment(searchedUser)}`}>
                    {searchedUser}
                </Link>
                <span>/</span> Repositório
            </p>
            <header className="repo-detail-heading">
                <div>
                    <p className="handle">{repo.owner.login} /</p>
                    <h1>{repo.name}</h1>
                    <p className="bio">
                        {repo.description || 'Sem descrição fornecida.'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link
                        className="secondary"
                        href={
                            '/users/' +
                            pathSegment(repo.owner.login) +
                            '/' +
                            pathSegment(repo.name) +
                            '/contributors'
                        }
                    >
                        Contribuidores
                    </Link>
                    <a
                        className="primary"
                        href={gitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Abrir no GitHub{' '}
                        <ArrowUpRight size={17} aria-hidden="true" />
                    </a>
                </div>
            </header>
            <AnalysisTabs active={section} onSelect={setSection}>
                {section === 'adoption' && (
                    <AdoptionBrief
                        subjects={[
                            {
                                path: repo.owner.login + '/' + repo.name,
                                status: 'available',
                                evidence: {
                                    archived: repo.isArchived,
                                    pushedAt: repo.pushedAt,
                                    observedAt: repo.observedAt,
                                    license: repo.licenseInfo?.spdxId,
                                    latestRelease: repo.latestRelease,
                                    health: repo.health,
                                },
                            },
                        ]}
                        policy={policy}
                        onChange={setPolicy}
                        kind="repository"
                        healthRequested={Boolean(repo.health)}
                        radarRequested={Boolean(repo.radar)}
                        processing={processing}
                        onLoadHealth={() =>
                            router.get(
                                healthUrl,
                                {},
                                {
                                    preserveScroll: true,
                                    preserveState: true,
                                    onStart: () => setProcessing(true),
                                    onFinish: () => setProcessing(false),
                                },
                            )
                        }
                    />
                )}
                {section === 'overview' && (
                    <>
                        <section
                            className="metrics-strip"
                            aria-label="Indicadores do repositório"
                        >
                            {metrics.map(({ label, value, Icon }) => (
                                <div key={label}>
                                    <Icon size={17} aria-hidden="true" />
                                    <strong>{numberLabel(value)}</strong>
                                    <small>{label}</small>
                                </div>
                            ))}
                        </section>

                        <div className="detail-layout">
                            <Readme
                                text={repo.object?.text ?? null}
                                baseUrl={
                                    gitUrl +
                                    '/blob/' +
                                    pathSegment(
                                        repo.defaultBranchRef?.name ?? 'main',
                                    ) +
                                    '/README.md'
                                }
                            />
                            <aside className="detail-aside">
                                <section className="panel">
                                    <h2>Sobre o projeto</h2>
                                    <dl>
                                        <dt>Situação</dt>
                                        <dd>
                                            {repo.isArchived
                                                ? 'Arquivado'
                                                : repo.isArchived === false
                                                  ? 'Não arquivado'
                                                  : 'Não informada'}
                                            {repo.isFork ? ' · Fork' : ''}
                                        </dd>
                                        <dt>Licença</dt>
                                        <dd>
                                            {repo.licenseInfo?.spdxId ||
                                                repo.licenseInfo?.name ||
                                                'Não informada'}
                                        </dd>
                                        <dt>Último release publicado</dt>
                                        <dd>
                                            {repo.latestRelease
                                                ? repo.latestRelease.tagName +
                                                  ' · ' +
                                                  dateLabel(
                                                      repo.latestRelease
                                                          .publishedAt,
                                                  )
                                                : 'Não informado'}
                                        </dd>
                                        <dt>Último push</dt>
                                        <dd>{dateLabel(repo.pushedAt)}</dd>
                                        <dt>Metadados atualizados</dt>
                                        <dd>{dateLabel(repo.updatedAt)}</dd>
                                        <dt>Branch padrão</dt>
                                        <dd className="icon-text">
                                            <GitBranch
                                                size={16}
                                                aria-hidden="true"
                                            />
                                            {repo.defaultBranchRef?.name ??
                                                'Não disponível'}
                                        </dd>
                                    </dl>
                                    {homepage && (
                                        <a
                                            className="secondary"
                                            href={homepage}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Site do projeto{' '}
                                            <ArrowUpRight
                                                size={15}
                                                aria-hidden="true"
                                            />
                                        </a>
                                    )}
                                </section>
                                <section className="panel">
                                    <h2>Linguagens</h2>
                                    <p className="muted mb-3 text-xs">
                                        Principais linguagens por proporção dos
                                        bytes; a lista pode ser parcial.
                                    </p>
                                    {langs.length ? (
                                        <>
                                            <div
                                                className="language-bar"
                                                aria-hidden="true"
                                            >
                                                {langs.map(
                                                    ([lang, percent]) => (
                                                        <span
                                                            key={lang}
                                                            className={getLangColor(
                                                                lang,
                                                            )}
                                                            style={{
                                                                flexBasis: `${percent}%`,
                                                            }}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                            <ul className="language-list">
                                                {langs.map(
                                                    ([lang, percent]) => (
                                                        <li key={lang}>
                                                            <span
                                                                className={`language-dot ${getLangColor(lang)}`}
                                                            />
                                                            <span>{lang}</span>
                                                            <span>
                                                                {new Intl.NumberFormat(
                                                                    'pt-BR',
                                                                    {
                                                                        maximumFractionDigits: 2,
                                                                    },
                                                                ).format(
                                                                    percent,
                                                                )}
                                                                %
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </>
                                    ) : (
                                        <p className="muted">
                                            Sem dados de linguagens.
                                        </p>
                                    )}
                                </section>
                            </aside>
                        </div>
                    </>
                )}
                {section === 'issues' && (
                    <>
                        <section className="panel my-5">
                            <h2>Issues abertas agora</h2>
                            <p className="mt-2 text-lg">
                                <strong>
                                    {numberLabel(repo.issues?.totalCount)}
                                </strong>
                            </p>
                            <p className="muted mt-2 text-sm">
                                Total atualmente aberto, independente da data de
                                criação. Não é a contagem de criações nos
                                últimos 90 dias.
                            </p>
                        </section>
                        {repo.health ? (
                            <RepositoryHealthPanel
                                health={repo.health}
                                section="issues"
                                sourceUrl={gitUrl + '/issues'}
                            />
                        ) : (
                            <section className="panel my-5">
                                <h2>Fluxo recente e respostas</h2>
                                <p className="muted mt-2 mb-3 text-sm">
                                    Consulte a amostra de issues, criações,
                                    encerramentos e respostas dos últimos 90
                                    dias. A consulta ampliada é opcional e
                                    também carrega dados de atividade/releases.
                                </p>
                                <Link
                                    className="secondary"
                                    href={healthUrl}
                                    preserveScroll
                                    preserveState
                                >
                                    Carregar análise de issues
                                </Link>
                            </section>
                        )}
                        {repo.radar ? (
                            <StarterIssuesPanel
                                radar={repo.radar}
                                repoUrl={gitUrl}
                            />
                        ) : (
                            <section className="panel my-5">
                                <h2>Issues para contribuir</h2>
                                <p className="muted mt-2 mb-3 text-sm">
                                    Carregue issues abertas com os rótulos good
                                    first issue e help wanted. Esta consulta
                                    ampliada também carrega os indicadores de
                                    pull requests.
                                </p>
                                <Link
                                    className="secondary"
                                    href={radarUrl}
                                    preserveScroll
                                    preserveState
                                >
                                    Carregar issues para contribuir
                                </Link>
                            </section>
                        )}
                    </>
                )}
                {section === 'pulls' &&
                    (repo.radar ? (
                        <ContributionRadarPanel
                            radar={repo.radar}
                            repoUrl={gitUrl}
                        />
                    ) : (
                        <section className="panel my-5">
                            <h2>Pull requests e respostas</h2>
                            <p className="muted mt-2 mb-3 text-sm">
                                Consulte a amostra de PRs recentes, respostas de
                                outras contas e encerramentos. A consulta é
                                opcional e também carrega issues para
                                contribuir.
                            </p>
                            <Link
                                className="secondary"
                                href={radarUrl}
                                preserveScroll
                                preserveState
                            >
                                Carregar análise de pull requests
                            </Link>
                        </section>
                    ))}
                {section === 'activity' && (
                    <>
                        <section className="panel my-5">
                            <h2>Última atividade registrada</h2>
                            <dl className="coverage-list mt-4">
                                <div>
                                    <dt>Último push</dt>
                                    <dd>{dateLabel(repo.pushedAt)}</dd>
                                </div>
                                <div>
                                    <dt>Última release publicada</dt>
                                    <dd>
                                        {repo.latestRelease
                                            ? repo.latestRelease.tagName +
                                              ' · ' +
                                              dateLabel(
                                                  repo.latestRelease
                                                      .publishedAt,
                                              )
                                            : 'Não informada'}
                                    </dd>
                                </div>
                                <div>
                                    <dt>Commits na branch padrão</dt>
                                    <dd>
                                        {numberLabel(
                                            repo.defaultBranchRef?.target
                                                ?.history?.totalCount,
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                        {repo.health ? (
                            <RepositoryHealthPanel
                                health={repo.health}
                                section="activity"
                                sourceUrl={gitUrl + '/releases'}
                            />
                        ) : (
                            <section className="panel my-5">
                                <h2>Concentração e intervalos</h2>
                                <p className="muted mt-2 mb-3 text-sm">
                                    Carregue concentração de commits e cadência
                                    de releases. A consulta ampliada também
                                    carrega indicadores de issues.
                                </p>
                                <Link
                                    className="secondary"
                                    href={healthUrl}
                                    preserveScroll
                                    preserveState
                                >
                                    Carregar atividade e releases
                                </Link>
                            </section>
                        )}
                    </>
                )}
            </AnalysisTabs>
        </ExplorerShell>
    );
}
