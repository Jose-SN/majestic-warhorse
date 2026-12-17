import { ChatConversation } from '@web-app/services/api-service/chat-api.service';

export const CHAT_FEATURE_KEY = 'chat';

export interface ChatState {
  conversations: ChatConversation[];
  loading: boolean;
  deleting: boolean;
  streaming: boolean;
  error: string | null;
}

export const initialChatState: ChatState = {
  conversations: [],
  loading: false,
  deleting: false,
  streaming: false,
  error: null,
};
