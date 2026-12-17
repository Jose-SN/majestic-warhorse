import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CHAT_FEATURE_KEY, ChatState } from './chat.state';

export const selectChatState = createFeatureSelector<ChatState>(CHAT_FEATURE_KEY);

export const selectChatConversations = createSelector(
  selectChatState,
  (state) => state.conversations
);
export const selectChatStreaming = createSelector(selectChatState, (state) => state.streaming);
export const selectChatError = createSelector(selectChatState, (state) => state.error);
