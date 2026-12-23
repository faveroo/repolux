import {
    timelineBarHeight,
    timelineRows,
    timelineScale,
} from '@/lib/activity-timeline';
import type { ActivityKey, TimelineKind } from '@/lib/activity-timeline';
import type {
    ActivityBucket,
    ContributionRadar,
    RepositoryHealth,
} from '@/types';

const series: Record<
    TimelineKind,
    { key: ActivityKey; label: string; color: string }[]
> = {
    issues: [
        { key: 'created', label: 'Criadas', color: '#79d7cc' },
        { key: 'closed', label: 'Encerradas', color: '#f1bd76' },
    ],
    pulls: [
        { key: 'created', label: 'Criados', color: '#79d7cc' },
        { key: 'merged', label: 'Mesclados', color: '#c7b1fa' },
        { key: 'closed', label: 'Sem merge', color: '#f1bd76' },
    ],
};

const shortDate = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
});
const fullDate = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'UTC',
});

const count = (value: number | null | undefined) =>
    value == null ? 'não disponível' : String(value);

type Props = {
    kind: TimelineKind;
    timeline: ActivityBucket[] | null | undefined;
    sampled: number | null | undefined;
    total: number | null | undefined;
    partial: boolean;
    excluded?: number | null;
    invalid?: number | null;
    title?: string;
    maximum?: number;
};

function ActivityTimeline({
    kind,
    timeline,
    sampled,
    total,
    partial,
    excluded,
    invalid,
    title,
    maximum,
}: Props) {
    const rows = timelineRows(timeline, kind);
    const fields = series[kind];
    const scale = Math.max(timelineScale([timeline], kind), maximum ?? 1);
    const plotHeight = 120;
    const plotWidth = 570;
    const left = 44;
    const top = 20;
    const baseline = top + plotHeight;
    const groupWidth = plotWidth / 13;
    const barWidth = fields.length === 2 ? 14 : 10;

    return (
        <section className="my-4 min-w-0 border-t border-current/15 pt-4">
            <h3>
                {title ??
                    (kind === 'issues'
                        ? 'Fluxo observado de issues'
                        : 'Fluxo observado de pull requests')}
            </h3>
            <p className="muted mt-2 text-sm">
                {count(sampled)} de {count(total)} registros consultados
                {partial ? ' · amostra parcial' : ''}. Janela de 90 dias (UTC),
                em 13 intervalos; o primeiro tem seis dias, os demais sete.
            </p>
            {kind === 'pulls' && (
                <p className="muted mt-1 text-xs">
                    Autores não elegíveis (bots ou desconhecidos):{' '}
                    {count(excluded)}. Registros inválidos: {count(invalid)}.
                </p>
            )}
            {!rows ? (
                <p role="status" className="muted mt-3 text-sm">
                    Série temporal indisponível. Não significa ausência de
                    atividade.
                </p>
            ) : (
                <figure className="mt-3 min-w-0">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        {fields.map(({ key, label, color }) => (
                            <span key={key} className="flex items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className="inline-block h-2 w-3 rounded-sm"
                                    style={{ background: color }}
                                />
                                {label}
                            </span>
                        ))}
                    </div>
                    <svg
                        aria-hidden="true"
                        className="mt-2 h-auto w-full"
                        viewBox="0 0 640 185"
                    >
                        {[0, scale].map((value) => {
                            const y = baseline - (value / scale) * plotHeight;

                            return (
                                <g key={value}>
                                    <line
                                        x1={left}
                                        x2={left + plotWidth}
                                        y1={y}
                                        y2={y}
                                        stroke="var(--border)"
                                    />
                                    <text
                                        x={left - 8}
                                        y={y + 5}
                                        textAnchor="end"
                                        fill="var(--muted)"
                                        fontSize="22"
                                    >
                                        {value}
                                    </text>
                                </g>
                            );
                        })}
                        {rows.map((row, index) => {
                            const center = left + (index + 0.5) * groupWidth;

                            return (
                                <g key={row.start}>
                                    <title>
                                        {fullDate.format(new Date(row.start))}
                                        {' UTC · '}
                                        {fields
                                            .map(
                                                ({ key, label }) =>
                                                    label + ': ' + row[key],
                                            )
                                            .join(' · ')}
                                    </title>
                                    {fields.map(({ key, color }, order) => {
                                        const height =
                                            timelineBarHeight(
                                                row[key],
                                                scale,
                                                plotHeight,
                                            ) ?? 0;
                                        const x =
                                            center -
                                            (fields.length * (barWidth + 2) -
                                                2) /
                                                2 +
                                            order * (barWidth + 2);

                                        return (
                                            <rect
                                                key={key}
                                                x={x}
                                                y={baseline - height}
                                                width={barWidth}
                                                height={height}
                                                rx="2"
                                                fill={color}
                                            />
                                        );
                                    })}
                                    {[0, 6, 12].includes(index) && (
                                        <text
                                            x={center}
                                            y={baseline + 27}
                                            textAnchor="middle"
                                            fill="var(--muted)"
                                            fontSize="20"
                                        >
                                            {shortDate.format(
                                                new Date(row.start),
                                            )}
                                        </text>
                                    )}
                                </g>
                            );
                        })}
                    </svg>
                    {rows.every((row) =>
                        fields.every(({ key }) => row[key] === 0),
                    ) && (
                        <p className="muted text-xs">
                            Nenhum evento observado nesta janela e amostra.
                        </p>
                    )}
                    <figcaption className="muted mt-2 text-xs">
                        Contagens dos registros retornados pela API do GitHub,
                        não de todo o histórico. Encerramentos podem ser de
                        registros criados antes da janela. Reaberturas e
                        encerramentos anteriores não são reconstruídos. Não é
                        uma série do backlog.
                        {maximum != null
                            ? ' Escala comum entre os projetos; datas relativas à coleta de cada um.'
                            : ''}
                    </figcaption>
                    <details className="mt-3 text-sm">
                        <summary className="cursor-pointer font-medium">
                            Ver valores e intervalos
                        </summary>
                        <div className="mt-2 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <caption className="sr-only">
                                    Contagens por intervalo de atividade UTC
                                </caption>
                                <thead>
                                    <tr className="border-b border-current/15">
                                        <th scope="col" className="p-2">
                                            Intervalo UTC
                                        </th>
                                        {fields.map(({ key, label }) => (
                                            <th
                                                scope="col"
                                                key={key}
                                                className="p-2 text-right"
                                            >
                                                {label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row) => (
                                        <tr
                                            key={row.start}
                                            className="border-b border-current/10"
                                        >
                                            <th
                                                scope="row"
                                                className="p-2 font-normal"
                                            >
                                                <time dateTime={row.start}>
                                                    {fullDate.format(
                                                        new Date(row.start),
                                                    )}
                                                </time>
                                                {' até '}
                                                <time dateTime={row.end}>
                                                    {fullDate.format(
                                                        new Date(row.end),
                                                    )}
                                                </time>
                                            </th>
                                            {fields.map(({ key }) => (
                                                <td
                                                    key={key}
                                                    className="p-2 text-right tabular-nums"
                                                >
                                                    {row[key]}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="muted mt-2 text-xs">
                            Cada intervalo inclui o início e exclui o fim,
                            exceto o último, que inclui a coleta.
                        </p>
                    </details>
                </figure>
            )}
        </section>
    );
}

export function IssueTimeline({
    health,
    title,
    maximum,
}: {
    health: RepositoryHealth | null | undefined;
    title?: string;
    maximum?: number;
}) {
    return (
        <ActivityTimeline
            kind="issues"
            timeline={health?.timeline}
            sampled={health?.issuesRead}
            total={health?.issuesTotal}
            partial={health?.issuesPartial ?? true}
            title={title}
            maximum={maximum}
        />
    );
}

export function PullTimeline({
    radar,
    title,
    maximum,
}: {
    radar: ContributionRadar | null | undefined;
    title?: string;
    maximum?: number;
}) {
    return (
        <ActivityTimeline
            kind="pulls"
            timeline={radar?.timeline}
            sampled={radar?.pullsObserved}
            total={radar?.pullsTotal}
            partial={radar?.pullsPartial ?? true}
            excluded={radar?.authorsExcluded}
            invalid={radar?.invalidPulls}
            title={title}
            maximum={maximum}
        />
    );
}
