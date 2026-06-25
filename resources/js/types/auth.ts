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
        avatar_url: string,
        company?: string,
        location?: string,
        bio?: string,
        followers: number,
        following: number,
        public_repos: number,
        repos: Repos[],
        created_at?: string
    },
    repo?: RepositoryType
}

type Repos = {
    id: number,
    name: string,
    url: string,
    description: string,
    primaryLanguage: {
        name: string
    },
    stargazerCount: number
}

export type RepositoryType = {
    id: number;
    name: string;
    full_name: string;
    description: string | null;
    languages: Record<string, number>;
    stargazers_count: number;
    forks_count: number;
    watchers_count: number;
    open_issues_count: number;
    html_url: string;
    homepage: string | null;
    default_branch: string;
    total_count: number;
    latest_branch: string;
    owner: {
        login: string;
    };
}
