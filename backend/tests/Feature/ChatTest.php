<?php

use App\Ai\Agents\ProblemGuideAgent;
use App\Models\User;
use Laravel\Ai\Ai;
use Laravel\Ai\Models\Conversation;

test('a message requires content', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/api/chat', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('message');
});

test('chatting creates a conversation and streams a reply', function () {
    Ai::fakeAgent(ProblemGuideAgent::class, ['Let\'s break that problem down together.']);

    $user = User::factory()->create();

    $response = $this->actingAs($user)->postJson('/api/chat', [
        'message' => 'I feel overwhelmed by my workload.',
    ]);

    $response->assertOk();
    $conversationId = $response->headers->get('X-Conversation-Id');
    expect($conversationId)->not->toBeNull();

    $conversation = Conversation::find($conversationId);
    expect($conversation)->not->toBeNull()
        ->and($conversation->user_id)->toBe($user->id)
        ->and($conversation->title)->toContain('overwhelmed');

    expect($response->streamedContent())
        ->toContain('text_delta')
        ->toContain('[DONE]');
});

test('a user cannot continue another user\'s conversation', function () {
    Ai::fakeAgent(ProblemGuideAgent::class, ['Reply.']);

    $other = User::factory()->create();
    $conversation = Conversation::create([
        'id' => (string) Illuminate\Support\Str::uuid7(),
        'user_id' => $other->id,
        'title' => 'Private',
    ]);

    $this->actingAs(User::factory()->create())
        ->postJson('/api/chat', [
            'message' => 'Hijack attempt',
            'conversation_id' => $conversation->id,
        ])
        ->assertNotFound();
});
