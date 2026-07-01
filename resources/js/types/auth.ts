// export type User = {
//     id: number;
//     name: string;
//     email: string;
//     avatar?: string;
//     email_verified_at: string | null;
//     created_at: string;
//     updated_at: string;
//     [key: string]: unknown; // This allows for additional properties...
// };

// export type Auth = {
//     user: User;
// };

export type PageProps = {
    user: {
        login: string,
        name: string,
        avatarUrl: string,
        company?: string,
        location?: string,
        bio?: string,
        followers: {
            totalCount: number,
        },
        following: {
            totalCount: number,
        },
        repositories: {
            totalCount: number,
        },
        repos: Repos[],
        organizations: {
            totalCount: number,
            nodes: {
                login: string,
                name: string|null,
                avatarUrl: string,
                url: string
            }[]
        },
        createdAt?: string
    },
}

type Repos = {
    id: number,
    name: string,
    url: string,
    description: string,
    primaryLanguage: {
        name: string
    },
    stargazerCount: number,
    owner: {
        login: string,
        avatarUrl: string,
    }
}

export type RepositoryType = {
    repo: {
        id: number;
        name: string;
        nameWithOwner: string;
        description: string | null;
        languages: Record<string, number>;
        stargazerCount: number;
        forkCount: number;
        watchers: {
            totalCount: number
        };
        issues: {
            totalCount: number
        };
        url: string;
        homepageUrl: string | null;
        defaultBranchRef: {
            name: string;
            target: {
                history: {
                    totalCount: number
                }
            }
        };
        latest_branch: string;
        owner: {
            login: string;
        };
        object: {
            text: string | null;
        };
    };
    searchedUser?: string
}
