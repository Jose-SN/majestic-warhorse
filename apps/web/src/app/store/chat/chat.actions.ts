import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  ChatAskRequest,
  ChatAskResult,
  ChatConversation,
  ChatConversationDetail,
  ChatStreamEvent,
} from '@web-app/services/api-service/chat-api.service';

export const ChatActions = createActionGroup({
  source: 'Chat',
  events: {
    'Ask': props<{ payload: ChatAskRequest }>(),
    'Ask Success': props<{ result: ChatAskResult }>(),
    'Ask Failure': props<{ error: string }>(),

    'Load Conversations': emptyProps(),
    'Load Conversations Success': props<{ conversations: ChatConversation[] }>(),
    'Load Conversations Failure': props<{ error: string }>(),

    'Load Conversation': props<{ id: string }>(),
    'Load Conversation Success': props<{ detail: ChatConversationDetail }>(),
    'Load Conversation Failure': props<{ error: string }>(),

    'Delete Conversation': props<{ id: string }>(),
    'Delete Conversation Success': props<{ id: string }>(),
    'Delete Conversation Failure': props<{ error: string }>(),

    // Streaming (SSE). Events are plain, serializable objects.
    'Ask Stream': props<{ payload: ChatAskRequest; streamId: string }>(),
    'Ask Stream Event': props<{ streamId: string; event: ChatStreamEvent }>(),
    'Ask Stream Done': props<{ streamId: string }>(),
    'Ask Stream Error': props<{ streamId: string; error: string }>(),
    'Cancel Stream': props<{ streamId: string }>(),
  },
});
