import { useId, useState } from 'react';
import {
    adoptionAgeOptions,
    adoptionCriteria,
    adoptionLicenseOptions,
    adoptionMarkdown,
    adoptionSharePath,
    criterionLabels,
    illustrativePolicy,
} from '@/lib/adoption-brief';
import type {
    AdoptionPolicy,
    AdoptionSubject,
    CriterionStatus,
} from '@/lib/adoption-brief';

type Props = {
    subjects: AdoptionSubject[];
    policy: AdoptionPolicy;
    onChange: (policy: AdoptionPolicy) => void;
    kind: 'repository' | 'compare';
    healthRequested: boolean;
    radarRequested: boolean;
    onLoadHealth?: () => void;
    processing?: boolean;
};

function AgeSelect({
    label,
    value,
    onChange,
}: {
    label: string;
    value: AdoptionPolicy['pushDays'];
    onChange: (value: AdoptionPolicy['pushDays']) => void;
}) {
    return (
        <label className="adoption-age">
            <span>{label}</span>
            <select
                value={value === null ? '' : String(value)}
                onChange={(event) =>
                    onChange(
                        adoptionAgeOptions.find(
                            (days) => String(days) === event.target.value,
                        ) ?? null,
                    )
                }
            >
                <option value="">Não exigir</option>
                {adoptionAgeOptions.map((days) => (
                    <option key={days} value={days}>
                        Até {days} dias
                    </option>
                ))}
            </select>
        </label>
    );
}

function StatusMark({ status }: { status: CriterionStatus }) {
    return (
        <span className={'adoption-status adoption-status-' + status}>
            {status === 'met' ? '✓' : status === 'notMet' ? '×' : '?'}{' '}
            {criterionLabels[status]}
        </span>
    );
}

export function AdoptionBrief({
    subjects,
    policy,
    onChange,
    kind,
    healthRequested,
    radarRequested,
    onLoadHealth,
    processing,
}: Props) {
    const headingId = useId();
    const [notice, setNotice] = useState('');
    const [fallback, setFallback] = useState<string | null>(null);
    const brief = adoptionMarkdown(subjects, policy);
    const sharePath = adoptionSharePath(
        kind,
        subjects.map((subject) => subject.path),
        policy,
        healthRequested,
        radarRequested,
    );
    const anyCriteria = subjects.some(
        (subject) => adoptionCriteria(subject, policy).length > 0,
    );

    async function copy(value: string, label: string) {
        setFallback(null);

        try {
            await navigator.clipboard.writeText(value);
            setNotice(label + ' copiado.');
        } catch {
            setFallback(value);
            setNotice('Selecione e copie o texto abaixo.');
        }
    }

    function download() {
        const blob = new Blob([brief], {
            type: 'text/markdown;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'repolux-parecer.md';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice('Parecer Markdown preparado para download.');
    }

    return (
        <section className="adoption-brief" aria-labelledby={headingId}>
            <div className="adoption-intro">
                <div>
                    <p className="eyebrow">DECISION BRIEF</p>
                    <h2 id={headingId}>Parecer de adoção</h2>
                    <p className="muted">
                        Defina o que o projeto precisa atender. Confira cada
                        requisito e a evidência disponível antes de escolher uma
                        dependência ou ferramenta.
                    </p>
                </div>
                <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                        onChange({ ...illustrativePolicy, licenses: [] })
                    }
                >
                    Restaurar critérios de exemplo
                </button>
            </div>

            <fieldset className="panel adoption-policy">
                <legend>1. Seus critérios</legend>
                <p className="muted text-sm">
                    O ponto de partida é ilustrativo: não arquivado e último
                    push em até 180 dias. Ajuste à sua necessidade; não existe
                    limite universal para um projeto viável.
                </p>
                <div className="adoption-controls">
                    <label className="adoption-check">
                        <input
                            type="checkbox"
                            checked={policy.nonArchived}
                            onChange={(event) =>
                                onChange({
                                    ...policy,
                                    nonArchived: event.target.checked,
                                })
                            }
                        />
                        <span>Não estar arquivado</span>
                    </label>
                    <AgeSelect
                        label="Último push registrado"
                        value={policy.pushDays}
                        onChange={(pushDays) =>
                            onChange({ ...policy, pushDays })
                        }
                    />
                    <AgeSelect
                        label="Release indicada como latest"
                        value={policy.releaseDays}
                        onChange={(releaseDays) =>
                            onChange({ ...policy, releaseDays })
                        }
                    />
                    <label className="adoption-check">
                        <input
                            type="checkbox"
                            checked={policy.observedIssueReply}
                            onChange={(event) =>
                                onChange({
                                    ...policy,
                                    observedIssueReply: event.target.checked,
                                })
                            }
                        />
                        <span>
                            ≥ 1 resposta de outra conta observada em issues
                            criadas nos últimos 90 dias
                        </span>
                    </label>
                </div>
                {policy.observedIssueReply &&
                    !healthRequested &&
                    onLoadHealth && (
                        <div className="adoption-optin">
                            <p className="muted text-sm">
                                Este requisito precisa da análise de saúde. A
                                avaliação permanece inconclusiva até a consulta
                                opcional.
                            </p>
                            <button
                                type="button"
                                className="secondary"
                                disabled={processing}
                                onClick={onLoadHealth}
                            >
                                {processing
                                    ? 'Consultando…'
                                    : 'Carregar análise de saúde'}
                            </button>
                        </div>
                    )}
                <details className="adoption-licenses">
                    <summary>
                        Licenças declaradas permitidas ·{' '}
                        {policy.licenses.length === 0
                            ? 'Não exigir'
                            : policy.licenses.length + ' selecionadas'}
                    </summary>
                    <p className="muted mb-3 text-sm">
                        Escolha os identificadores SPDX de seu interesse.
                        Nenhuma seleção desativa o requisito. Não é uma análise
                        jurídica nem inclui licenças de dependências.
                    </p>
                    <div className="adoption-license-grid">
                        {adoptionLicenseOptions.map((license) => (
                            <label className="adoption-check" key={license}>
                                <input
                                    type="checkbox"
                                    checked={policy.licenses.includes(license)}
                                    onChange={(event) =>
                                        onChange({
                                            ...policy,
                                            licenses: event.target.checked
                                                ? [...policy.licenses, license]
                                                : policy.licenses.filter(
                                                      (item) =>
                                                          item !== license,
                                                  ),
                                        })
                                    }
                                />
                                <span>{license}</span>
                            </label>
                        ))}
                    </div>
                </details>
            </fieldset>
            <div className="adoption-results-heading">
                <h3>2. Evidências por projeto</h3>
                <p className="muted text-sm">
                    Os critérios são independentes, sem nota ou ranking. Um
                    resultado inconclusivo exige verificação, não reprovação.
                </p>
            </div>
            {!anyCriteria && (
                <p role="status" className="panel">
                    Selecione pelo menos um requisito para gerar seu parecer.
                </p>
            )}
            <div className="adoption-projects">
                {subjects.map((subject) => {
                    const criteria = adoptionCriteria(subject, policy);

                    return (
                        <article
                            className="adoption-project panel"
                            key={subject.path}
                        >
                            <h4>{subject.path}</h4>
                            {subject.status !== 'available' && (
                                <p className="muted mt-2 text-sm">
                                    {subject.status === 'deferred'
                                        ? 'Consulta adiada pelo limite do serviço.'
                                        : 'Não encontrado ou não público.'}
                                </p>
                            )}
                            {criteria.length > 0 && (
                                <>
                                    <dl className="adoption-summary">
                                        {(
                                            [
                                                'met',
                                                'notMet',
                                                'unknown',
                                            ] as const
                                        ).map((status) => (
                                            <div key={status}>
                                                <dt>
                                                    <StatusMark
                                                        status={status}
                                                    />
                                                </dt>
                                                <dd>
                                                    {
                                                        criteria.filter(
                                                            (criterion) =>
                                                                criterion.status ===
                                                                status,
                                                        ).length
                                                    }
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <ul className="adoption-evidence">
                                        {criteria.map((criterion) => (
                                            <li key={criterion.id}>
                                                <StatusMark
                                                    status={criterion.status}
                                                />
                                                <h5>{criterion.requirement}</h5>
                                                <p>{criterion.observation}</p>
                                                <p className="muted text-xs">
                                                    Coleta UTC:{' '}
                                                    {criterion.observedAt ? (
                                                        <time
                                                            dateTime={
                                                                criterion.observedAt
                                                            }
                                                        >
                                                            {
                                                                criterion.observedAt
                                                            }
                                                        </time>
                                                    ) : (
                                                        'Não informada'
                                                    )}
                                                </p>
                                                {criterion.source && (
                                                    <a
                                                        href={criterion.source}
                                                        className="text-sm underline"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        Ver fonte no GitHub
                                                    </a>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </article>
                    );
                })}
            </div>
            <div className="panel adoption-export">
                <h3>3. Leve as evidências à sua decisão</h3>
                <p className="muted text-sm">
                    O Markdown contém os resultados e as respectivas datas de
                    coleta. O link compartilha apenas repositórios, consultas
                    escolhidas e os critérios; ao abrir, os dados poderão ser
                    atualizados.
                </p>
                <div className="adoption-export-actions">
                    <button
                        type="button"
                        className="primary"
                        disabled={!anyCriteria}
                        onClick={() => copy(brief, 'Parecer Markdown')}
                    >
                        Copiar parecer
                    </button>
                    <button
                        type="button"
                        className="secondary"
                        disabled={!anyCriteria}
                        onClick={download}
                    >
                        Baixar Markdown
                    </button>
                    <button
                        type="button"
                        className="secondary"
                        disabled={!sharePath}
                        onClick={() => {
                            if (sharePath) {
                                void copy(
                                    window.location.origin + sharePath,
                                    'Link dos critérios',
                                );
                            }
                        }}
                    >
                        Copiar link dos critérios
                    </button>
                </div>
                <p aria-live="polite" role="status" className="muted text-sm">
                    {notice}
                </p>
                {fallback !== null && (
                    <label>
                        Texto para copiar manualmente
                        <textarea
                            className="adoption-copy"
                            readOnly
                            rows={6}
                            value={fallback}
                            onFocus={(event) => event.target.select()}
                        />
                    </label>
                )}
            </div>
            <details className="muted text-sm">
                <summary>Limites desta avaliação</summary>
                <p className="mt-2">
                    Último push é um dado do repositório e pode ocorrer em
                    qualquer branch. A release latest é a indicada pelo GitHub;
                    ausência de release não prova abandono. Licença declarada
                    não certifica direitos de uso nem cobre dependências.
                    Respostas observadas vêm da amostra de até 30 issues e cinco
                    comentários por issue, não de um SLA de suporte. Valores não
                    classificáveis ficam inconclusivos. A evidência não
                    certifica segurança, qualidade ou adequação funcional.
                </p>
                <a
                    href="https://www.chaoss.community/practitioner-guide-viability/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                >
                    Referência de viabilidade: CHAOSS
                </a>
            </details>
        </section>
    );
}
