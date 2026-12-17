import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, concat, exhaustMap, filter, map, mergeMap, of, switchMap, takeUntil } from 'rxjs';
import { ChatApiService } from '@web-app/services/api-service/chat-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { ChatActions } from './chat.actions';

@Injectable()
export class ChatEffects {
  private readonly actions$ = inject(Actions);
  private readonly chatApi = inject(ChatApiService);

  ask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ChatActions.ask),
      exhaustMap(({ payload }) =>
        this.chatApi.ask(payload).pipe(
          map((result) => ChatActions.askSuccess({ result })),
          catchError((error) => of(ChatActions.askFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  loadConversations$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ChatActions.loadConversations),
      switchMap(() =>
        this.chatApi.listConversations().pipe(
          map((conversations) => ChatActions.loadConversationsSuccess({ conversations })),
          catchError((error) =>
            of(ChatActions.loadConversationsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadConversation$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ChatActions.loadConversation),
      switchMap(({ id }) =>
        this.chatApi.getConversation(id).pipe(
          map((detail) => ChatActions.loadConversationSuccess({ detail })),
          catchError((error) =>
            of(ChatActions.loadConversationFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteConversation$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ChatActions.deleteConversation),
      mergeMap(({ id }) =>
        this.chatApi.deleteConversation(id).pipe(
          map(() => ChatActions.deleteConversationSuccess({ id })),
          catchError((error) =>
            of(ChatActions.deleteConversationFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  askStream$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ChatActions.askStream),
      mergeMap(({ payload, streamId }) => {
        const cancel$ = this.actions$.pipe(
          ofType(ChatActions.cancelStream),
          filter((action) => action.streamId === streamId)
        );
        return concat(
          this.chatApi
            .askStream(payload)
            .pipe(map((event) => ChatActions.askStreamEvent({ streamId, event }))),
          of(ChatActions.askStreamDone({ streamId }))
        ).pipe(
          catchError((error) =>
            of(ChatActions.askStreamError({ streamId, error: getErrorMessage(error) }))
          ),
          takeUntil(cancel$)
        );
      })
    )
  );
}
