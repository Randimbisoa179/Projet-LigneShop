// types/messaging.ts
export interface Conversation {
  id: string;
  name?: string;
  isGroup: boolean;
  participants: ConversationParticipant[];
  messages: Message[];
  lastMessage?: Message;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationParticipant {
  id: string;
  userId: string;
  conversationId: string;
  user: User;
  conversation: Conversation;
  joinedAt: Date;
  lastSeenAt?: Date;
  isAdmin: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  contentType: 'text' | 'image' | 'file' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  isEdited: boolean;
  isDeleted: boolean;
  deletedForAll: boolean;
  reactions: MessageReaction[];
  conversation: Conversation;
  sender: User;
  seenBy: MessageSeen[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageSeen {
  id: string;
  messageId: string;
  userId: string;
  seenAt: Date;
  message: Message;
  user: User;
}

export interface MessageReaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  message: Message;
  user: User;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Types pour les requêtes
export interface CreateConversationInput {
  participantIds: string[];
  name?: string;
  isGroup?: boolean;
}

export interface SendMessageInput {
  conversationId: string;
  content: string;
  contentType?: 'text' | 'image' | 'file' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

export interface UpdateMessageInput {
  content: string;
}

export interface ReactionInput {
  emoji: string;
}
