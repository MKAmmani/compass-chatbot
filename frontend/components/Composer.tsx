"use client";

import { useRef, useState } from "react";

const ACCEPTED_TYPES = ".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.md,.csv";
const MAX_FILES = 4;
const MAX_SIZE_MB = 10;

type ComposerProps = {
  streaming: boolean;
  onSend: (text: string, files: File[]) => void;
  onStop: () => void;
};

export default function Composer({ streaming, onSend, onStop }: ComposerProps) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function submit() {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    onSend(trimmed, files);
    setText("");
    setFiles([]);
    setFileError(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  function handleInput(event: React.FormEvent<HTMLTextAreaElement>) {
    const el = event.currentTarget;
    setText(el.value);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    event.target.value = ""; // allow re-picking the same file later
    setFileError(null);

    const oversized = chosen.find((f) => f.size > MAX_SIZE_MB * 1024 * 1024);
    if (oversized) {
      setFileError(`"${oversized.name}" is larger than ${MAX_SIZE_MB} MB.`);
      return;
    }

    const merged = [...files, ...chosen].slice(0, MAX_FILES);
    if (files.length + chosen.length > MAX_FILES) {
      setFileError(`You can attach at most ${MAX_FILES} files per message.`);
    }
    setFiles(merged);
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, i) => i !== index));
    setFileError(null);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-5">
      <div className="relative rounded-3xl border border-edge bg-surface shadow-lg shadow-black/5 transition-shadow focus-within:border-accent/50 focus-within:shadow-indigo-500/10">
        {/* Attached file chips */}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 pt-3">
            {files.map((file, index) => (
              <span
                key={`${file.name}-${index}`}
                className="flex items-center gap-1.5 rounded-full bg-accent-soft py-1 pl-3 pr-1.5 text-xs text-accent"
              >
                <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
                <span className="max-w-40 truncate">{file.name}</span>
                <button
                  onClick={() => removeFile(index)}
                  className="rounded-full p-0.5 hover:bg-accent/20"
                  aria-label={`Remove ${file.name}`}
                >
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-end">
          {/* Attach button */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_TYPES}
            onChange={handleFiles}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={streaming || files.length >= MAX_FILES}
            className="mb-2.5 ml-2.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-30"
            aria-label="Attach files"
            title="Attach files (images, PDF, text)"
          >
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Describe the problem you're facing…"
            className="max-h-[200px] w-full resize-none bg-transparent py-4 pl-2 pr-14 text-[15px] leading-relaxed outline-none placeholder:text-muted"
          />
        </div>

        {streaming ? (
          <button
            onClick={onStop}
            className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background transition-transform hover:scale-105"
            aria-label="Stop generating"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!text.trim()}
            className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30 transition-all hover:scale-105 disabled:opacity-30 disabled:shadow-none disabled:hover:scale-100"
            aria-label="Send message"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </div>

      {fileError && (
        <p className="mt-2 text-center text-xs text-red-500">{fileError}</p>
      )}

      <p className="mt-2 text-center text-[11px] text-muted">
        Enter to send · Shift+Enter for a new line · Compass guides, it doesn&apos;t
        replace professional advice
      </p>
    </div>
  );
}
