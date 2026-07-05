<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Laravel\Ai\Models\Conversation;

class ConversationController extends Controller
{
    /**
     * List the user's conversations, most recently active first.
     */
    public function index(): JsonResponse
    {
        $conversations = Conversation::query()
            ->where('user_id', $this->currentUser()->id)
            ->orderByDesc('updated_at')
            ->get(['id', 'title', 'updated_at']);

        return response()->json($conversations);
    }

    /**
     * Fetch a conversation with its messages.
     */
    public function show(string $id): JsonResponse
    {
        $conversation = $this->findOwned($id);

        $messages = $conversation->messages()
            ->whereIn('role', ['user', 'assistant'])
            ->orderBy('created_at')
            ->get(['id', 'role', 'content', 'created_at']);

        return response()->json([
            'id' => $conversation->id,
            'title' => $conversation->title,
            'messages' => $messages,
        ]);
    }

    /**
     * Rename a conversation.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:100'],
        ]);

        $conversation = $this->findOwned($id);
        $conversation->update(['title' => $validated['title']]);

        return response()->json($conversation->only(['id', 'title', 'updated_at']));
    }

    /**
     * Delete a conversation and its messages.
     */
    public function destroy(string $id): Response
    {
        $conversation = $this->findOwned($id);

        $conversation->messages()->delete();
        $conversation->delete();

        return response()->noContent();
    }

    /**
     * Find a conversation belonging to the current user or fail with 404.
     */
    protected function findOwned(string $id): Conversation
    {
        return Conversation::query()
            ->whereKey($id)
            ->where('user_id', $this->currentUser()->id)
            ->firstOrFail();
    }
}
