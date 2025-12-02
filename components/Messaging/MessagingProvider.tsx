// components/Messaging/MessagingProvider.tsx
'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';

interface MessagingContextType {
  conversations: any[];
  activeConversation: any | null;
  messages: any[];
  unreadCount: number;
  setActiveConversation: (conversation: any | null) => void;
  sendMessage: (content: string, file?: File) => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  markAsRead: (conversationId: string) => Promise<void>;
}

const MessagingContext = createContext<MessagingContextType | undefined>(undefined);

export function MessagingProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Charger les conversations
  useEffect(() => {
    if (session?.user?.id) {
      loadConversations();
    }
  }, [session]);

  const loadConversations = async () => {
    try {
      const response = await fetch('/api/conversations');
      if (response.ok) {
        const data = await response.json();
        setConversations(data);
        
        // Calculer le nombre total de messages non lus
        const totalUnread = data.reduce((sum: number, conv: any) => 
          sum + (conv._count?.messages || 0), 0
        );
        setUnreadCount(totalUnread);
      }
    } catch (error) {
      console.error('Erreur chargement conversations:', error);
    }
  };

  // Charger les messages de la conversation active
  useEffect(() => {
    if (activeConversation?.id) {
      loadMessages(activeConversation.id);
    }
  }, [activeConversation]);

  const loadMessages = async (conversationId: string, cursor?: string) => {
    try {
      const url = cursor 
        ? `/api/conversations/${conversationId}/messages?cursor=${cursor}`
        : `/api/conversations/${conversationId}/messages`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        
        if (cursor) {
          // Ajouter les anciens messages
          setMessages(prev => [...data.messages, ...prev]);
        } else {
          // Nouvelle conversation
          setMessages(data.messages);
        }
        setNextCursor(data.nextCursor);
      }
    } catch (error) {
      console.error('Erreur chargement messages:', error);
    }
  };

  const sendMessage = async (content: string, file?: File) => {
    if (!activeConversation?.id || (!content.trim() && !file)) return;

    try {
      let fileUrl, fileName, fileSize;
      
      if (file) {
        // Upload du fichier (à implémenter)
        const formData = new FormData();
        formData.append('file', file);
        
        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });
        
        if (uploadResponse.ok) {
          const fileData = await uploadResponse.json();
          fileUrl = fileData.url;
          fileName = fileData.name;
          fileSize = fileData.size;
        }
      }

      const response = await fetch(`/api/conversations/${activeConversation.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: content.trim(),
          fileUrl,
          fileName,
          fileSize,
          contentType: file ? 'file' : 'text'
        }),
      });

      if (response.ok) {
        const newMessage = await response.json();
        setMessages(prev => [...prev, newMessage]);
        
        // Mettre à jour la conversation dans la liste
        setConversations(prev => {
          const updated = prev.map(conv => 
            conv.id === activeConversation.id 
              ? { 
                  ...conv, 
                  lastMessage: newMessage,
                  lastMessageAt: new Date(),
                  updatedAt: new Date()
                }
              : conv
          );
          
          // Déplacer la conversation en haut
          updated.sort((a, b) => 
            new Date(b.lastMessageAt || b.updatedAt).getTime() - 
            new Date(a.lastMessageAt || a.updatedAt).getTime()
          );
          
          return updated;
        });
      }
    } catch (error) {
      console.error('Erreur envoi message:', error);
    }
  };

  const loadMoreMessages = async () => {
    if (nextCursor && activeConversation?.id) {
      await loadMessages(activeConversation.id, nextCursor);
    }
  };

  const markAsRead = async (conversationId: string) => {
    try {
      await fetch(`/api/conversations/${conversationId}/read`, {
        method: 'POST'
      });
      
      // Mettre à jour localement
      setConversations(prev => 
        prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, _count: { messages: 0 } }
            : conv
        )
      );
      
      setUnreadCount(prev => {
        const conv = conversations.find(c => c.id === conversationId);
        return prev - (conv?._count?.messages || 0);
      });
    } catch (error) {
      console.error('Erreur marquage lu:', error);
    }
  };

  return (
    <MessagingContext.Provider value={{
      conversations,
      activeConversation,
      messages,
      unreadCount,
      setActiveConversation,
      sendMessage,
      loadMoreMessages,
      markAsRead
    }}>
      {children}
    </MessagingContext.Provider>
  );
}

export const useMessaging = () => {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within MessagingProvider');
  }
  return context;
};
