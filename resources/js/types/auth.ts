export type ActivityBucket = {
    start: string;
    end: string;
    created: number;
    closed: number;
    merged: number;
};

export type ContributionRadar = {
    windowDays: number;
    observedAt: string;
    timeline?: ActivityBucket[] | null;
    pullsObserved: number | null;
    pullsTotal: number | null;
    pullsPartial: boolean;
    authorsExcluded: number | null;
    invalidPulls: number | null;
    eligibleRecent: number | null;
    eligibleOlder: number | null;
    finalizedRecent: number | null;
    merged: number | null;
    closedWithoutMerge: number | null;
    acceptancePercent: number | null;
    responseMedianHours: number | null;
    responded: number;
    responseLimited: number;
    unanswered: number | null;
    responseUnknown: number | null;
    starterTotal: number | null;
    starterPartial: boolean;
    starterIssues: { number: number; title: string }[];
};

export type RepositoryHealth = {
    windowDays: number;
    observedAt: string;
    timeline?: ActivityBucket[] | null;
    issuesObserved: number | null;
    issuesRead: number | null;
    issuesCreatedRecent: number | null;
    issuesCreatedOlder: number | null;
    issuesInvalid: number | null;
    issuesTotal: number | null;
    issuesPartial: boolean;
    opened: number | null;
    closed: number | null;
    net: number | null;
    resolutionMedianDays: number | null;
    resolvedSample: number;
    noResponsePercent: number | null;
    responseResponded: number | null;
    responseUnanswered: number | null;
    responseClassified: number;
    responseUnknown: number;
    commitsObserved: number | null;
    commitsIdentified: number;
    commitsPartial: boolean;
    contributorsForHalf: number | null;
    releaseSample: number;
    releaseMedianDays: number | null;
    releasesPartial: boolean;
};

export type PageProps = {
    user: {
        observedAt?: string | null;
        __typename?: 'User' | 'Organization';
        login: string;
        name: string | null;
        avatarUrl: string | null;
        company?: string;
        location?: string;
        bio?: string;
        followers: {
            totalCount: number;
        };
        following: {
            totalCount: number;
        };
        repositories: {
            totalCount: number | null;
        };
        repos: Repos[];
        organizations: {
            totalCount: number;
            nodes: {
                login: string;
                name: string | null;
                avatarUrl: string;
                url: string;
            }[];
        } | null;
        createdAt?: string;
    };
};

export type RepositoryEvidence = {
    isFork?: boolean;
    isArchived?: boolean;
    updatedAt?: string | null;
    pushedAt?: string | null;
    licenseInfo?: { spdxId: string | null; name: string } | null;
    forkCount?: number;
};

export type Repos = RepositoryEvidence & {
    id: number;
    name: string;
    url: string;
    description: string | null;
    primaryLanguage: {
        name: string;
    } | null;
    stargazerCount: number;
    owner: {
        login: string;
        avatarUrl: string;
    };
};

export type RepositoryType = {
    repo:
        | (RepositoryEvidence & {
              id: number;
              name: string;
              nameWithOwner: string;
              observedAt?: string | null;
              description: string | null;
              languages: Record<string, number>;
              stargazerCount: number;
              forkCount: number;
              watchers: {
                  totalCount: number;
              };
              issues: {
                  totalCount: number;
              };
              url: string;
              homepageUrl: string | null;
              defaultBranchRef: {
                  name: string;
                  target: {
                      history: {
                          totalCount: number;
                      };
                  };
              } | null;
              radar?: ContributionRadar | null;
              health?: RepositoryHealth | null;
              latestRelease?: {
                  tagName: string;
                  publishedAt: string | null;
              } | null;
              owner: {
                  login: string;
              };
              object: {
                  text: string | null;
              } | null;
          })
        | null;
    searchedUser?: string;
};

export type Auth = { user?: unknown };
