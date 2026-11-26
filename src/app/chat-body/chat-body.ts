import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ChatApi } from './chat-api.service';

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  text: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

@Component({
  selector: 'app-chat-body',
  templateUrl: './chat-body.html',
  styleUrl: './chat-body.scss',
})
export class ChatBody {
  private readonly chatApi = inject(ChatApi);
  private nextMessageId = 1;

  protected readonly draft = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly messages = signal<ChatMessage[]>([
    {
      id: 0,
      role: 'assistant',
      text: 'Hi! I’m your AI assistant. Ask a question or attach a document to get started.',
    },
  ]);
  protected readonly sending = signal(false);
  protected readonly uploading = signal(false);
  protected readonly busy = computed(() => this.sending() || this.uploading());

  protected updateDraft(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.draft.set(event.target.value);
    }
  }

  protected handleComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  protected sendMessage(event?: Event): void {
    event?.preventDefault();
    const text = this.draft().trim();

    if (!text || this.busy()) {
      return;
    }

    this.errorMessage.set(null);
    this.draft.set('');
    this.addMessage('user', text);
    this.sending.set(true);

    this.chatApi
      .sendMessage(text)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (response) => this.addMessage('assistant', response),
        error: (error: unknown) => this.errorMessage.set(this.describeError(error)),
      });
  }

  protected uploadSelectedFile(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const input = event.target;
    const file = input.files?.[0];
    input.value = '';

    if (!file || this.busy()) {
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      this.errorMessage.set('The file is larger than the 10 MB upload limit.');
      return;
    }

    this.errorMessage.set(null);
    this.addMessage('user', `Uploading document: ${file.name}`);
    this.uploading.set(true);

    this.chatApi
      .uploadDocument(file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: (response) => this.addMessage('assistant', response.trim()),
        error: (error: unknown) => this.errorMessage.set(this.describeError(error)),
      });
  }

  private addMessage(role: ChatMessage['role'], text: string): void {
    this.messages.update((messages) => [
      ...messages,
      { id: this.nextMessageId++, role, text },
    ]);
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail =
        typeof error.error === 'string' && error.error.trim()
          ? error.error.trim()
          : error.message;
      return error.status
        ? `Request failed (${error.status}): ${detail}`
        : `Could not connect to the backend: ${detail}`;
    }

    return error instanceof Error ? error.message : 'An unexpected error occurred.';
  }
}
