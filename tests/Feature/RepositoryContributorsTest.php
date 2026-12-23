<?php

use App\Services\GithubService;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpKernel\Exception\HttpException;

beforeEach(function () {
    config()->set('services.github.token', 'synthetic-test-token');
    Http::preventStrayRequests();
});

function publicContributorRepo(array $overrides = []): array
{
    return array_replace([
        'name' => 'hello-world',
        'owner' => ['login' => 'octocat'],
        'isPrivate' => false,
        'visibility' => 'PUBLIC',
        'defaultBranchRef' => ['name' => 'main', 'target' => ['history' => [
            'totalCount' => 1, 'pageInfo' => ['hasNextPage' => false], 'nodes' => [[
                'oid' => str_repeat('a', 40),
                'committedDate' => '2026-12-21T01:00:00Z',
                'author' => ['user' => ['login' => 'sample-author']],
            ]],
        ]]],
    ], $overrides);
}

test('leaderboard is separately guarded cached and opt-in, without contact or profile data', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicContributorRepo()]])
        ->push(['data' => ['repository' => publicContributorRepo()]])
        ->push(['data' => ['repository' => publicContributorRepo()]])
        ->push(['data' => ['repository' => publicContributorRepo()]])]);
    $service = app(GithubService::class);
    $service->getRepository('octocat', 'hello-world', false);
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'history(first: 100)'));
    $this->withoutVite()->get('/users/octocat/hello-world/contributors')->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('contributors')
            ->where('ranking.observed', 1)
            ->where('ranking.contributors.0.login', 'sample-author')
            ->where('ranking.contributors.0.rank', 1)
            ->missing('ranking.author')
            ->etc());
    $service->getRepositoryContributors('Octocat', 'HELLO-WORLD');
    Http::assertSentCount(4);
    Http::assertSent(fn ($request) => str_contains($request['query'], 'history(first: 100)')
        && str_contains($request['query'], 'isPrivate visibility')
        && ! str_contains($request['query'], 'email')
        && ! str_contains($request['query'], 'avatarUrl')
        && ! str_contains($request['query'], 'README.md')
        && $request['variables'] === ['owner' => 'octocat', 'name' => 'hello-world']);
});

test('initial private repository never causes an author query', function () {
    Http::fake(['https://api.github.com/graphql' => Http::response(['data' => ['repository' => publicContributorRepo(['isPrivate' => true, 'visibility' => 'PRIVATE'])]])]);
    $this->withoutVite()->get('/users/octocat/hello-world/contributors')->assertNotFound()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('error')->missing('ranking')->etc());
    Http::assertSentCount(1);
    Http::assertNotSent(fn ($request) => str_contains($request['query'], 'history(first: 100)'));
});

test('visibility is checked again and invalid input sends no upstream requests', function () {
    Http::fake(['https://api.github.com/graphql' => Http::sequence()
        ->push(['data' => ['repository' => publicContributorRepo()]])
        ->push(['data' => ['repository' => publicContributorRepo(['visibility' => 'PRIVATE', 'isPrivate' => true])]])]);
    $this->withoutVite()->get('/users/octocat/hello-world/contributors')->assertNotFound();
    expect(fn () => app(GithubService::class)->getRepositoryContributors('octocat', '..'))->toThrow(HttpException::class);
    Http::assertSentCount(2);
});
