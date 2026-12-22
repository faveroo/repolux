import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, MapPin, Search, Star } from 'lucide-react';
import { useState } from 'react';
import {
    ExplorerShell,
    dateLabel,
    numberLabel,
    pathSegment,
    publicUrl,
} from '@/components/ExplorerShell';
import { Organizations } from '@/components/Organizations';
import { getLangColor } from '@/lib/colors';
import type { PageProps, Repos } from '@/types';

export default function Profile() {
    const { props } = usePage<PageProps>();
    const user = props.user;
    const [query, setQuery] = useState('');
    const [language, setLanguage] = useState('');
    const [chosen, setChosen] = useState<string[]>([]);
    const [sort, setSort] = useState<'name' | 'stars' | 'default'>('default');
    const repos = user?.repos ?? [];
    const languages = Array.from(
        new Set(
            repos.flatMap((repo) =>
                repo.primaryLanguage?.name ? [repo.primaryLanguage.name] : [],
            ),
        ),
    ).sort();
    const visible = repos
        .filter(
            (repo) =>
                (!language || repo.primaryLanguage?.name === language) &&
                [repo.name, repo.description, repo.owner.login].some((value) =>
                    value?.toLowerCase().includes(query.trim().toLowerCase()),
                ),
        )
        .sort((a, b) =>
            sort === 'name'
                ? a.name.localeCompare(b.name)
                : sort === 'stars'
                  ? b.stargazerCount - a.stargazerCount
                  : 0,
        );
    const keyOf = (repo: Repos) => repo.owner.login + '/' + repo.name;
    const comparison = repos.filter((repo) => chosen.includes(keyOf(repo)));
    const toggle = (repo: Repos) =>
        setChosen((previous) =>
            previous.includes(keyOf(repo))
                ? previous.filter((key) => key !== keyOf(repo))
                : previous.length < 3
                  ? [...previous, keyOf(repo)]
                  : previous,
        );

    if (!user) {
        return (
            <ExplorerShell>
                <Head title="Perfil indisponível" />
                <div className="panel empty">
                    <h1>Perfil indisponível</h1>
                    <p>Não foi possível obter este perfil.</p>
                    <Link href="/" className="primary">
                        Nova busca
                    </Link>
                </div>
            </ExplorerShell>
        );
    }

    const avatar = publicUrl(user.avatarUrl, 'avatars.githubusercontent.com');

    return (
        <ExplorerShell>
            <Head title={user.name || user.login} />
            <p className="breadcrumb">
                <Link href="/">Explorar</Link>
                <span>/</span> Perfil
            </p>
            <div className="profile-layout">
                <aside className="profile-aside">
                    {avatar ? (
                        <img
                            className="avatar"
                            src={avatar}
                            alt=""
                            width={104}
                            height={104}
                            referrerPolicy="no-referrer"
                        />
                    ) : (
                        <div className="avatar fallback">
                            {user.login.slice(0, 2).toUpperCase()}
                        </div>
                    )}
                    <h1>{user.name || user.login}</h1>
                    <p className="handle">
                        @{user.login}
                        {user.__typename === 'Organization'
                            ? ' · Organização'
                            : ''}
                    </p>
                    {user.bio && <p className="bio">{user.bio}</p>}
                    {user.company && <p className="muted">{user.company}</p>}
                    {user.location && (
                        <p className="icon-text muted">
                            <MapPin size={16} aria-hidden="true" />
                            {user.location}
                        </p>
                    )}
                    <div className="profile-metrics">
                        <div>
                            <strong>
                                {numberLabel(user.followers?.totalCount)}
                            </strong>
                            <small>Seguidores</small>
                        </div>
                        <div>
                            <strong>
                                {numberLabel(user.following?.totalCount)}
                            </strong>
                            <small>Seguindo</small>
                        </div>
                    </div>
                    <a
                        className="secondary"
                        href={`https://github.com/${pathSegment(user.login)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Ver no GitHub{' '}
                        <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                    {!!user.organizations?.nodes.length && (
                        <Organizations organizations={user.organizations} />
                    )}
                </aside>
                <section className="repository-index">
                    <header className="section-heading">
                        <div>
                            <h2>Repositórios</h2>
                            <p className="muted">
                                {numberLabel(repos.length)} carregado(s)
                                {user.repositories?.totalCount != null
                                    ? ` · ${numberLabel(user.repositories.totalCount)} repositório(s) próprios no perfil`
                                    : ''}
                            </p>
                        </div>
                        <BookOpen size={28} aria-hidden="true" />
                    </header>
                    <div className="filters">
                        <div>
                            <label htmlFor="repo-query">
                                Buscar nesta lista
                            </label>
                            <div className="search-input">
                                <Search size={17} aria-hidden="true" />
                                <input
                                    id="repo-query"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Nome ou descrição"
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="language">Linguagem</label>
                            <select
                                id="language"
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                            >
                                <option value="">Todas</option>
                                {languages.map((lang) => (
                                    <option key={lang}>{lang}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="sort">Ordenar</label>
                            <select
                                id="sort"
                                value={sort}
                                onChange={(e) =>
                                    setSort(e.target.value as typeof sort)
                                }
                            >
                                <option value="default">Original</option>
                                <option value="stars">Mais estrelas</option>
                                <option value="name">Nome A–Z</option>
                            </select>
                        </div>
                    </div>
                    <section className="panel compare-panel">
                        <header className="section-heading">
                            <div>
                                <h3>
                                    Comparar projetos ({comparison.length}/3)
                                </h3>
                                <p className="muted">
                                    Selecione até três repositórios nesta lista.
                                    Dados públicos são evidências, não uma
                                    classificação de qualidade.
                                </p>
                            </div>
                            {!!comparison.length && (
                                <button
                                    className="secondary"
                                    type="button"
                                    onClick={() => setChosen([])}
                                >
                                    Limpar
                                </button>
                            )}
                        </header>
                        {comparison.length > 0 && (
                            <div className="compare-grid">
                                {comparison.map((repo) => (
                                    <div key={keyOf(repo)}>
                                        <strong>{keyOf(repo)}</strong>
                                        <dl>
                                            <dt>Estrelas / forks</dt>
                                            <dd>
                                                {numberLabel(
                                                    repo.stargazerCount,
                                                )}{' '}
                                                / {numberLabel(repo.forkCount)}
                                            </dd>
                                            <dt>Licença</dt>
                                            <dd>
                                                {repo.licenseInfo?.spdxId ||
                                                    repo.licenseInfo?.name ||
                                                    'Não informada'}
                                            </dd>
                                            <dt>Último push</dt>
                                            <dd>{dateLabel(repo.pushedAt)}</dd>
                                            <dt>Situação</dt>
                                            <dd>
                                                {repo.isArchived
                                                    ? 'Arquivado'
                                                    : repo.isArchived === false
                                                      ? 'Não arquivado'
                                                      : 'Não informada'}
                                                {repo.isFork ? ' · Fork' : ''}
                                            </dd>
                                        </dl>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                    <p className="result-count" role="status">
                        {numberLabel(visible.length)} resultado(s) nesta lista
                    </p>
                    {!visible.length ? (
                        <div className="panel empty">
                            <h3>
                                {repos.length
                                    ? 'Nenhum resultado'
                                    : 'Nenhum repositório disponível'}
                            </h3>
                            <p>
                                {repos.length
                                    ? 'Experimente outro nome ou linguagem.'
                                    : 'O perfil não retornou repositórios para esta consulta.'}
                            </p>
                            {!!repos.length && (
                                <button
                                    className="secondary"
                                    onClick={() => {
                                        setQuery('');
                                        setLanguage('');
                                    }}
                                >
                                    Limpar filtros
                                </button>
                            )}
                        </div>
                    ) : (
                        <ul className="repo-grid">
                            {visible.map((repo) => (
                                <li key={repo.id} className="repo-card">
                                    <div className="repo-title">
                                        <Link
                                            href={`/users/${pathSegment(repo.owner.login)}/${pathSegment(repo.name)}`}
                                            data={{ searchedUser: user.login }}
                                        >
                                            <BookOpen
                                                size={18}
                                                aria-hidden="true"
                                            />
                                            <span>{repo.name}</span>
                                        </Link>
                                        <span className="star-count">
                                            <Star
                                                size={15}
                                                aria-hidden="true"
                                            />
                                            {numberLabel(repo.stargazerCount)}
                                            <span className="sr-only">
                                                {' '}
                                                estrelas
                                            </span>
                                        </span>
                                    </div>
                                    <p>
                                        {repo.description || 'Sem descrição.'}
                                    </p>
                                    <div className="repo-meta">
                                        <span>
                                            {repo.primaryLanguage ? (
                                                <>
                                                    <span
                                                        className={`language-dot ${getLangColor(repo.primaryLanguage.name)}`}
                                                    />
                                                    {repo.primaryLanguage.name}
                                                </>
                                            ) : (
                                                'Linguagem não informada'
                                            )}
                                        </span>
                                        <small>
                                            {repo.isArchived
                                                ? 'Arquivado · '
                                                : ''}
                                            {repo.isFork ? 'Fork · ' : ''}
                                            {repo.owner.login === user.login
                                                ? 'Próprio'
                                                : repo.owner.login}
                                        </small>
                                    </div>
                                    <label className="compare-choice">
                                        <input
                                            type="checkbox"
                                            checked={chosen.includes(
                                                keyOf(repo),
                                            )}
                                            disabled={
                                                !chosen.includes(keyOf(repo)) &&
                                                chosen.length >= 3
                                            }
                                            onChange={() => toggle(repo)}
                                        />{' '}
                                        Comparar {repo.name}
                                    </label>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </ExplorerShell>
    );
}
