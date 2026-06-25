<?php

namespace App\Services;

use App\DTOs\GithubDTO;
use App\DTOs\RepositoriesDTO;
use App\DTOs\RepositoryDTO;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class GithubService
{
    public string $url;

    public function __construct() {
        $this->url = config('services.github.url');
    }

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
                    'repos' => RepositoriesDTO::collect($userRepositories)
                ])->toArray();
            }   
        );
    }

    public function getRepository(string $username, string $repository): array
    {
        return Cache::remember(
            "github:user:{$username}:{$repository}",
            now()->addMinutes(5),
            function() use ($username, $repository) {
                $repositoryInfo = $this->getRepoInfo("{$username}/{$repository}");
                $repositoryLanguages = $this->getRepoLanguages("{$username}/{$repository}");

                return RepositoryDTO::from([
                    ...$repositoryInfo,
                    'languages' => $repositoryLanguages,
                    'total_count' => $this->getCommitCount($username, $repository)
                    ]
                )->toArray();
            }
        );
    }

    private function getUserInfo(string $username)
    {
        $response = $this->fetch()->get("users/{$username}");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Usuário não encontrado'
            ]);
        }

        return $response->json();
    }

    private function getTopRepositories(string $username)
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

    private function getRepoInfo(string $repoPath)
    {
        $response = $this->fetch()->get("/repos/{$repoPath}");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar repositório'
            ]);
        }

        return $response->json();
    }

    private function getRepoLanguages(string $repoPath)
    {
        $response = $this->fetch()->get("/repos/{$repoPath}/languages");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar linguagens'
            ]);
        }

        return $response->json();
    }

    private function fetch()
    {
        logger('------------------ Calling github api. ------------------');
        return Http::baseUrl($this->url)
            ->withToken(
                config('services.github.token')
            )->acceptJson();
    }

    public function getCommitCount(string $owner, string $name)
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
}
