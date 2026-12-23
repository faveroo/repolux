<?php

use App\Services\GithubService;
use Illuminate\Support\Facades\Http;

test('starter issue labels and metadata are opt-in and use the existing public query budget', function () {
    config()->set('services.github.token', 'synthetic-test-token');
    Http::preventStrayRequests();
    $repo = [
        'name' => 'hello-world', 'owner' => ['login' => 'octocat'],
        'isPrivate' => false, 'visibility' => 'PUBLIC',
        'hasIssuesEnabled' => true,
        'radarStarterIssues' => ['totalCount' => 0, 'nodes' => [], 'pageInfo' => ['hasNextPage' => false]],
        'radarHelpIssues' => ['totalCount' => 1, 'nodes' => [[
            'number' => 1, 'title' => 'Improve docs', 'state' => 'OPEN',
            'assignees' => ['totalCount' => 0],
            'comments' => ['totalCount' => 3],
        ]], 'pageInfo' => ['hasNextPage' => false]],
    ];
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => $repo]])
        ->push(['data' => ['repository' => $repo]])
        ->push(['data' => ['repository' => $repo]])
        ->push(['data' => ['repository' => $repo]])]);
    $service = app(GithubService::class);
    expect($service->getRepository('octocat', 'hello-world', false)['radar'])->toBeNull();
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'radarHelpIssues'));
    $radar = $service->getRepository('octocat', 'hello-world', false, false, true)['radar'];
    expect($radar['starterTotal'])->toBe(0)
        ->and($radar['helpTotal'])->toBe(1)
        ->and($radar['helpIssues'][0]['assigneeCount'])->toBe(0)
        ->and($radar['helpIssues'][0]['commentCount'])->toBe(3);
    expect($service->getRepository('octocat', 'hello-world', false, false, true)['radar'])->toBe($radar);
    Http::assertSentCount(4);
    Http::assertSent(fn ($request) => str_contains($request['query'], 'radarStarterIssues: issues(first: 10')
        && str_contains($request['query'], 'radarHelpIssues: issues(first: 10')
        && str_contains($request['query'], 'assignees { totalCount }')
        && str_contains($request['query'], 'labels: ["help wanted"]')
        && ! str_contains($request['query'], 'README.md'));
});
