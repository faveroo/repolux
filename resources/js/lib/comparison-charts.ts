/** Safe chart geometry: missing or invalid values never become zero. */
export function observedNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? value
        : null;
}

export function comparisonScale(
    values: readonly unknown[],
    fixed?: number,
): number {
    return (
        fixed ??
        Math.max(1, ...values.map((value) => observedNumber(value) ?? 0))
    );
}

export function barPercent(value: unknown, maximum: number): number | null {
    const number = observedNumber(value);

    return number === null || !Number.isFinite(maximum) || maximum <= 0
        ? null
        : Math.min(100, (number / maximum) * 100);
}

/** Both zeroes are required. Missing data is not evidence of no activity. */
export function hasNoObservedIssueEvents(
    opened: unknown,
    closed: unknown,
): boolean {
    return opened === 0 && closed === 0;
}
