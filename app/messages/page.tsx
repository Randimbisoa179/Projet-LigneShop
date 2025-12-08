// app/messages/page.tsx - VERSION COMPLÈTE CORRIGÉE
'use client'

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

// Types adaptés à Prisma
interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  online?: boolean;
  isAdmin?: boolean;
  lastSeenAt?: string;
}

interface Message {
  id: string;
  content: string;
  sender: string;
  senderId: string;
  senderAvatar?: string;
  timestamp: string;
  roomId: string;
  isEdited?: boolean;
  isDeleted?: boolean;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  contentType?: string;
  reactions?: Array<{ emoji: string; user: User }>;
  seen?: boolean;
}

interface Conversation {
  id: string;
  name: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  isGroup: boolean;
  participants: User[];
  createdAt: string;
  updatedAt: string;
}

export default function MessagesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  // États
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  
  const [newMessage, setNewMessage] = useState('');
  const [socketConnected, setSocketConnected] = useState(true);
  const [loading, setLoading] = useState({
    conversations: true,
    messages: false,
    users: false,
    sending: false
  });
  
  const [searchTerm, setSearchTerm] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editMessageContent, setEditMessageContent] = useState('');
  
  const [showConversationModal, setShowConversationModal] = useState(false);
  const [newConversationName, setNewConversationName] = useState('');
  const [newConversationUsers, setNewConversationUsers] = useState<string[]>([]);
  
  const [showDeleteModal, setShowDeleteModal] = useState<{type: 'message' | 'conversation', id: string, deleteForAll?: boolean} | null>(null);
  const [showAddParticipantModal, setShowAddParticipantModal] = useState(false);
  const [participantSearch, setParticipantSearch] = useState('');
  const [showParticipantsList, setShowParticipantsList] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Charger les conversations
  const fetchConversations = useCallback(async () => {
    if (!session?.user?.email) return;
    
    setLoading(prev => ({ ...prev, conversations: true }));
    
    try {
      const response = await fetch(`/api/conversations?search=${encodeURIComponent(searchTerm)}`);
      const data = await response.json();
      
      if (data.success) {
        setConversations(data.conversations);
        
        // Sélectionner la première conversation si aucune n'est active
        if (!activeRoom && data.conversations.length > 0) {
          setActiveRoom(data.conversations[0].id);
        }
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des conversations:', error);
    } finally {
      setLoading(prev => ({ ...prev, conversations: false }));
    }
  }, [session, searchTerm, activeRoom]);

  // Charger les messages de la conversation active
  const fetchMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) return;
    
    setLoading(prev => ({ ...prev, messages: true }));
    
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`);
      const data = await response.json();
      
      if (data.success) {
        setMessages(data.messages);
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des messages:', error);
    } finally {
      setLoading(prev => ({ ...prev, messages: false }));
    }
  }, []);

  // Rechercher des utilisateurs
  const searchUsers = useCallback(async (query: string, excludeConversationId?: string) => {
    setLoading(prev => ({ ...prev, users: true }));
    
    try {
      const url = `/api/users/search?q=${encodeURIComponent(query)}${excludeConversationId ? `&excludeConversationId=${excludeConversationId}` : ''}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        setAvailableUsers(data.users);
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de la recherche d\'utilisateurs:', error);
    } finally {
      setLoading(prev => ({ ...prev, users: false }));
    }
  }, []);

  // Effets
  useEffect(() => {
    if (session?.user?.email) {
      fetchConversations();
    }
  }, [session, fetchConversations]);

  useEffect(() => {
    if (activeRoom) {
      fetchMessages(activeRoom);
    }
  }, [activeRoom, fetchMessages]);

  useEffect(() => {
    if (showAddParticipantModal || showConversationModal) {
      searchUsers(participantSearch, activeRoom || undefined);
    }
  }, [participantSearch, showAddParticipantModal, showConversationModal, activeRoom, searchUsers]);

  // Scroll vers le bas des messages
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Simuler le typing indicator
  useEffect(() => {
    if (isTyping) {
      const timer = setTimeout(() => {
        setIsTyping(false);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [isTyping]);

  // FONCTION CORRIGÉE POUR RETIRER UN PARTICIPANT
  const handleRemoveParticipant = useCallback(async (userId: string) => {
    console.log('handleRemoveParticipant appelé avec userId:', userId);
    
    if (!userId || userId === 'undefined') {
      alert('ID utilisateur invalide');
      return;
    }
    
    if (!activeRoom) {
      alert('Aucune conversation sélectionnée');
      return;
    }
    
    if (!activeConversation) {
      alert('Conversation non chargée');
      return;
    }
    
    // Trouver le participant
    const participantToRemove = activeConversation.participants.find(
      p => p.id === userId
    );
    
    if (!participantToRemove) {
      alert('Participant non trouvé');
      return;
    }
    
    // Ne pas permettre de se retirer soi-même
    if (participantToRemove.id === session?.user?.id) {
      alert('Vous ne pouvez pas vous retirer vous-même');
      return;
    }
    
    // Confirmation
    if (!confirm(`Retirer ${participantToRemove.name} de la conversation ?`)) {
      return;
    }
    
    try {
      // Appel API CORRECT - utiliser userId dans l'URL
      const response = await fetch(`/api/conversations/${activeRoom}/participants/${userId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      console.log('Réponse API:', data);
      
      if (data.success) {
        // Mettre à jour les conversations localement
        setConversations(prev => prev.map(conv => 
          conv.id === activeRoom
            ? {
                ...conv,
                participants: conv.participants.filter(p => p.id !== userId)
              }
            : conv
        ));
        
        // Ajouter un message système
        const systemMessage: Message = {
          id: `sys_${Date.now()}`,
          content: `${participantToRemove.name} a été retiré de la conversation`,
          sender: 'Système',
          senderId: 'system',
          timestamp: new Date().toISOString(),
          roomId: activeRoom
        };
        
        setMessages(prev => [...prev, systemMessage]);
        
        // Rafraîchir les conversations
        fetchConversations();
        
        alert(`${participantToRemove.name} a été retiré avec succès`);
        
      } else {
        alert(`Erreur: ${data.error}`);
      }
      
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur de connexion au serveur');
    }
  }, [activeRoom,  session?.user?.id, fetchConversations]);

  // Fonctions CRUD existantes (inchangées)
  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !activeRoom || !session?.user?.email || loading.sending) {
      return;
    }
    
    setLoading(prev => ({ ...prev, sending: true }));
    
    try {
      const response = await fetch(`/api/conversations/${activeRoom}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMessage })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        fetchConversations();
        
        if (activeRoom.includes('support')) {
          setIsTyping(true);
          setTimeout(async () => {
            const autoResponse = await fetch(`/api/conversations/${activeRoom}/messages`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                content: 'Merci pour votre message ! Notre équipe vous répondra dans les plus brefs délais.' 
              })
            });
            
            const responseData = await autoResponse.json();
            if (responseData.success) {
              setMessages(prev => [...prev, responseData.message]);
              fetchConversations();
            }
            setIsTyping(false);
          }, 1500);
        }
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
    } finally {
      setLoading(prev => ({ ...prev, sending: false }));
    }
  }, [newMessage, activeRoom, session, loading.sending, fetchConversations]);

  const handleSelectConversation = useCallback((conversationId: string) => {
    setActiveRoom(conversationId);
    setEditingMessageId(null);
    setShowParticipantsList(false);
  }, []);

  const handleCreateConversation = useCallback(async () => {
    if (newConversationUsers.length === 0) return;
    
    setLoading(prev => ({ ...prev, sending: true }));
    
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newConversationName.trim() || null,
          participantIds: newConversationUsers
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setConversations(prev => [data.conversation, ...prev]);
        setActiveRoom(data.conversation.id);
        setNewConversationName('');
        setNewConversationUsers([]);
        setShowConversationModal(false);
        setParticipantSearch('');
        fetchMessages(data.conversation.id);
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de la création de conversation:', error);
    } finally {
      setLoading(prev => ({ ...prev, sending: false }));
    }
  }, [newConversationName, newConversationUsers, fetchMessages]);

  const handleAddParticipant = useCallback(async (userId: string) => {
    if (!activeRoom) return;
    
    setLoading(prev => ({ ...prev, sending: true }));
    
    try {
      const response = await fetch(`/api/conversations/${activeRoom}/participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      
      if (data.success) {
        const user = availableUsers.find(u => u.id === userId);
        if (user) {
          setConversations(prev => prev.map(conv => 
            conv.id === activeRoom
              ? {
                  ...conv,
                  participants: [...conv.participants, user],
                  isGroup: true
                }
              : conv
          ));
          
          const systemMessage: Message = {
            id: `sys_${Date.now()}`,
            content: `${user.name} a rejoint la conversation`,
            sender: 'Système',
            senderId: 'system',
            timestamp: new Date().toISOString(),
            roomId: activeRoom
          };
          
          setMessages(prev => [...prev, systemMessage]);
        }
        
        setShowAddParticipantModal(false);
        setParticipantSearch('');
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout du participant:', error);
    } finally {
      setLoading(prev => ({ ...prev, sending: false }));
    }
  }, [activeRoom, availableUsers]);

  const handleEditMessage = useCallback(async (messageId: string) => {
    if (!editMessageContent.trim() || !activeRoom) return;
    
    setLoading(prev => ({ ...prev, sending: true }));
    
    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editMessageContent })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, content: editMessageContent, isEdited: true }
            : msg
        ));
        
        const updatedMessage = messages.find(msg => msg.id === messageId);
        if (updatedMessage && messages[messages.length - 1]?.id === messageId) {
          fetchConversations();
        }
        
        setEditingMessageId(null);
        setEditMessageContent('');
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de la modification du message:', error);
    } finally {
      setLoading(prev => ({ ...prev, sending: false }));
    }
  }, [editMessageContent, activeRoom, messages, fetchConversations]);

  const handleDeleteMessage = useCallback(async (messageId: string, deleteForAll: boolean = false) => {
    if (!activeRoom) return;
    
    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteForAll })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, content: 'Ce message a été supprimé', isDeleted: true }
            : msg
        ));
        
        const deletedMessage = messages.find(msg => msg.id === messageId);
        if (deletedMessage && messages[messages.length - 1]?.id === messageId) {
          fetchConversations();
        }
        
        setShowDeleteModal(null);
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de la suppression du message:', error);
    }
  }, [activeRoom, messages, fetchConversations]);

  const handleDeleteConversation = useCallback(async (conversationId: string) => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setConversations(prev => prev.filter(conv => conv.id !== conversationId));
        
        if (activeRoom === conversationId) {
          const remaining = conversations.filter(conv => conv.id !== conversationId);
          setActiveRoom(remaining.length > 0 ? remaining[0].id : null);
        }
        
        setShowDeleteModal(null);
      } else {
        console.error('Erreur API:', data.error);
      }
    } catch (error) {
      console.error('Erreur lors de la suppression de conversation:', error);
    }
  }, [activeRoom, conversations]);

  const handleRenameConversation = useCallback(async (conversationId: string, newName: string) => {
    if (!newName.trim()) return;
    
    try {
      const response = await fetch(`/api/conversations/${conversationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setConversations(prev => prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, name: newName }
            : conv
        ));
      }
    } catch (error) {
      console.error('Erreur lors du renommage de la conversation:', error);
    }
  }, []);

  const toggleUserInNewConversation = useCallback((userId: string) => {
    setNewConversationUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  }, []);

  // Fonctions utilitaires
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

  // Filtrer les conversations par recherche
  const filteredConversations = conversations.filter(conv => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      conv.name?.toLowerCase().includes(term) ||
      conv.lastMessage?.toLowerCase().includes(term) ||
      conv.participants?.some(p => 
        p.name.toLowerCase().includes(term) ||
        p.email.toLowerCase().includes(term)
      )
    );
  });

  // Grouper les messages par date
  const groupedMessages = messages.reduce((groups: { [key: string]: Message[] }, message) => {
    const date = formatDate(message.timestamp);
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  const activeConversation = conversations.find(c => c.id === activeRoom);

  // Rendu conditionnel
  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center bg-gray-50">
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

  return (
    <div className="bg-white mx-auto">
      {/* Modaux (inchangés) */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              {showDeleteModal.type === 'message' 
                ? `Voulez-vous vraiment ${showDeleteModal.deleteForAll ? 'supprimer ce message pour tous' : 'supprimer ce message'} ?`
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
                    handleDeleteMessage(showDeleteModal.id, showDeleteModal.deleteForAll);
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

      {showConversationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Créer une nouvelle conversation
            </h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom de la conversation (optionnel)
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

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ajouter des participants *
              </label>
              <input
                type="text"
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder="Rechercher des utilisateurs..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
              />
              <div className="max-h-48 overflow-y-auto border rounded-lg p-2">
                {loading.users ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
                  </div>
                ) : availableUsers.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">
                    Aucun utilisateur trouvé
                  </p>
                ) : (
                  availableUsers.map(user => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                    >
                      <div className="flex items-center">
                        <div className="relative">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full" />
                            ) : (
                              <span className="text-indigo-600 text-sm font-semibold">
                                {user.name.charAt(0)}
                              </span>
                            )}
                          </div>
                          <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-white ${
                            user.online ? 'bg-green-500' : 'bg-gray-400'
                          }`} />
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleUserInNewConversation(user.id)}
                        className={`px-3 py-1 rounded text-sm ${
                          newConversationUsers.includes(user.id)
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {newConversationUsers.includes(user.id) ? '✓ Ajouté' : 'Ajouter'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowConversationModal(false);
                  setNewConversationName('');
                  setNewConversationUsers([]);
                  setParticipantSearch('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateConversation}
                disabled={newConversationUsers.length === 0 || loading.sending}
                className={`px-4 py-2 rounded-lg ${
                  newConversationUsers.length === 0 || loading.sending
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {loading.sending ? 'Création...' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddParticipantModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Ajouter un participant
            </h3>
            
            <div className="mb-4">
              <input
                type="text"
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder="Rechercher un utilisateur..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
            </div>
            
            <div className="max-h-60 overflow-y-auto mb-6">
              {loading.users ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
                </div>
              ) : availableUsers.length === 0 ? (
                <p className="text-center text-gray-500 py-4">
                  Tous les utilisateurs sont déjà dans cette conversation
                </p>
              ) : (
                availableUsers.map(user => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full" />
                          ) : (
                            <span className="text-indigo-600 font-semibold">
                              {user.name.charAt(0)}
                            </span>
                          )}
                        </div>
                        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                          user.online ? 'bg-green-500' : 'bg-gray-400'
                        }`} />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddParticipant(user.id)}
                      disabled={loading.sending}
                      className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {loading.sending ? 'Ajout...' : 'Ajouter'}
                    </button>
                  </div>
                ))
              )}
            </div>
            
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setShowAddParticipantModal(false);
                  setParticipantSearch('');
                }}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                Fermer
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
              
              <div className="mb-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Rechercher conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
              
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
              {loading.conversations ? (
                <div className="p-6 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Chargement des conversations...</p>
                </div>
              ) : filteredConversations.length === 0 ? (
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
                    const otherParticipants = conv.participants.filter(p => p.id !== session.user?.id);
                    const displayName = conv.name || (otherParticipants.length === 1 
                      ? otherParticipants[0].name 
                      : otherParticipants.map(p => p.name).join(', '));
                    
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
                              {conv.isGroup ? (
                                <span className="text-purple-600 font-semibold">
                                  {displayName.charAt(0)}
                                </span>
                              ) : otherParticipants[0]?.avatar ? (
                                <img 
                                  src={otherParticipants[0].avatar} 
                                  alt={otherParticipants[0].name}
                                  className="w-12 h-12 rounded-full"
                                />
                              ) : (
                                <span className="text-indigo-600 font-semibold">
                                  {displayName.charAt(0)}
                                </span>
                              )}
                            </div>
                            
                            <div className="ml-4 flex-1 min-w-0">
                              <div className="flex justify-between items-start">
                                <button
                                  onClick={() => handleSelectConversation(conv.id)}
                                  className="text-left"
                                >
                                  <h3 className={`font-semibold truncate ${
                                    isActive ? 'text-indigo-700' : 'text-gray-900'
                                  }`}>
                                    {displayName}
                                    {conv.isGroup && (
                                      <span className="ml-1 text-xs text-gray-500 font-normal">
                                        ({conv.participants.length})
                                      </span>
                                    )}
                                  </h3>
                                </button>
                                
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
                                    {conv.participants.slice(0, 3).map(p => p.name.split(' ')[0]).join(', ')}
                                    {conv.participants.length > 3 && '...'}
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
                    {session.user?.image ? (
                      <img 
                        src={session.user.image} 
                        alt={session.user.name || 'Utilisateur'}
                        className="w-10 h-10 rounded-full"
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-indigo-600 font-semibold">
                        {session.user?.name?.charAt(0) || 'U'}
                      </span>
                    )}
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
            {!activeRoom ? (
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
            ) : !activeConversation ? (
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Chargement de la conversation...</p>
                </div>
              </div>
            ) : (
              <>
                {/* En-tête de conversation */}
                <div className="bg-white border-b px-6 py-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        activeConversation.isGroup ? 'bg-purple-100' : 'bg-indigo-100'
                      }`}>
                        {activeConversation.isGroup ? (
                          <span className="text-purple-600 font-semibold text-xl">
                            {activeConversation.name?.charAt(0) || activeConversation.participants[0]?.name?.charAt(0) || 'C'}
                          </span>
                        ) : activeConversation.participants.find(p => p.id !== session.user?.id)?.avatar ? (
                          <img 
                            src={activeConversation.participants.find(p => p.id !== session.user?.id)?.avatar} 
                            alt={activeConversation.participants.find(p => p.id !== session.user?.id)?.name}
                            className="w-12 h-12 rounded-full"
                            crossOrigin="anonymous"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-indigo-600 font-semibold text-xl">
                            {activeConversation.name?.charAt(0) || activeConversation.participants.find(p => p.id !== session.user?.id)?.name?.charAt(0) || 'C'}
                          </span>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center">
                          <h2 className="text-lg font-semibold text-gray-900">
                            {activeConversation.name || activeConversation.participants.filter(p => p.id !== session.user?.id).map(p => p.name).join(', ')}
                            {activeConversation.isGroup && (
                              <span className="ml-2 text-xs text-gray-500 font-normal">
                                Groupe • {activeConversation.participants.length} participants
                              </span>
                            )}
                          </h2>
                          {activeConversation.isGroup && (
                            <>
                              <button
                                onClick={() => {
                                  const newName = prompt('Nouveau nom de la conversation:', activeConversation.name || '');
                                  if (newName !== null) {
                                    handleRenameConversation(activeConversation.id, newName);
                                  }
                                }}
                                className="ml-2 text-gray-400 hover:text-indigo-600"
                                title="Renommer"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => setShowAddParticipantModal(true)}
                                className="ml-2 text-gray-400 hover:text-indigo-600"
                                title="Ajouter un participant"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                </svg>
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setShowParticipantsList(!showParticipantsList)}
                            className="ml-2 text-gray-400 hover:text-indigo-600"
                            title="Voir les participants"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                          </button>
                        </div>
                        
                        {/* Liste des participants */}
                        {showParticipantsList && activeConversation.participants && (
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-sm font-medium text-gray-700">Participants ({activeConversation.participants.length})</h4>
                              {activeConversation.isGroup && (
                                <button
                                  onClick={() => setShowAddParticipantModal(true)}
                                  className="text-xs text-indigo-600 hover:text-indigo-700"
                                >
                                  + Ajouter
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {activeConversation.participants.map((participant) => (
                                <div
                                  key={participant.id}
                                  className="flex items-center bg-white px-3 py-1.5 rounded-full text-sm border shadow-sm"
                                >
                                  {participant.avatar ? (
                                    <img 
                                      src={participant.avatar} 
                                      alt={participant.name}
                                      className="w-6 h-6 rounded-full mr-2"
                                      crossOrigin="anonymous"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center mr-2">
                                      <span className="text-xs text-indigo-600 font-semibold">
                                        {participant.name.charAt(0)}
                                      </span>
                                    </div>
                                  )}
                                  <span className={participant.id === session.user?.id ? 'text-indigo-600 font-medium' : 'text-gray-700'}>
                                    {participant.name}
                                  </span>
                                  {/* BOUTON RETIRER - CORRIGÉ */}
                                  {participant.id !== session.user?.id && activeConversation.isGroup && (
                                    <button
                                      onClick={() => {
                                        console.log('Clic sur retirer pour:', participant);
                                        handleRemoveParticipant(participant.id);
                                      }}
                                      className="ml-2 text-gray-400 hover:text-red-500 p-1 hover:bg-red-50 rounded"
                                      title="Retirer"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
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
                  {loading.messages ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Chargement des messages...</p>
                      </div>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Aucun message dans cette conversation
                      </h3>
                      <p className="text-gray-500 mb-4">
                        Envoyez le premier message pour commencer !
                      </p>
                      {activeConversation.participants && activeConversation.participants.length > 1 && (
                        <p className="text-sm text-gray-400">
                          Participants: {activeConversation.participants.map(p => p.name).join(', ')}
                        </p>
                      )}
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
                                className={`group flex ${msg.senderId === session.user?.id ? 'justify-end' : 'justify-start'}`}
                              >
                                <div className="relative">
                                  <div
                                    className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                                      msg.senderId === session.user?.id
                                        ? 'bg-indigo-600 text-white rounded-br-none'
                                        : 'bg-white border shadow-sm text-gray-900 rounded-bl-none'
                                    } ${msg.isDeleted ? 'opacity-60' : ''}`}
                                  >
                                    {msg.senderId !== session.user?.id && (
                                      <div className="flex items-center mb-1">
                                        {msg.senderAvatar && (
                                          <img 
                                            src={msg.senderAvatar} 
                                            alt={msg.sender}
                                            className="w-5 h-5 rounded-full mr-2"
                                          />
                                        )}
                                        <div className="text-xs font-semibold text-indigo-600">
                                          {msg.sender}
                                        </div>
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
                                              handleEditMessage(msg.id);
                                            }
                                          }}
                                          className="flex-1 bg-transparent border-b border-white/30 focus:outline-none"
                                        />
                                        <div className="flex space-x-2 ml-2">
                                          <button
                                            onClick={() => handleEditMessage(msg.id)}
                                            className="text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded"
                                          >
                                            ✓
                                          </button>
                                          <button
                                            onClick={() => {
                                              setEditingMessageId(null);
                                              setEditMessageContent('');
                                            }}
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
                                          <span className={`text-xs ${msg.senderId === session.user?.id ? 'text-indigo-200' : 'text-gray-400'}`}>
                                            {formatTime(msg.timestamp)}
                                            {msg.isEdited && ' (modifié)'}
                                          </span>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                  
                                  {/* Boutons d'actions */}
                                  {msg.senderId === session.user?.id && !msg.isDeleted && editingMessageId !== msg.id && (
                                    <div className="absolute right-0 top-0 -mr-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <div className="flex flex-col space-y-1">
                                        <button
                                          onClick={() => {
                                            setEditingMessageId(msg.id);
                                            setEditMessageContent(msg.content);
                                            setTimeout(() => editInputRef.current?.focus(), 100);
                                          }}
                                          className="p-1 bg-gray-100 hover:bg-gray-200 rounded"
                                          title="Modifier"
                                        >
                                          <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={() => setShowDeleteModal({ type: 'message', id: msg.id, deleteForAll: false })}
                                          className="p-1 bg-gray-100 hover:bg-red-100 rounded"
                                          title="Supprimer pour moi"
                                        >
                                          <svg className="w-3 h-3 text-gray-600 hover:text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={() => setShowDeleteModal({ type: 'message', id: msg.id, deleteForAll: true })}
                                          className="p-1 bg-gray-100 hover:bg-red-100 rounded"
                                          title="Supprimer pour tous"
                                        >
                                          <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.698-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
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
                        disabled={!socketConnected || loading.sending}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!newMessage.trim() || !socketConnected || loading.sending}
                      className={`px-6 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 flex items-center ${
                        !newMessage.trim() || !socketConnected || loading.sending
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
                      }`}
                    >
                      {loading.sending ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                          </svg>
                          <span className="ml-2">Envoyer</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
