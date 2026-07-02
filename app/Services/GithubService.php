<?php

namespace App\Services;

use App\DTOs\GithubDTO;
use App\DTOs\RepositoriesDTO;
use App\DTOs\RepositoryDTO;
use App\Services\Managers\GithubTokenManager;
use Carbon\Carbon;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class GithubService
{
    public string $url;

    public function __construct(
        public APICountsService $APICountsService,
        public GithubTokenManager $githubTokenManager
        )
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
            now()->addSeconds(5),
            function () use ($username) {
                $userinfo = $this->getUserInfo($username);
                $userRepositories = $this->getTopRepositories($username);

                if(is_null($userinfo)) {
                    throw ValidationException::withMessages([
                        'username' => 'User not found',
                    ]);
                }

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
            now()->addSeconds(5),
            function () use ($username, $repository) {
                $repositoryInfo = $this->getRepoInfo($username, $repository);

                $languages = collect(
                    $this->getRepoLanguages("{$username}/{$repository}")
                )->take(8);

                $total = $languages->sum();

                $repositoryLanguages = $languages
                    ->map(fn ($bytes) => round(($bytes / $total) * 100, 2))
                    ->all();


                return RepositoryDTO::from([
                    ...$repositoryInfo,
                    'languages' => $repositoryLanguages,
                    'latest_branch' => $this->getLatestUpdatedBranch($username, $repository)
                ]
                )->toArray();
            }
        );
    }

    private function getUserInfo(string $username): mixed
    {
        $query = <<<'GRAPHQL'
        query($login: String!) {
            repositoryOwner(login: $login) {
                __typename

                login
                avatarUrl

                ... on User {
                    name
                    company
                    location
                    bio
                    createdAt

                    followers {
                        totalCount
                    }

                    following {
                        totalCount
                    }

                    repositories(
                        ownerAffiliations: OWNER
                        privacy: PUBLIC
                    ) {
                        totalCount
                    }

                    organizations(first: 100) {
                        totalCount
                        nodes {
                            login
                            name
                            avatarUrl
                            url
                        }
                    }
                }

                ... on Organization {
                    name
                    description
                    location
                    createdAt

                    repositories(
                        ownerAffiliations: OWNER
                        privacy: PUBLIC
                    ) {
                        totalCount
                    }
                }
            }
        }
        GRAPHQL;
        $response = $this->execute($query, ['login' => $username]);
        return data_get(
            $response,
            'data.repositoryOwner'
        );
    }
    private function getTopRepositories(string $username): mixed
    {
        $query = <<<'GRAPHQL'
            query($login: String!) {
            repositoryOwner(login: $login) {
                repositories(
                first: 10
                orderBy: {
                    field: STARGAZERS
                    direction: DESC
                }
                ) {
                nodes {
                    id
                    name
                    description
                    stargazerCount
                    url
                    owner {
                    login
                    avatarUrl
                    }
                    primaryLanguage {
                    name
                    }
                }
                }
            }
            }
        GRAPHQL;

        $response = $this->execute($query, ['login' => $username]);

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
                        target {
                        ... on Commit {
                                history {
                                    totalCount
                                }
                            }
                        }
                    }
                        
                    object(expression: "HEAD:README.md") {
                        ... on Blob {
                            text
                        }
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
        $response = $this->execute($query, [
            'owner' => $owner,
            'name' => $name,
        ]);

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
        try {
            return $this->execute("repos/{$repoPath}/languages");
        } catch (ValidationException $e) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar linguagens',
            ]);
        }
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

        $response = $this->execute($query, [
            'owner' => $owner,
            'repo' => $name,
        ]);

        /** @var array<int, array{name: string, target: array{committedDate: string}}> $nodes */
        $nodes = data_get($response, 'data.repository.refs.nodes', []);

        $latest = collect(
            $nodes
        )->sortByDesc('target.committedDate')->pluck('name')->first();

        return $latest;
    }

    private function fetch(string $token): PendingRequest
    {
        logger('------------------ Calling github api. ------------------');
        $this->APICountsService->count('github_api_calls:' . now()->format('Y-m-d-H'));

        return Http::baseUrl($this->url)
            ->withToken(
                $token
            )->acceptJson();
    }

    private function execute(
        string $query,
        array $variables = [],
        string $method = 'GET'
    ): array {
        $isGraphQL = str_contains($query, '{') || str_starts_with(trim($query), 'query') || str_starts_with(trim($query), 'mutation');
        $tokens = config('services.github.tokens');

        foreach ($tokens as $_) {
            $token = $this->githubTokenManager->getToken();
            try {
                $request = $this->fetch($token);

                if ($isGraphQL) {
                    $response = $request->post('graphql', [
                        'query' => $query,
                        'variables' => $variables,
                    ]);
                } else {
                    $path = ltrim($query, '/');
                    if (strtoupper($method) === 'GET') {
                        $response = $request->get($path, $variables);
                    } else {
                        $response = $request->send($method, $path, [
                            'json' => $variables,
                        ]);
                    }
                }

                $remaining = (int) $response->header('X-RateLimit-Remaining');
                $resetAt = $response->header('X-RateLimit-Reset');

                $this->githubTokenManager->updateRemaining($token, $remaining);

                if ($response->successful()) {
                    $json = $response->json();

                    if ($isGraphQL && isset($json['errors']) && collect($json['errors'])->contains(
                        fn ($error) => str_contains(
                            strtolower($error['message'] ?? ''),
                            'rate limit'
                        )
                    )) {
                        if ($resetAt) {
                            $this->githubTokenManager->markExhausted(
                                $token,
                                Carbon::createFromTimestamp((int) $resetAt)->toDateTimeString()
                            );
                        }
                        continue;
                    }

                    return $json;
                }

                if (($response->status() === 403 || $response->status() === 429) && $remaining <= 0) {
                    if ($resetAt) {
                        $this->githubTokenManager->markExhausted(
                            $token,
                            Carbon::createFromTimestamp((int) $resetAt)->toDateTimeString()
                        );
                    }
                    continue;
                }

                if ($response->status() === 404) {
                    throw ValidationException::withMessages([
                        'username' => 'Recurso não encontrado no GitHub',
                    ]);
                }

                $response->throw();
            } catch (ValidationException $e) {
                throw $e;
            } catch (Throwable $e) {
                logger()->warning(
                    'Github Token failed',
                    [
                        'token' => substr($token, 0, 8) . '...',
                        'error' => $e->getMessage(),
                    ]
                );

                continue;
            }
        }

        throw new RuntimeException(
            'Todos os tokens GitHub estão indisponíveis.'
        );
    }

}
