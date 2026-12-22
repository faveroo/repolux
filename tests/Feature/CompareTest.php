<?php

use App\Services\GithubService;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\HttpKernel\Exception\HttpException;

beforeEach(function () {
    $this->withoutVite();
    config()->set('app.key', 'base64:'.base64_encode(str_repeat('x', 32)));
});

test('comparison page without query does not contact GitHub', function () {
    $this->mock(GithubService::class)->shouldNotReceive('getRepository');

    $this->get('/compare')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('compare')->has('results', 0)->etc());
});

test('comparison validates bounded distinct public repository paths before querying', function (array $repos) {
    $this->mock(GithubService::class)->shouldNotReceive('getRepository');

    $this->get('/compare?'.http_build_query(['repos' => $repos]))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('compare')->has('results', 0)->where('inputError', 'Informe dois ou três repositórios públicos distintos no formato proprietário/repositório.')->etc());
})->with([
    [['owner/one']],
    [['owner/one', 'Owner/ONE']],
    [['a/one', 'b/two', 'c/three', 'd/four']],
    [['owner/one', 'https://other.example/a']],
    [['owner/one', 'owner/..']],
    [['owner/one', ['bad']]],
]);

test('comparison exposes only bounded evidence and retains null values', function () {
    $github = $this->mock(GithubService::class);
    $github->shouldReceive('getRepository')->once()->with('a', 'one', false)->andReturn([
        'stargazerCount' => 0,
        'forkCount' => 12,
        'issues' => ['totalCount' => 3],
        'pushedAt' => '2026-11-01T00:00:00Z',
        'observedAt' => '2026-12-01T00:00:00Z',
        'licenseInfo' => ['spdxId' => 'MIT'],
        'latestRelease' => ['tagName' => 'v1.2.3', 'publishedAt' => '2026-11-03T00:00:00Z'],
        'isFork' => false,
        'isArchived' => true,
        'languages' => ['Rust' => 60.0, 'TypeScript' => 30.0],
        'object' => ['text' => 'Must not appear in compare props'],
    ]);
    $github->shouldReceive('getRepository')->once()->with('b', 'two', false)->andReturn([]);

    $this->get('/compare?'.http_build_query(['repos' => ['a/one', 'b/two']]))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('compare')
        ->where('results.0.evidence.stars', 0)
        ->where('results.0.evidence.archived', true)
        ->where('results.0.evidence.license', 'MIT')
        ->where('results.0.evidence.latestRelease.tag', 'v1.2.3')
        ->where('results.0.evidence.observedAt', '2026-12-01T00:00:00Z')
        ->missing('results.0.evidence.object')
        ->where('results.1.evidence.stars', null)
        ->where('results.1.evidence.license', null)
        ->where('results.1.evidence.languages', null)->etc());
});

test('comparison does not distinguish a missing repository from a nonpublic one', function () {
    $github = $this->mock(GithubService::class);
    $github->shouldReceive('getRepository')->once()->with('a', 'one', false)->andThrow(new HttpException(404));
    $github->shouldReceive('getRepository')->once()->with('b', 'two', false)->andReturn(['stargazerCount' => 4]);

    $this->get('/compare?'.http_build_query(['repos' => ['a/one', 'b/two']]))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('results.0.status', 'unavailable')
        ->where('results.0.evidence', null)
        ->where('results.1.evidence.stars', 4)->etc());
});

test('comparison stops contacting GitHub after upstream budget failure', function () {
    $github = $this->mock(GithubService::class);
    $github->shouldReceive('getRepository')->once()->with('a', 'one', false)->andThrow(new HttpException(429));
    $github->shouldNotReceive('getRepository')->with('b', 'two', false);

    $this->get('/compare?'.http_build_query(['repos' => ['a/one', 'b/two']]))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('results.0.status', 'deferred')
        ->where('results.1.status', 'deferred')->etc());
});

test('health opt-in reaches bounded comparison and returns aggregate evidence', function () {
    $github = $this->mock(GithubService::class);
    $github->shouldReceive('getRepository')->once()->with('a', 'one', false, true)->andReturn([
        'health' => ['net' => 3, 'issuesObserved' => 30, 'issuesPartial' => true],
    ]);
    $github->shouldReceive('getRepository')->once()->with('b', 'two', false, true)->andReturn(['health' => null]);

    $this->get('/compare?'.http_build_query(['repos' => ['a/one', 'b/two'], 'health' => '1']))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('healthRequested', true)
        ->where('results.0.evidence.health.net', 3)
        ->where('results.0.evidence.health.issuesPartial', true)
        ->where('results.1.evidence.health', null)->etc());
});

test('radar can be opted into independently of repository health', function () {
    $github = $this->mock(GithubService::class);
    $github->shouldReceive('getRepository')->once()->with('a', 'one', false, false, true)->andReturn([
        'radar' => ['acceptancePercent' => 50.0, 'pullsPartial' => true],
    ]);
    $github->shouldReceive('getRepository')->once()->with('b', 'two', false, false, true)->andReturn(['radar' => null]);

    $this->get('/compare?'.http_build_query(['repos' => ['a/one', 'b/two'], 'radar' => '1']))
        ->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('radarRequested', true)
        ->where('healthRequested', false)
        ->where('results.0.evidence.radar.acceptancePercent', 50)
        ->where('results.0.evidence.radar.pullsPartial', true)
        ->where('results.1.evidence.radar', null)->etc());
});
