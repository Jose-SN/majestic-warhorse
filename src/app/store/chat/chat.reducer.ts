import { createReducer, on } from '@ngrx/store';
import { ChatActions } from './chat.actions';
import { initialChatState } from './chat.state';

export const chatReducer = createReducer(
  initialChatState,

  on(ChatActions.ask, ChatActions.loadConversations, ChatActions.loadConversation, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(ChatActions.askSuccess, ChatActions.loadConversationSuccess, (state) => ({
    ...state,
    loading: false,
    error: null,
  })),
  on(ChatActions.loadConversationsSuccess, (state, { conversations }) => ({
    ...state,
    conversations,
    loading: false,
    error: null,
  })),
  on(
    ChatActions.askFailure,
    ChatActions.loadConversationsFailure,
    ChatActions.loadConversationFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(ChatActions.deleteConversation, (state) => ({
    ...state,
    deleting: true,
    error: null,
  })),
  on(ChatActions.deleteConversationSuccess, (state, { id }) => ({
    ...state,
    conversations: state.conversations.filter((c) => c.id !== id),
    deleting: false,
    error: null,
  })),
  on(ChatActions.deleteConversationFailure, (state, { error }) => ({
    ...state,
    deleting: false,
    error,
  })),

  on(ChatActions.askStream, (state) => ({ ...state, streaming: true, error: null })),
  on(ChatActions.askStreamDone, ChatActions.cancelStream, (state) => ({
    ...state,
    streaming: false,
  })),
  on(ChatActions.askStreamError, (state, { error }) => ({
    ...state,
    streaming: false,
    error,
  }))
);
