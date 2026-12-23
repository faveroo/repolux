import type { ActivityBucket } from '@/types';

export type TimelineKind = 'issues' | 'pulls';
export type ActivityKey = 'created' | 'closed' | 'merged';

const day = 86_400_000;

function isCount(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 30
    );
}

function timestamp(value: unknown) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|\+00:00)$/.test(value)
    ) {
        return NaN;
    }

    const parsed = Date.parse(value);

    return Number.isFinite(parsed) &&
        new Date(parsed).toISOString().slice(0, 19) === value.slice(0, 19)
        ? parsed
        : NaN;
}

/** Missing, invalid and partial observations must never invent zeroes. */
export function timelineRows(
    input: readonly ActivityBucket[] | null | undefined,
    kind: TimelineKind,
): readonly ActivityBucket[] | null {
    if (!Array.isArray(input) || input.length !== 13) {
        return null;
    }

    let previousEnd: number | null = null;
    let created = 0;
    let finalized = 0;

    for (const [index, row] of input.entries()) {
        if (!row || typeof row !== 'object') {
            return null;
        }

        const start = timestamp(row.start);
        const end = timestamp(row.end);

        if (
            !Number.isFinite(start) ||
            !Number.isFinite(end) ||
            end - start !== (index === 0 ? 6 : 7) * day ||
            (previousEnd !== null && start !== previousEnd) ||
            !isCount(row.created) ||
            !isCount(row.closed) ||
            !isCount(row.merged) ||
            (kind === 'issues' && row.merged !== 0)
        ) {
            return null;
        }

        previousEnd = end;
        created += row.created;
        finalized += row.closed + row.merged;
    }

    return created <= 30 && finalized <= 30 ? input : null;
}

export function timelineScale(
    timelines: readonly (readonly ActivityBucket[] | null | undefined)[],
    kind: TimelineKind,
) {
    const values = timelines.flatMap(
        (timeline) =>
            timelineRows(timeline, kind)?.flatMap((row) => [
                row.created,
                row.closed,
                ...(kind === 'pulls' ? [row.merged] : []),
            ]) ?? [],
    );

    return Math.max(1, ...values);
}

export function timelineBarHeight(
    value: number,
    maximum: number,
    height: number,
) {
    if (
        !isCount(value) ||
        !Number.isFinite(maximum) ||
        maximum < 1 ||
        !Number.isFinite(height) ||
        height < 0
    ) {
        return null;
    }

    return (Math.min(value, maximum) / maximum) * height;
}
