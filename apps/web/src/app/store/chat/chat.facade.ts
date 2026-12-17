import { Injectable, inject } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import {
  ChatAskRequest,
  ChatAskResult,
  ChatConversation,
  ChatConversationDetail,
  ChatStreamEvent,
} from '@web-app/services/api-service/chat-api.service';
import { runAction } from '@web-app/store/shared/facade-runner';
import { ChatActions } from './chat.actions';

/** Entry point for the chat slice. Mirrors the former `ChatApiService`. */
@Injectable({ providedIn: 'root' })
export class ChatFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  ask(payload: ChatAskRequest): Observable<ChatAskResult> {
    return runAction(
      this.store,
      this.actions$,
      ChatActions.ask({ payload }),
      ChatActions.askSuccess.type,
      ChatActions.askFailure.type,
      (action) => action['result'] as ChatAskResult
    );
  }

  listConversations(): Observable<ChatConversation[]> {
    return runAction(
      this.store,
      this.actions$,
      ChatActions.loadConversations(),
      ChatActions.loadConversationsSuccess.type,
      ChatActions.loadConversationsFailure.type,
      (action) => (action['conversations'] as ChatConversation[]) || []
    );
  }

  getConversation(id: string): Observable<ChatConversationDetail> {
    return runAction(
      this.store,
      this.actions$,
      ChatActions.loadConversation({ id }),
      ChatActions.loadConversationSuccess.type,
      ChatActions.loadConversationFailure.type,
      (action) => action['detail'] as ChatConversationDetail
    );
  }

  deleteConversation(id: string): Observable<void> {
    return runAction(
      this.store,
      this.actions$,
      ChatActions.deleteConversation({ id }),
      ChatActions.deleteConversationSuccess.type,
      ChatActions.deleteConversationFailure.type,
      () => void 0
    );
  }

  /**
   * Streaming ask. The effect drives the SSE subscription and emits one action
   * per event; this rebuilds the event Observable and tears the stream down
   * (dispatching Cancel Stream) on unsubscribe or external abort.
   */
  askStream(payload: ChatAskRequest, signal?: AbortSignal): Observable<ChatStreamEvent> {
    const streamId = this.nextStreamId();
    return new Observable<ChatStreamEvent>((subscriber) => {
      const sub = this.actions$
        .pipe(
          ofType(
            ChatActions.askStreamEvent,
            ChatActions.askStreamDone,
            ChatActions.askStreamError
          )
        )
        .subscribe((action) => {
          if (action.streamId !== streamId) {
            return;
          }
          if (action.type === ChatActions.askStreamError.type) {
            subscriber.error(new Error((action as { error: string }).error));
          } else if (action.type === ChatActions.askStreamDone.type) {
            subscriber.complete();
          } else {
            subscriber.next((action as { event: ChatStreamEvent }).event);
          }
        });

      const onAbort = () => {
        this.store.dispatch(ChatActions.cancelStream({ streamId }));
        subscriber.complete();
      };
      if (signal) {
        if (signal.aborted) {
          onAbort();
        } else {
          signal.addEventListener('abort', onAbort);
        }
      }

      this.store.dispatch(ChatActions.askStream({ payload, streamId }));

      return () => {
        signal?.removeEventListener('abort', onAbort);
        sub.unsubscribe();
        this.store.dispatch(ChatActions.cancelStream({ streamId }));
      };
    });
  }

  private nextStreamId(): string {
    const cryptoObj = globalThis.crypto as { randomUUID?: () => string } | undefined;
    return cryptoObj?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}
