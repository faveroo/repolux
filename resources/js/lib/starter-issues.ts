export type StarterIssue = {
    number: number;
    title: string;
    updatedAt?: string | null;
    assigneeCount?: number | null;
    commentCount?: number | null;
};

export type AssignmentFilter = 'all' | 'unassigned' | 'assigned' | 'unknown';
export type IssueSort = 'updated' | 'comments' | 'sample';

function count(value: unknown): number | null {
    if (typeof value !== 'number') {
        return null;
    }

    return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function assignmentStatus(issue: StarterIssue): AssignmentFilter {
    const value = count(issue.assigneeCount);

    return value === null ? 'unknown' : value === 0 ? 'unassigned' : 'assigned';
}

function updateTime(issue: StarterIssue): number | null {
    if (!issue.updatedAt) {
        return null;
    }

    const date = Date.parse(issue.updatedAt);

    return Number.isFinite(date) ? date : null;
}

function descendingUnknownLast(a: number | null, b: number | null) {
    if (a === null) {
        return b === null ? 0 : 1;
    }

    if (b === null) {
        return -1;
    }

    return b - a;
}

// Filters and ordering only apply to the returned sample. No extra fetches.
export function filterStarterIssues(
    issues: readonly StarterIssue[],
    assignment: AssignmentFilter,
    sort: IssueSort,
): StarterIssue[] {
    const result = issues.filter(
        (issue) =>
            assignment === 'all' || assignmentStatus(issue) === assignment,
    );

    if (sort === 'updated') {
        return result.sort((a, b) =>
            descendingUnknownLast(updateTime(a), updateTime(b)),
        );
    }

    if (sort === 'comments') {
        return result.sort((a, b) =>
            descendingUnknownLast(count(a.commentCount), count(b.commentCount)),
        );
    }

    return result;
}
