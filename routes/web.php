<?php

use App\Http\Controllers\CompareController;
use App\Http\Controllers\RepositoryContributorsController;
use App\Http\Controllers\SearchController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'main')->name('home');

Route::post('/search', [SearchController::class, 'search'])->middleware('throttle:30,1')->name('user.search');
Route::get('/users/{username}', [SearchController::class, 'profile'])->where('username', '[A-Za-z0-9-]{1,39}')->middleware('throttle:30,1')->name('user.profile');
Route::get('/users/{username}/{repo}', [SearchController::class, 'repository'])->where(['username' => '[A-Za-z0-9-]{1,39}', 'repo' => '[A-Za-z0-9_.-]{1,100}'])->middleware('throttle:30,1')->name('user.repository');
Route::get('/users/{username}/{repo}/contributors', RepositoryContributorsController::class)
    ->where(['username' => '[A-Za-z0-9-]{1,39}', 'repo' => '[A-Za-z0-9_.-]{1,100}'])
    ->middleware('throttle:10,1')
    ->name('repository.contributors');
Route::get('/compare', CompareController::class)
    ->middleware('throttle:10,1')
    ->name('repository.compare');
