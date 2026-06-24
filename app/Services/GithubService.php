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

    public function getUserReposInfo(string $username)
    {
        $response = $this->fetch()->get("users/{$username}/repos");

        if($response->status() === 404) {
            throw ValidationException::withMessages([
                'username' => 'Erro ao procurar repostórios'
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
}
