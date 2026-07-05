<?php

use App\Models\User;

test('a visitor can register and receives a token', function () {
    $response = $this->postJson('/api/auth/register', [
        'name' => 'Munir',
        'email' => 'munir@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    $response->assertCreated()
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);

    $this->assertDatabaseHas('users', ['email' => 'munir@example.com']);
});

test('registration requires a confirmed password of at least 8 characters', function () {
    $this->postJson('/api/auth/register', [
        'name' => 'Munir',
        'email' => 'munir@example.com',
        'password' => 'short',
        'password_confirmation' => 'short',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');
});

test('a user can log in with valid credentials', function () {
    $user = User::factory()->create(['password' => 'password123']);

    $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'password123',
    ])->assertOk()->assertJsonStructure(['token', 'user']);
});

test('login is rejected with wrong credentials', function () {
    $user = User::factory()->create(['password' => 'password123']);

    $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');
});

test('logout revokes the current token', function () {
    $user = User::factory()->create();
    $token = $user->createToken('web')->plainTextToken;

    $this->withToken($token)->postJson('/api/auth/logout')->assertNoContent();

    expect($user->tokens()->count())->toBe(0);
});

test('protected endpoints require authentication', function (string $method, string $uri) {
    $this->json($method, $uri)->assertUnauthorized();
})->with([
    ['GET', '/api/user'],
    ['GET', '/api/conversations'],
    ['POST', '/api/chat'],
]);
