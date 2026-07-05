<?php

use App\Models\User;
use Illuminate\Support\Str;
use Laravel\Ai\Models\Conversation;

function conversationFor(User $user, string $title = 'Test conversation'): Conversation
{
    return Conversation::create([
        'id' => (string) Str::uuid7(),
        'user_id' => $user->id,
        'title' => $title,
    ]);
}

test('a user only sees their own conversations', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    conversationFor($user, 'Mine');
    conversationFor($other, 'Not mine');

    $this->actingAs($user)
        ->getJson('/api/conversations')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['title' => 'Mine'])
        ->assertJsonMissing(['title' => 'Not mine']);
});

test('a conversation can be fetched with its messages', function () {
    $user = User::factory()->create();
    $conversation = conversationFor($user);

    $conversation->messages()->create([
        'id' => (string) Str::uuid7(),
        'user_id' => $user->id,
        'agent' => 'App\Ai\Agents\ProblemGuideAgent',
        'role' => 'user',
        'content' => 'Hello',
        'attachments' => '[]',
        'tool_calls' => '[]',
        'tool_results' => '[]',
        'usage' => '[]',
        'meta' => '[]',
    ]);

    $this->actingAs($user)
        ->getJson("/api/conversations/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('id', $conversation->id)
        ->assertJsonPath('messages.0.content', 'Hello');
});

test('a user cannot access another user\'s conversation', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    $conversation = conversationFor($other);

    $this->actingAs($user)
        ->getJson("/api/conversations/{$conversation->id}")
        ->assertNotFound();

    $this->actingAs($user)
        ->deleteJson("/api/conversations/{$conversation->id}")
        ->assertNotFound();
});

test('a conversation can be renamed', function () {
    $user = User::factory()->create();
    $conversation = conversationFor($user, 'Old title');

    $this->actingAs($user)
        ->patchJson("/api/conversations/{$conversation->id}", ['title' => 'New title'])
        ->assertOk()
        ->assertJsonPath('title', 'New title');

    expect($conversation->fresh()->title)->toBe('New title');
});

test('a conversation and its messages can be deleted', function () {
    $user = User::factory()->create();
    $conversation = conversationFor($user);

    $this->actingAs($user)
        ->deleteJson("/api/conversations/{$conversation->id}")
        ->assertNoContent();

    expect(Conversation::find($conversation->id))->toBeNull();
});
