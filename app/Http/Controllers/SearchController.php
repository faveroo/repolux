<?php

namespace App\Http\Controllers;

use App\Http\Requests\SearchRequest;
use App\Services\GithubService;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;

class SearchController extends Controller
{
    public function search(SearchRequest $request): RedirectResponse
    {
        return redirect()->route('user.profile', [
            'username' => $request->username,
        ]);
    }

    public function profile(
        string $username,
        GithubService $githubService
    ): Response {
        return inertia('profile', [
            'user' => $githubService->getProfile($username),
        ]);
    }

    public function repository(
        string $username,
        string $repo,
        GithubService $githubService
    ): Response {
        $searchedUser = request('searchedUser');

        return inertia('repository', [
            'repo' => $githubService->getRepository($username, $repo),
            'searchedUser' => $searchedUser
        ]);
    }
}
