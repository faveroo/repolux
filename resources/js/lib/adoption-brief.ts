const dayMs = 86_400_000;

export const adoptionAgeOptions = [30, 90, 180, 365, 730, 1095] as const;
export const adoptionLicenseOptions = [
    'MIT',
    'Apache-2.0',
    'BSD-2-Clause',
    'BSD-3-Clause',
    'ISC',
    'Zlib',
    'Unlicense',
    'MPL-2.0',
    'EPL-2.0',
    'GPL-2.0-only',
    'GPL-2.0-or-later',
    'GPL-3.0-only',
    'GPL-3.0-or-later',
    'LGPL-2.1-only',
    'LGPL-2.1-or-later',
    'LGPL-3.0-only',
    'LGPL-3.0-or-later',
    'AGPL-3.0-only',
    'AGPL-3.0-or-later',
] as const;

type License = (typeof adoptionLicenseOptions)[number];
type AgeDays = (typeof adoptionAgeOptions)[number];

export type AdoptionPolicy = {
    nonArchived: boolean;
    pushDays: AgeDays | null;
    releaseDays: AgeDays | null;
    licenses: License[];
    observedIssueReply: boolean;
};

export const illustrativePolicy: AdoptionPolicy = {
    nonArchived: true,
    pushDays: 180,
    releaseDays: null,
    licenses: [],
    observedIssueReply: false,
};

export type AdoptionEvidence = {
    archived?: boolean | null;
    pushedAt?: string | null;
    observedAt?: string | null;
    license?: string | null;
    latestRelease?: { publishedAt?: string | null } | null;
    health?: {
        observedAt: string;
        windowDays: number;
        responseResponded: number | null;
        responseUnknown: number;
        responseClassified: number;
        issuesPartial: boolean;
        issuesInvalid: number | null;
    } | null;
};

export type AdoptionSubject = {
    path: string;
    status: 'available' | 'unavailable' | 'deferred';
    evidence: AdoptionEvidence | null;
};

export type CriterionStatus = 'met' | 'notMet' | 'unknown';

export const criterionLabels: Record<CriterionStatus, string> = {
    met: 'Atende',
    notMet: 'Não atende',
    unknown: 'Evidência insuficiente',
};

export type AdoptionCriterion = {
    id: string;
    requirement: string;
    status: CriterionStatus;
    observation: string;
    observedAt: string | null;
    source: string | null;
};

function isLicense(value: string): value is License {
    return (adoptionLicenseOptions as readonly string[]).includes(value);
}

function ageOption(value: string | null): AgeDays | null {
    return adoptionAgeOptions.find((days) => String(days) === value) ?? null;
}

/** Trust only a GitHub owner/repo identifier, not URLs supplied by upstream. */
export function repositoryPath(value: string): string | null {
    return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/.test(
        value,
    ) && !/[\r\n]/.test(value)
        ? value.split('/').map(encodeURIComponent).join('/')
        : null;
}

function timestamp(value: string | null | undefined): number | null {
    if (typeof value !== 'string' || value.length > 40) {
        return null;
    }

    const match =
        /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.exec(
            value,
        );

    if (!match || /[\r\n]/.test(value)) {
        return null;
    }

    const [, year, month, day, hour, minute, second] = match.map(Number);
    const monthLength = new Date(Date.UTC(year, month, 0)).getUTCDate();

    if (
        year < 1970 ||
        month < 1 ||
        month > 12 ||
        day < 1 ||
        day > monthLength ||
        hour > 23 ||
        minute > 59 ||
        second > 59
    ) {
        return null;
    }

    const parsed = Date.parse(value);

    return Number.isFinite(parsed) ? parsed : null;
}

function iso(value: string | null | undefined): string | null {
    const time = timestamp(value);

    return time === null ? null : new Date(time).toISOString();
}

export function adoptionCriteria(
    subject: AdoptionSubject,
    policy: AdoptionPolicy,
): AdoptionCriterion[] {
    const path = repositoryPath(subject.path);
    const evidence =
        subject.status === 'available' && path ? subject.evidence : null;
    const observedAt = iso(evidence?.observedAt);
    const unavailable =
        subject.status === 'deferred'
            ? 'Consulta adiada pelo limite do serviço.'
            : subject.status !== 'available' || !evidence
              ? 'Repositório indisponível.'
              : 'Data de coleta indisponível.';
    const ready = evidence && observedAt !== null;
    const criteria: AdoptionCriterion[] = [];
    const source = (suffix = '') =>
        evidence && path ? 'https://github.com/' + path + suffix : null;
    const add = (
        id: string,
        requirement: string,
        status: CriterionStatus,
        observation: string,
        suffix = '',
        collection = observedAt,
    ) =>
        criteria.push({
            id,
            requirement,
            status,
            observation,
            observedAt: collection,
            source: source(suffix),
        });

    if (policy.nonArchived) {
        const archived = ready ? evidence?.archived : null;
        add(
            'archived',
            'Não estar arquivado',
            archived === false
                ? 'met'
                : archived === true
                  ? 'notMet'
                  : 'unknown',
            archived === false
                ? 'Não arquivado.'
                : archived === true
                  ? 'Marcado como arquivado pelo GitHub.'
                  : ready
                    ? 'Estado de arquivamento não informado.'
                    : unavailable,
        );
    }

    function age(
        id: string,
        label: string,
        value: string | null | undefined,
        limit: AgeDays,
        suffix: string,
    ) {
        const requirement = label + ': até ' + limit + ' dias';
        const collected = timestamp(observedAt);
        const at = timestamp(value);

        if (!ready || collected === null || at === null || at > collected) {
            add(
                id,
                requirement,
                'unknown',
                ready
                    ? 'Data ausente, inválida ou posterior à coleta.'
                    : unavailable,
                suffix,
            );

            return;
        }

        const elapsed = collected - at;
        add(
            id,
            requirement,
            elapsed <= limit * dayMs ? 'met' : 'notMet',
            Math.ceil(elapsed / dayMs) +
                ' dias (arredondados para cima) · ' +
                new Date(at).toISOString(),
            suffix,
        );
    }

    if (policy.pushDays !== null) {
        age(
            'push',
            'Último push registrado',
            evidence?.pushedAt,
            policy.pushDays,
            '',
        );
    }

    if (policy.releaseDays !== null) {
        age(
            'release',
            'Release indicada pelo GitHub como latest',
            evidence?.latestRelease?.publishedAt,
            policy.releaseDays,
            '/releases',
        );
    }

    if (policy.licenses.length > 0) {
        const license = evidence?.license;
        const known =
            ready && typeof license === 'string' && isLicense(license);
        add(
            'license',
            'Licença declarada entre: ' + policy.licenses.join(', '),
            known
                ? policy.licenses.includes(license)
                    ? 'met'
                    : 'notMet'
                : 'unknown',
            known
                ? license
                : ready
                  ? 'Licença ausente, não reconhecida ou fora das opções verificáveis.'
                  : unavailable,
        );
    }

    if (policy.observedIssueReply) {
        const health = evidence?.health;
        const collection = iso(health?.observedAt);
        const responses = health?.responseResponded;
        const known =
            !!ready &&
            !!health &&
            health.windowDays === 90 &&
            collection !== null &&
            typeof responses === 'number' &&
            Number.isSafeInteger(responses) &&
            responses >= 0 &&
            Number.isSafeInteger(health.responseClassified) &&
            health.responseClassified >= responses;
        const complete =
            known &&
            health?.issuesPartial === false &&
            health.issuesInvalid === 0 &&
            health.responseUnknown === 0 &&
            health.responseClassified > 0;
        const status =
            known && typeof responses === 'number' && responses > 0
                ? 'met'
                : complete
                  ? 'notMet'
                  : 'unknown';
        add(
            'issueReply',
            'Observar ≥ 1 resposta de outra conta em issues recentes (90 dias)',
            status,
            status === 'met'
                ? responses +
                      ' issues com resposta observada de outra conta · ' +
                      (health?.responseClassified ?? 0) +
                      ' classificadas' +
                      (health?.issuesPartial ? ' · amostra parcial' : '') +
                      '.'
                : status === 'notMet'
                  ? 'Nenhuma resposta observada nas ' +
                    (health?.responseClassified ?? 0) +
                    ' issues classificadas; cobertura integral da consulta.'
                  : ready
                    ? 'Radar de issues não consultado, amostra inconclusiva ou sem issues elegíveis.'
                    : unavailable,
            '/issues',
            collection,
        );
    }

    return criteria;
}

/** The share fragment contains only a closed vocabulary. It never reaches PHP/GitHub. */
export function encodeAdoptionPolicy(policy: AdoptionPolicy): string {
    const query = new URLSearchParams();
    query.set('v', '1');
    query.set('a', policy.nonArchived ? '1' : '0');

    if (policy.pushDays !== null) {
        query.set('p', String(policy.pushDays));
    }

    if (policy.releaseDays !== null) {
        query.set('r', String(policy.releaseDays));
    }

    if (policy.licenses.length > 0) {
        query.set('l', policy.licenses.join(','));
    }

    query.set('i', policy.observedIssueReply ? '1' : '0');

    return '#adoption?' + query.toString();
}

export function decodeAdoptionPolicy(hash: string): AdoptionPolicy | null {
    if (
        !hash.startsWith('#adoption?') ||
        hash.length > 512 ||
        /%(?![0-9a-fA-F]{2})/.test(hash)
    ) {
        return null;
    }

    const query = new URLSearchParams(hash.slice(10));
    const keys = [...query.keys()];
    const a = query.get('a');
    const i = query.get('i');

    if (
        keys.some((key) => !['v', 'a', 'p', 'r', 'l', 'i'].includes(key)) ||
        new Set(keys).size !== keys.length ||
        query.get('v') !== '1' ||
        (a !== '0' && a !== '1') ||
        (i !== '0' && i !== '1')
    ) {
        return null;
    }

    const p = ageOption(query.get('p'));
    const r = ageOption(query.get('r'));

    if ((query.has('p') && p === null) || (query.has('r') && r === null)) {
        return null;
    }

    const rawLicenses = query.get('l');
    const licenses = rawLicenses === null ? [] : rawLicenses.split(',');

    if (
        licenses.length > adoptionLicenseOptions.length ||
        new Set(licenses).size !== licenses.length ||
        !licenses.every(isLicense)
    ) {
        return null;
    }

    return {
        nonArchived: a === '1',
        pushDays: p,
        releaseDays: r,
        licenses,
        observedIssueReply: i === '1',
    };
}

/** Rebuild the internal route and only the flags used by the current analysis. */
export function adoptionSharePath(
    kind: 'repository' | 'compare',
    paths: string[],
    policy: AdoptionPolicy,
    healthRequested: boolean,
    radarRequested: boolean,
): string | null {
    const validated = paths.map(repositoryPath);

    if (
        validated.some((path) => path === null) ||
        (kind === 'repository' && paths.length !== 1) ||
        (kind === 'compare' &&
            (paths.length < 2 ||
                paths.length > 3 ||
                new Set(paths.map((path) => path.toLowerCase())).size !==
                    paths.length))
    ) {
        return null;
    }

    const query = new URLSearchParams();

    if (kind === 'compare') {
        paths.forEach((path) => query.append('repos[]', path));
    }

    if (healthRequested) {
        query.set('health', '1');
    }

    if (radarRequested) {
        query.set('radar', '1');
    }

    return (
        (kind === 'compare' ? '/compare' : '/users/' + validated[0]) +
        (query.size ? '?' + query.toString() : '') +
        encodeAdoptionPolicy(policy)
    );
}

/** Keep output plain and prohibit Markdown/HTML control syntax in evidence text. */
export function markdownText(value: string): string {
    return Array.from(value, (character) => {
        const code = character.charCodeAt(0);

        if (
            code <= 0x1f ||
            (code >= 0x7f && code <= 0x9f) ||
            code === 0x061c ||
            code === 0x200e ||
            code === 0x200f ||
            (code >= 0x202a && code <= 0x202e) ||
            (code >= 0x2066 && code <= 0x2069)
        ) {
            return ' ';
        }

        return '\\&<>[]()\x60_*~#!|'.includes(character)
            ? '&#' + code + ';'
            : character;
    }).join('');
}

export function adoptionMarkdown(
    subjects: AdoptionSubject[],
    policy: AdoptionPolicy,
): string {
    const lines = [
        '# Repolux · Parecer de adoção',
        '',
        'Triagem baseada nos critérios escolhidos pelo usuário, não uma certificação de segurança, qualidade ou conformidade de licença.',
        'Dados públicos observados no GitHub. Sem pontuação, ranking ou recomendação automática. Revise os requisitos técnicos e os dados originais antes de decidir.',
        '',
    ];

    for (const subject of subjects.slice(0, 3)) {
        const path = repositoryPath(subject.path);

        if (path === null) {
            continue;
        }

        lines.push('## ' + markdownText(subject.path), '');
        const criteria = adoptionCriteria(subject, policy);

        if (criteria.length === 0) {
            lines.push('Nenhum critério habilitado.', '');
        }

        for (const criterion of criteria) {
            lines.push(
                '- **' +
                    criterionLabels[criterion.status] +
                    '** · ' +
                    markdownText(criterion.requirement),
                '  - Observação: ' + markdownText(criterion.observation),
                '  - Coleta UTC: ' + (criterion.observedAt ?? 'Não informada'),
            );

            if (criterion.source) {
                lines.push('  - [Fonte GitHub](' + criterion.source + ')');
            }
        }

        lines.push('');
    }

    lines.push(
        'Limitações: push pode ser em outra branch; release latest é a indicada pelo GitHub, não a prova de estabilidade; licença declarada não representa todas as dependências; respostas de terceiros não garantem suporte futuro.',
    );
    lines.push('');

    return lines.join('\n');
}
