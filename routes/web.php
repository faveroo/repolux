<?php

use App\Http\Controllers\SearchController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'main')->name('home');

Route::post('/search', [SearchController::class, 'search'])->name('user.search');
Route::get('/users/{username}', [SearchController::class, 'profile'])->name('user.profile');
Route::get('/users/{username}/{repo}', [SearchController::class, 'repository'])->name('user.repository');
