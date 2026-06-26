<?php

namespace App\Services;

use App\DTOs\GithubDTO;
use App\DTOs\RepositoriesDTO;
use App\DTOs\RepositoryDTO;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class GithubService
{
    public string $url;

    public function __construct(public APICountsService $APICountsService)
    {
        $this->url = config('services.github.url');
    }

    /**
     * Summary of getProfile
     * @param string $username
     * @return array<string, mixed>
     */
    public function getProfile(string $username): array
    {
        return Cache::remember(
            "github:user:{$username}",
            now()->addMinutes(30),
            function () use ($username) {
                $userinfo = $this->getUserInfo($username);
                $userRepositories = $this->getTopRepositories($username);

                return GithubDTO::from([
                    ...$userinfo,
                    'repos' => RepositoriesDTO::collect($userRepositories),
                ])->toArray();
            }
        );
    }

    /**
     * Summary of getRepository
     * @param string $username
     * @param string $repository
     * @return array<string, mixed>
     */
    public function getRepository(string $username, string $repository): array
    {
        return Cache::remember(
            "github:user:{$username}:{$repository}",
            now()->addMinutes(20),
            function () use ($username, $repository) {
                $repositoryInfo = $this->getRepoInfo($username, $repository);
                $languages = collect(
                    $this->getRepoLanguages("{$username}/{$repository}")
                );

                $total = $languages->sum();

                $repositoryLanguages = $languages
                    ->map(fn ($bytes) => round(($bytes / $total) * 100, 2))
                    ->all();


                return RepositoryDTO::from([
                    ...$repositoryInfo,
                    'languages' => $repositoryLanguages,
                    'total_count' => $this->getCommitCount($username, $repository),
                    'latest_branch' => $this->getLatestUpdatedBranch($username, $repository)
                ]
                )->toArray();
            }
        );
    }

    private function getUserInfo(string $username): mixed
    {
        $response = $this->fetch()->get("users/{$username}");

        if ($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Usuário não encontrado',
            ]);
        }

        return $response->json();
    }

    private function getTopRepositories(string $username): mixed
    {
        $query = <<<'GRAPHQL'
            query($login: String!) {
            repositoryOwner(login: $login) {
                repositories(
                    first: 5,   
                    orderBy: {
                        field: STARGAZERS
                        direction: DESC
                }){
                    nodes {
                        id
                        name
                        description
                        stargazerCount
                        url
                        primaryLanguage {
                            name
                            }
                        }
                    }
                }
            }
        GRAPHQL;

        $response = $this->fetch()
            ->post('/graphql', [
                'query' => $query,
                'variables' => [
                    'login' => $username,
                ],
            ])
            ->throw()
            ->json();

        return data_get(
            $response,
            'data.repositoryOwner.repositories.nodes',
            []
        );
    }

    private function getRepoInfo(string $owner, string $name): mixed
    {
        $query = <<<'GRAPHQL'
            query($owner: String!, $name: String!) {
                repository(owner: $owner, name: $name) {
                    id
                    name
                    nameWithOwner
                    description
                    stargazerCount
                    forkCount
                    url
                    homepageUrl
                    defaultBranchRef {
                        name
                    }

                    issues(states: OPEN) {
                        totalCount
                    }

                    watchers {
                        totalCount
                    }

                    owner {
                        login
                        avatarUrl
                        url
                        ... on User {
                            name
                        }
                        ... on Organization {
                            name
                        }
                    }
                }
            }
        GRAPHQL;
        $response = $this->fetch()
            ->post('/graphql', [
                'query' => $query,
                'variables' => [
                    'owner' => $owner,
                    'name' => $name
                ]
            ]);

        if ($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar repositório',
            ]);
        }

        return data_get(
            $response,
            'data.repository'
        );
    }

    /**
     * Summary of getRepoLanguages
     * @param string $repoPath
     * @return array<string, int>
     */
    private function getRepoLanguages(string $repoPath): array
    {
        $response = $this->fetch()->get("/repos/{$repoPath}/languages");

        if ($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar linguagens',
            ]);
        }

        return $response->json();
    }
    
    private function getCommitCount(string $owner, string $name): mixed
    {
        $query = <<<'GRAPHQL'
        query($owner: String!, $repo: String!) {
            repository(owner: $owner, name: $repo) {
                defaultBranchRef {
                    target {
                        ... on Commit {
                            history {
                                totalCount
                            }
                        }
                    }
                }
            }
        }
        GRAPHQL;

        $response = $this->fetch()
            ->post('/graphql', [
                'query' => $query,
                'variables' => [
                    'owner' => $owner,
                    'repo' => $name,
                ],
            ])
            ->throw();

        return data_get(
            $response->json(),
            'data.repository.defaultBranchRef.target.history.totalCount',
            0
        );
    }
    
    public function getLatestUpdatedBranch(string $owner, string $name): ?string
    {
        $query = <<<'GRAPHQL'
        query($owner: String!, $repo: String!) {
            repository(owner: $owner, name: $repo) {
                refs(
                    refPrefix: "refs/heads/"
                    first: 100
                    orderBy: {
                        field: TAG_COMMIT_DATE
                        direction: DESC
                    }
                ) {
                    nodes {
                        name
                        target {
                            ...on Commit {
                                committedDate
                            }
                        }
                    }
                }
            }
        }
        GRAPHQL;

        $response = $this->fetch()
            ->post('/graphql', [
                'query' => $query,
                'variables' => [
                    'owner' => $owner,
                    'repo' => $name
                ]
            ])->throw();

        /** @var array<int, array{name: string, target: array{committedDate: string}}> $nodes */
        $nodes = data_get($response, 'data.repository.refs.nodes', []);

        $latest = collect(
            $nodes
        )->sortByDesc(
            fn ($branch) => data_get($branch, 'target.comittedDate')
        )->value('name');

        return $latest;
    }

    private function fetch(): PendingRequest
    {
        logger('------------------ Calling github api. ------------------');
        $this->APICountsService->count('github_api_calls:' . now()->format('Y-m-d-H'));

        return Http::baseUrl($this->url)
            ->withToken(
                config('services.github.token')
            )->acceptJson();
    }

}
