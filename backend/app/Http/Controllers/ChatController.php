<?php

namespace App\Http\Controllers;

use App\Ai\Agents\ProblemGuideAgent;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Files\Document;
use Laravel\Ai\Files\Image;
use Laravel\Ai\Models\Conversation;
use Symfony\Component\HttpFoundation\Response;

class ChatController extends Controller
{
    /**
     * Send a message to the problem-solving guide and stream the reply (SSE).
     *
     * Accepts JSON, or multipart form-data when files are attached.
     */
    public function __invoke(Request $request, ConversationStore $store): Response
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:8000'],
            'conversation_id' => ['nullable', 'uuid'],
            'files' => ['nullable', 'array', 'max:4'],
            'files.*' => [
                'file',
                'max:10240', // 10 MB each
                'mimes:jpg,jpeg,png,gif,webp,pdf,txt,md,csv',
            ],
        ]);

        $user = $this->currentUser();

        $conversationId = $validated['conversation_id'] ?? null;

        if ($conversationId !== null) {
            abort_unless(
                Conversation::query()
                    ->whereKey($conversationId)
                    ->where('user_id', $user->id)
                    ->exists(),
                404,
                'Conversation not found.',
            );
        } else {
            // Created up front (rather than by the SDK after the first reply)
            // so the ID can be handed to the client before streaming starts.
            $conversationId = $store->storeConversation(
                $user->id,
                Str::limit($validated['message'], 50, preserveWords: true),
            );
        }

        $attachments = collect($request->file('files', []))
            ->map(fn (UploadedFile $file) => str_starts_with($file->getMimeType() ?? '', 'image/')
                ? Image::fromUpload($file)
                : Document::fromUpload($file))
            ->all();

        $response = ProblemGuideAgent::make()
            ->continue($conversationId, $user)
            ->stream($validated['message'], $attachments)
            ->toResponse($request);

        $response->headers->set('X-Conversation-Id', $conversationId);

        return $response;
    }
}
