<?php

namespace App\Http\Controllers;

use App\DTOs\RepositoryDTO;
use App\DTOs\RepositoriesDTO;
use App\DTOs\GithubDTO;
use App\Http\Requests\SearchRequest;
use App\Services\GithubService;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;

class SearchController extends Controller
{
    public function search(SearchRequest $request)
    {
        return redirect()->route('user.profile', [
            'username' => $request->username
        ]);
    }

    public function profile(
        string $username,
        GithubService $githubService
    ) {
        return inertia('profile', [
            'user' => $githubService->getProfile($username),
        ]);
    }

    public function repository(
        string $username,
        string $repo,
        GithubService $githubService
    ) {
        return inertia('repository', [
            'repo' => $githubService->getRepository($username, $repo),
        ]);
    }
}
