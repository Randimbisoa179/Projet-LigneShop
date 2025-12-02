// components/ChatInterface.tsx
'use client'

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';

interface Message {
  id: string;
  content: string;
  sender: string;
  senderId: string;
  timestamp: string;
  roomId: string;
}

interface Conversation {
  id: string;
  name: string;
  isGroup?: boolean;
}

interface ChatInterfaceProps {
  activeConversation: Conversation | null;
  messages: Message[];
  socketConnected: boolean;
  onSendMessage: (message: string) => void;
  onReconnect?: () => void;
}

export default function ChatInterface({
  activeConversation,
  messages,
  socketConnected,
  onSendMessage,
  onReconnect
}: ChatInterfaceProps) {
  const { data: session } = useSession();
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    
    onSendMessage(newMessage);
    setNewMessage('');
    
    // Simuler une réponse si c'est le support
    if (activeConversation?.id === 'room1') {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
      }, 2000);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return date.toLocaleDateString('fr-FR', { weekday: 'long' });
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  // Grouper les messages par date
  const groupedMessages = messages.reduce((groups: { [key: string]: Message[] }, message) => {
    const date = formatDate(message.timestamp);
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  if (!activeConversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
            <svg className="w-12 h-12 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">
            Bienvenue sur la messagerie
          </h2>
          <p className="text-gray-600 mb-6">
            Sélectionnez une conversation pour commencer à discuter.
          </p>
          {!socketConnected && onReconnect && (
            <button
              onClick={onReconnect}
              className="w-full border border-indigo-600 text-indigo-600 py-3 rounded-lg hover:bg-indigo-50 transition duration-200"
            >
              Se connecter au chat
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* En-tête */}
      <div className="bg-white border-b px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              activeConversation.isGroup ? 'bg-purple-100' : 'bg-indigo-100'
            }`}>
              <span className={`font-semibold text-xl ${
                activeConversation.isGroup ? 'text-purple-600' : 'text-indigo-600'
              }`}>
                {activeConversation.name?.charAt(0) || 'C'}
              </span>
            </div>
            <div className="ml-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {activeConversation.name}
                {activeConversation.isGroup && (
                  <span className="ml-2 text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">
                    Groupe
                  </span>
                )}
              </h2>
              <div className="flex items-center mt-1">
                <div className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'} mr-2`}></div>
                <p className="text-sm text-gray-500">
                  {socketConnected ? 'En ligne' : 'Hors ligne'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucun message
            </h3>
            <p className="text-gray-500">
              {socketConnected 
                ? 'Envoyez le premier message !'
                : 'Connexion au chat en cours...'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedMessages).map(([date, dateMessages]) => (
              <div key={date}>
                <div className="text-center mb-4">
                  <span className="text-xs font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {date}
                  </span>
                </div>
                
                <div className="space-y-4">
                  {dateMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.senderId === 'current' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                          msg.senderId === 'current'
                            ? 'bg-indigo-600 text-white rounded-br-none'
                            : 'bg-white border shadow-sm text-gray-900 rounded-bl-none'
                        }`}
                      >
                        {msg.senderId !== 'current' && (
                          <div className="text-xs font-semibold text-indigo-600 mb-1">
                            {msg.sender}
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <div className="mt-2 flex justify-end items-center">
                          <span className={`text-xs ${msg.senderId === 'current' ? 'text-indigo-200' : 'text-gray-400'}`}>
                            {formatTime(msg.timestamp)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border shadow-sm px-4 py-3 rounded-2xl rounded-bl-none">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Formulaire */}
      <div className="bg-white border-t p-4 shadow-lg">
        <form onSubmit={handleSubmit} className="flex items-center">
          <div className="flex-1 mr-4">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={socketConnected ? "Tapez votre message..." : "Connexion requise..."}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
              disabled={!socketConnected}
            />
          </div>
          <button
            type="submit"
            disabled={!newMessage.trim() || !socketConnected}
            className={`px-6 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 flex items-center ${
              !newMessage.trim() || !socketConnected
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            <span className="ml-2">Envoyer</span>
          </button>
        </form>
      </div>
    </div>
  );
}
