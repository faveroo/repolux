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
    }
}

type Repos = {
    id: number,
    name: string,
    html_url: string,
    description: string,
    fork: boolean,
    language: string,
    stargazers_count: number
}
