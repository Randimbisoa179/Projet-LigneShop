// app/messages/page.tsx - VERSION COMPLÈTE AVEC CRUD
'use client'

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
 
interface Message {
  id: string;
  content: string;
  sender: string;
  senderId: string;
  timestamp: string;
  roomId: string;
  isEdited?: boolean;
  isDeleted?: boolean;
}

interface Conversation {
  id: string;
  name: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  isGroup?: boolean;
  participants?: Array<{ userId: string; name: string }>;
}

export default function MessagesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  // États
  const [conversations, setConversations] = useState<Conversation[]>([
    { 
      id: 'room1', 
      name: 'Support LigneShop', 
      lastMessage: 'Bonjour, comment puis-je vous aider ?', 
      lastMessageAt: new Date(Date.now() - 600000).toISOString(),
      unreadCount: 1,
      isGroup: false,
      participants: [{ userId: 'support1', name: 'Support' }]
    },
    { 
      id: 'room2', 
      name: 'Groupe Général', 
      lastMessage: 'Bienvenue sur LigneShop !', 
      lastMessageAt: new Date(Date.now() - 1200000).toISOString(),
      unreadCount: 0,
      isGroup: true,
      participants: [
        { userId: 'user1', name: 'Alice' },
        { userId: 'user2', name: 'Bob' },
        { userId: 'current', name: 'Vous' }
      ]
    },
    { 
      id: 'room3', 
      name: 'Questions Produits', 
      lastMessage: 'Quand sera-t-il disponible ?', 
      lastMessageAt: new Date(Date.now() - 1800000).toISOString(),
      unreadCount: 2,
      isGroup: true,
      participants: [
        { userId: 'user3', name: 'Charlie' },
        { userId: 'user4', name: 'Diana' }
      ]
    },
  ]);
  
  const [activeRoom, setActiveRoom] = useState<string>('room1');
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: '1', 
      content: 'Bonjour, comment puis-je vous aider ?', 
      sender: 'Support', 
      senderId: 'support1',
      timestamp: new Date(Date.now() - 600000).toISOString(), 
      roomId: 'room1' 
    },
    { 
      id: '2', 
      content: 'J\'ai une question sur ma commande #12345', 
      sender: 'Vous', 
      senderId: 'current',
      timestamp: new Date(Date.now() - 300000).toISOString(), 
      roomId: 'room1' 
    },
    { 
      id: '3', 
      content: 'Pouvez-vous me donner plus de détails ?', 
      sender: 'Support', 
      senderId: 'support1',
      timestamp: new Date(Date.now() - 150000).toISOString(), 
      roomId: 'room1' 
    },
  ]);
  
  // Messages pour les autres conversations
  const allMessages = {
    'room1': [
      { id: '1', content: 'Bonjour, comment puis-je vous aider ?', sender: 'Support', senderId: 'support1', timestamp: new Date(Date.now() - 600000).toISOString(), roomId: 'room1' },
      { id: '2', content: 'J\'ai une question sur ma commande', sender: 'Vous', senderId: 'current', timestamp: new Date(Date.now() - 300000).toISOString(), roomId: 'room1' },
      { id: '3', content: 'Pouvez-vous me donner plus de détails ?', sender: 'Support', senderId: 'support1', timestamp: new Date(Date.now() - 150000).toISOString(), roomId: 'room1' },
    ],
    'room2': [
      { id: '4', content: 'Bienvenue sur LigneShop !', sender: 'Admin', senderId: 'admin1', timestamp: new Date(Date.now() - 3600000).toISOString(), roomId: 'room2' },
      { id: '5', content: 'Merci ! Je suis ravi de faire partie du groupe', sender: 'Alice', senderId: 'user1', timestamp: new Date(Date.now() - 3500000).toISOString(), roomId: 'room2' },
      { id: '6', content: 'Quelles sont les nouveautés cette semaine ?', sender: 'Bob', senderId: 'user2', timestamp: new Date(Date.now() - 3400000).toISOString(), roomId: 'room2' },
    ],
    'room3': [
      { id: '7', content: 'Quand le produit sera-t-il disponible ?', sender: 'Charlie', senderId: 'user3', timestamp: new Date(Date.now() - 4800000).toISOString(), roomId: 'room3' },
      { id: '8', content: 'La sortie est prévue pour le mois prochain', sender: 'Support', senderId: 'support1', timestamp: new Date(Date.now() - 4700000).toISOString(), roomId: 'room3' },
      { id: '9', content: 'Super ! J\'ai hâte de le tester', sender: 'Diana', senderId: 'user4', timestamp: new Date(Date.now() - 4600000).toISOString(), roomId: 'room3' },
    ]
  };
  
  const [newMessage, setNewMessage] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editMessageContent, setEditMessageContent] = useState('');
  const [showConversationModal, setShowConversationModal] = useState(false);
  const [newConversationName, setNewConversationName] = useState('');
  const [editingConversationId, setEditingConversationId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<{type: 'message' | 'conversation', id: string} | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Simuler une connexion WebSocket
  useEffect(() => {
    console.log('🔄 Simulation connexion WebSocket...');
    
    const timer = setTimeout(() => {
      console.log('✅ Connecté au chat (simulation)');
      setSocketConnected(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Charger les messages de la conversation active
  useEffect(() => {
    if (activeRoom) {
      const roomMessages = allMessages[activeRoom as keyof typeof allMessages] || [];
      setMessages(roomMessages);
      
      // Marquer comme lu
      setConversations(prev => 
        prev.map(conv => 
          conv.id === activeRoom 
            ? { ...conv, unreadCount: 0 }
            : conv
        )
      );
    }
  }, [activeRoom]);

  // Scroll vers le bas des messages
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // CRUD DES MESSAGES

  // Créer (envoyer) un message
  const handleSendMessage = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !activeRoom || !session?.user?.name) {
      console.log('❌ Message vide ou non connecté');
      return;
    }
    
    console.log('🚀 Envoi message:', newMessage);
    
    // Créer le message
    const newMessageObj: Message = {
      id: Date.now().toString(),
      content: newMessage,
      sender: session.user.name || 'Vous',
      senderId: 'current',
      timestamp: new Date().toISOString(),
      roomId: activeRoom
    };
    
    // Ajouter aux messages
    setMessages(prev => [...prev, newMessageObj]);
    setNewMessage('');
    
    // Mettre à jour la conversation
    setConversations(prev => 
      prev.map(conv => 
        conv.id === activeRoom 
          ? { 
              ...conv, 
              lastMessage: newMessage,
              lastMessageAt: new Date().toISOString(),
              unreadCount: 0
            }
          : conv
      )
    );
    
    // Simuler une réponse automatique après 2 secondes
    if (activeRoom === 'room1') {
      setIsTyping(true);
      setTimeout(() => {
        const autoReply: Message = {
          id: (Date.now() + 1).toString(),
          content: 'Merci pour votre message ! Notre équipe support vous répondra dans les plus brefs délais.',
          sender: 'Support',
          senderId: 'support1',
          timestamp: new Date().toISOString(),
          roomId: activeRoom
        };
        setMessages(prev => [...prev, autoReply]);
        setIsTyping(false);
      }, 2000);
    }
    
  }, [newMessage, activeRoom, session]);

  // Lire (sélectionner) une conversation
  const handleSelectConversation = useCallback((conversationId: string) => {
    setActiveRoom(conversationId);
    setEditingMessageId(null);
  }, []);

  // Mettre à jour (éditer) un message
  const handleEditMessage = useCallback((messageId: string, currentContent: string) => {
    setEditingMessageId(messageId);
    setEditMessageContent(currentContent);
    
    // Focus sur l'input après un petit délai
    setTimeout(() => {
      editInputRef.current?.focus();
    }, 100);
  }, []);

  const handleSaveEdit = useCallback((messageId: string) => {
    if (!editMessageContent.trim()) return;
    
    setMessages(prev => 
      prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, content: editMessageContent, isEdited: true }
          : msg
      )
    );
    
    setEditingMessageId(null);
    setEditMessageContent('');
    
    // Mettre à jour le dernier message de la conversation si nécessaire
    const editedMessage = messages.find(msg => msg.id === messageId);
    if (editedMessage && activeRoom === editedMessage.roomId) {
      setConversations(prev => 
        prev.map(conv => 
          conv.id === activeRoom 
            ? { ...conv, lastMessage: editMessageContent }
            : conv
        )
      );
    }
  }, [editMessageContent, messages, activeRoom]);

  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditMessageContent('');
  }, []);

  // Supprimer un message
  const handleDeleteMessage = useCallback((messageId: string) => {
    const messageToDelete = messages.find(msg => msg.id === messageId);
    
    setMessages(prev => 
      prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, content: 'Ce message a été supprimé', isDeleted: true }
          : msg
      )
    );
    
    // Si c'était le dernier message, mettre à jour la conversation
    if (messageToDelete && messages[messages.length - 1].id === messageId) {
      const previousMessage = messages[messages.length - 2];
      setConversations(prev => 
        prev.map(conv => 
          conv.id === activeRoom 
            ? { 
                ...conv, 
                lastMessage: previousMessage?.content || 'Aucun message',
                lastMessageAt: previousMessage?.timestamp || conv.lastMessageAt
              }
            : conv
        )
      );
    }
    
    setShowDeleteModal(null);
  }, [messages, activeRoom]);

  // CRUD DES CONVERSATIONS

  // Créer une conversation
  const handleCreateConversation = useCallback(() => {
    if (!newConversationName.trim()) return;
    
    setCreatingConversation(true);
    
    setTimeout(() => {
      const newConversation: Conversation = {
        id: `conv_${Date.now()}`,
        name: newConversationName,
        unreadCount: 0,
        isGroup: false,
        participants: [{ userId: 'current', name: session?.user?.name || 'Vous' }]
      };
      
      // Ajouter à la liste
      setConversations(prev => [newConversation, ...prev]);
      
      // Créer un stockage pour ses messages
      allMessages[newConversation.id as keyof typeof allMessages] = [];
      
      // Sélectionner la nouvelle conversation
      setActiveRoom(newConversation.id);
      
      // Ajouter un message de bienvenue
      const welcomeMessage: Message = {
        id: `welcome_${Date.now()}`,
        content: 'Bonjour ! Vous pouvez commencer à discuter ici.',
        sender: 'Système',
        senderId: 'system',
        timestamp: new Date().toISOString(),
        roomId: newConversation.id
      };
      
      setMessages([welcomeMessage]);
      allMessages[newConversation.id as keyof typeof allMessages].push(welcomeMessage);
      
      setCreatingConversation(false);
      setNewConversationName('');
      setShowConversationModal(false);
      
      console.log(`✅ Conversation créée: ${newConversation.name}`);
      
    }, 800);
  }, [newConversationName, session?.user?.name]);

  // Mettre à jour (renommer) une conversation
  const handleRenameConversation = useCallback((conversationId: string, newName: string) => {
    if (!newName.trim()) return;
    
    setConversations(prev => 
      prev.map(conv => 
        conv.id === conversationId 
          ? { ...conv, name: newName }
          : conv
      )
    );
    
    setEditingConversationId(null);
  }, []);

  // Supprimer une conversation
  const handleDeleteConversation = useCallback((conversationId: string) => {
    // Supprimer la conversation
    setConversations(prev => prev.filter(conv => conv.id !== conversationId));
    
    // Si c'était la conversation active, sélectionner la première disponible
    if (activeRoom === conversationId) {
      const remainingConversations = conversations.filter(conv => conv.id !== conversationId);
      if (remainingConversations.length > 0) {
        setActiveRoom(remainingConversations[0].id);
      } else {
        setActiveRoom('');
      }
    }
    
    // Supprimer ses messages
    delete allMessages[conversationId as keyof typeof allMessages];
    
    setShowDeleteModal(null);
  }, [activeRoom, conversations]);

  // Filtrer les conversations par recherche
  const filteredConversations = conversations.filter(conv => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      conv.name.toLowerCase().includes(term) ||
      conv.lastMessage?.toLowerCase().includes(term) ||
      conv.participants?.some(p => p.name.toLowerCase().includes(term))
    );
  });

  // Reconnecter manuellement
  const handleReconnect = useCallback(() => {
    console.log('🔌 Tentative de reconnexion...');
    setSocketConnected(false);
    
    setTimeout(() => {
      setSocketConnected(true);
      console.log('✅ Reconnecté !');
    }, 1000);
  }, []);

  // Formatage
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('fr-FR', { 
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

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de la messagerie...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    router.push('/login');
    return null;
  }

  const activeConversation = conversations.find(c => c.id === activeRoom);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Modal suppression */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              {showDeleteModal.type === 'message' 
                ? 'Voulez-vous vraiment supprimer ce message ? Cette action est irréversible.'
                : 'Voulez-vous vraiment supprimer cette conversation ? Tous les messages seront perdus.'}
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (showDeleteModal.type === 'message') {
                    handleDeleteMessage(showDeleteModal.id);
                  } else {
                    handleDeleteConversation(showDeleteModal.id);
                  }
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal création conversation */}
      {showConversationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Créer une nouvelle conversation
            </h3>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom de la conversation
              </label>
              <input
                type="text"
                value={newConversationName}
                onChange={(e) => setNewConversationName(e.target.value)}
                placeholder="Ex: Projet Marketing"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowConversationModal(false);
                  setNewConversationName('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateConversation}
                disabled={!newConversationName.trim() || creatingConversation}
                className={`px-4 py-2 rounded-lg ${
                  !newConversationName.trim() || creatingConversation
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {creatingConversation ? 'Création...' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}


      <div className="max-w-7xl mx-auto">
      
        <div className="flex h-screen">
          {/* Sidebar */}
          <div className="w-80 border-r bg-white flex flex-col shadow-lg">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between mb-4">
                <a href="/"> <ArrowLeft className="w-7 h-7 text-black"/>  </a>
                <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${socketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                  <span className="text-sm text-gray-500">
                    {socketConnected ? 'En ligne' : 'Hors ligne'}
                  </span>
                </div>
              </div>
              
              {/* Recherche */}
              <div className="mb-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
              
              {/* Bouton nouvelle conversation */}
              <button
                onClick={() => setShowConversationModal(true)}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition duration-200 flex items-center justify-center font-medium shadow-md hover:shadow-lg"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Nouvelle conversation
              </button>
            </div>

            {/* Liste des conversations */}
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                  </div>
                  <p className="text-gray-500 font-medium">Aucune conversation</p>
                  <button
                    onClick={() => setShowConversationModal(true)}
                    className="mt-4 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Créer votre première conversation
                  </button>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredConversations.map((conv) => {
                    const isActive = activeRoom === conv.id;
                    
                    return (
                      <div
                        key={conv.id}
                        className={`group ${isActive ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                      >
                        <div className="p-4">
                          <div className="flex items-center">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                              conv.isGroup ? 'bg-purple-100' : 'bg-indigo-100'
                            }`}>
                              <span className={`font-semibold ${
                                conv.isGroup ? 'text-purple-600' : 'text-indigo-600'
                              }`}>
                                {conv.name.charAt(0)}
                              </span>
                            </div>
                            
                            <div className="ml-4 flex-1 min-w-0">
                              <div className="flex justify-between items-start">
                                {editingConversationId === conv.id ? (
                                  <input
                                    type="text"
                                    defaultValue={conv.name}
                                    onBlur={(e) => handleRenameConversation(conv.id, e.target.value)}
                                    onKeyPress={(e) => {
                                      if (e.key === 'Enter') {
                                        handleRenameConversation(conv.id, e.currentTarget.value);
                                      }
                                    }}
                                    className="text-sm font-semibold border-b border-gray-300 focus:outline-none focus:border-indigo-500"
                                    autoFocus
                                  />
                                ) : (
                                  <button
                                    onClick={() => handleSelectConversation(conv.id)}
                                    className="text-left"
                                  >
                                    <h3 className={`font-semibold truncate ${
                                      isActive ? 'text-indigo-700' : 'text-gray-900'
                                    }`}>
                                      {conv.name}
                                    </h3>
                                  </button>
                                )}
                                
                                <div className="flex items-center space-x-1">
                                  {conv.lastMessageAt && (
                                    <span className="text-xs text-gray-500 whitespace-nowrap">
                                      {formatTime(conv.lastMessageAt)}
                                    </span>
                                  )}
                                  <button
                                    onClick={() => setShowDeleteModal({ type: 'conversation', id: conv.id })}
                                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1"
                                    title="Supprimer"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                              
                              <button
                                onClick={() => handleSelectConversation(conv.id)}
                                className="text-left w-full"
                              >
                                <p className="text-sm text-gray-500 truncate mt-1">
                                  {conv.lastMessage || 'Commencez la conversation...'}
                                </p>
                                
                                <div className="flex items-center justify-between mt-1">
                                  <span className="text-xs text-gray-400">
                                    {conv.participants?.length || 1} participant{conv.participants?.length !== 1 ? 's' : ''}
                                  </span>
                                  {conv.unreadCount > 0 && !isActive && (
                                    <span className="bg-indigo-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                                      {conv.unreadCount}
                                    </span>
                                  )}
                                </div>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            {/* Profil utilisateur */}
            <div className="p-4 border-t bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 border-2 border-indigo-200 flex items-center justify-center">
                    <span className="text-indigo-600 font-semibold">
                      {session.user?.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">
                      {session.user?.name || 'Utilisateur'}
                    </p>
                    <div className="flex items-center">
                      <div className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-500' : 'bg-red-500'} mr-2`}></div>
                      <p className="text-xs text-gray-500">
                        {socketConnected ? 'Connecté' : 'Hors ligne'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Zone de chat */}
          <div className="flex-1 flex flex-col">
            {activeRoom && activeConversation ? (
              <>
                {/* En-tête de conversation */}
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
                        <div className="flex items-center">
                          <h2 className="text-lg font-semibold text-gray-900">
                            {activeConversation.name}
                          </h2>
                          <button
                            onClick={() => setEditingConversationId(activeConversation.id)}
                            className="ml-2 text-gray-400 hover:text-indigo-600"
                            title="Renommer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex items-center mt-1">
                          <div className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'} mr-2`}></div>
                          <p className="text-sm text-gray-500">
                            {socketConnected 
                              ? `${messages.length} message${messages.length !== 1 ? 's' : ''}`
                              : 'Connexion en cours...'}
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
                        Aucun message dans cette conversation
                      </h3>
                      <p className="text-gray-500">
                        Envoyez le premier message pour commencer !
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
                                className={`group flex ${msg.senderId === 'current' ? 'justify-end' : 'justify-start'}`}
                              >
                                <div className="relative">
                                  <div
                                    className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                                      msg.senderId === 'current'
                                        ? 'bg-indigo-600 text-white rounded-br-none'
                                        : 'bg-white border shadow-sm text-gray-900 rounded-bl-none'
                                    } ${msg.isDeleted ? 'opacity-60' : ''}`}
                                  >
                                    {msg.senderId !== 'current' && (
                                      <div className="text-xs font-semibold text-indigo-600 mb-1">
                                        {msg.sender}
                                      </div>
                                    )}
                                    
                                    {editingMessageId === msg.id ? (
                                      <div className="flex items-center">
                                        <input
                                          ref={editInputRef}
                                          type="text"
                                          value={editMessageContent}
                                          onChange={(e) => setEditMessageContent(e.target.value)}
                                          onKeyPress={(e) => {
                                            if (e.key === 'Enter') {
                                              handleSaveEdit(msg.id);
                                            }
                                          }}
                                          className="flex-1 bg-transparent border-b border-white/30 focus:outline-none"
                                        />
                                        <div className="flex space-x-2 ml-2">
                                          <button
                                            onClick={() => handleSaveEdit(msg.id)}
                                            className="text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded"
                                          >
                                            ✓
                                          </button>
                                          <button
                                            onClick={handleCancelEdit}
                                            className="text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded"
                                          >
                                            ✗
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <>
                                        <p className="whitespace-pre-wrap">
                                          {msg.isDeleted ? '🗑️ Ce message a été supprimé' : msg.content}
                                        </p>
                                        <div className="mt-2 flex justify-end items-center">
                                          <span className={`text-xs ${msg.senderId === 'current' ? 'text-indigo-200' : 'text-gray-400'}`}>
                                            {formatTime(msg.timestamp)}
                                            {msg.isEdited && ' (modifié)'}
                                          </span>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                  
                                  {/* Boutons d'actions (CRUD) */}
                                  {msg.senderId === 'current' && !msg.isDeleted && editingMessageId !== msg.id && (
                                    <div className="absolute right-0 top-0 -mr-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <div className="flex flex-col space-y-1">
                                        <button
                                          onClick={() => handleEditMessage(msg.id, msg.content)}
                                          className="p-1 bg-gray-100 hover:bg-gray-200 rounded"
                                          title="Modifier"
                                        >
                                          <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={() => setShowDeleteModal({ type: 'message', id: msg.id })}
                                          className="p-1 bg-gray-100 hover:bg-red-100 rounded"
                                          title="Supprimer"
                                        >
                                          <svg className="w-3 h-3 text-gray-600 hover:text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                          </svg>
                                        </button>
                                      </div>
                                    </div>
                                  )}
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

                {/* Formulaire d'envoi */}
                <div className="bg-white border-t p-4 shadow-lg">
                  <form onSubmit={handleSendMessage} className="flex items-center">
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
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center max-w-md">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                    <svg className="w-12 h-12 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-3">
                    Sélectionnez une conversation
                  </h2>
                  <p className="text-gray-600 mb-6">
                    Créez ou sélectionnez une conversation pour commencer à discuter.
                  </p>
                  <button
                    onClick={() => setShowConversationModal(true)}
                    className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition duration-200 font-medium"
                  >
                    Créer une conversation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
