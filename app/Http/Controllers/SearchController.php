<?php

namespace App\Http\Controllers;

use App\DTOs\RepositoryDTO;
use App\DTOs\RepositoriesDTO;
use App\DTOs\GithubDTO;
use App\Http\Requests\SearchRequest;
use App\Services\GithubService;
use Illuminate\Support\Arr;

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
        $userInfo = $githubService->getUserInfo($username);
        $userRepositories = $githubService->getTopRepositories($username);

        return inertia('profile', [
            'user' => GithubDTO::from([...$userInfo, 'repos' => RepositoriesDTO::collect($userRepositories)]),
        ]);
    }

    public function repository(
        string $username,
        string $repo,
        GithubService $githubService
    ) {
        $repoPath = "{$username}/{$repo}";
        $repoInfo = $githubService->getRepoInfo($repoPath);
        
        return inertia('repository', [
            'repo' => RepositoryDTO::from($repoInfo, ['total_count' => $githubService->getCommitCount($username, $repo)]),
        ]);
    }
}
