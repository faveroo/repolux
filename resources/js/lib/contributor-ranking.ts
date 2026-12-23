export function contributionShare(
    commits: number,
    observed: number | null,
): number | null {
    if (
        observed === null ||
        !Number.isInteger(observed) ||
        observed <= 0 ||
        !Number.isInteger(commits) ||
        commits < 0 ||
        commits > observed
    ) {
        return null;
    }

    return (commits / observed) * 100;
}
