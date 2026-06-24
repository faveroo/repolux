<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class GithubService
{
    public string $url;

    public function __construct() {
        $this->url = config('services.github.url');
    }

    public function getUserInfo(string $username)
    {
        $response = $this->fetch()->get("users/{$username}");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Usuário não encontrado'
            ]);
        }

        return $response->json();
    }

    public function getTopRepositories(string $username)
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

    public function getRepoInfo(string $repoPath)
    {
        $response = $this->fetch()->get("/repos/{$repoPath}");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar repositório'
            ]);
        }

        return $response->json();
    }

    private function fetch()
    {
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
