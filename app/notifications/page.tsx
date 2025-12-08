// app/notifications/page.tsx
'use client'

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  Check, 
  X, 
  Trash2, 
  UserPlus, 
  MessageSquare, 
  Calendar, 
  AlertCircle,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'friend_request' | 'message' | 'event' | 'system' | 'group_invite' | 'mention';
  title: string;
  message: string;
  sender?: {
    id: string;
    name: string;
    avatar?: string;
  };
  data?: {
    conversationId?: string;
    eventId?: string;
    groupId?: string;
    userId?: string;
  };
  read: boolean;
  createdAt: string;
  expiresAt?: string;
  priority: 'low' | 'medium' | 'high';
}

export default function NotificationsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [showSettings, setShowSettings] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({
    friendRequests: true,
    messages: true,
    mentions: true,
    groupInvites: true,
    events: true,
    system: true,
    sound: true,
    vibration: false,
    emailNotifications: false,
    pushNotifications: true
  });

  // Charger les notifications
  const fetchNotifications = useCallback(async () => {
    if (!session?.user?.email) return;
    
    setLoading(true);
    try {
      // Simuler des données de notification (remplacez par votre API)
      const mockNotifications: Notification[] = [
        {
          id: '1',
          type: 'friend_request',
          title: 'Demande d\'ami',
          message: 'Jean Dupont souhaite vous ajouter comme ami',
          sender: {
            id: 'user123',
            name: 'Jean Dupont',
            avatar: 'https://i.pravatar.cc/150?img=1'
          },
          read: false,
          createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 min ago
          priority: 'medium'
        },
        {
          id: '2',
          type: 'message',
          title: 'Nouveau message',
          message: 'Vous avez reçu un nouveau message dans "Projet Marketing"',
          data: {
            conversationId: 'conv123'
          },
          read: false,
          createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 min ago
          priority: 'high'
        },
        {
          id: '3',
          type: 'group_invite',
          title: 'Invitation à un groupe',
          message: 'Marie invite vous à rejoindre le groupe "Développeurs React"',
          sender: {
            id: 'user456',
            name: 'Marie Curie',
            avatar: 'https://i.pravatar.cc/150?img=5'
          },
          read: true,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2h ago
          priority: 'medium'
        },
        {
          id: '4',
          type: 'mention',
          title: 'Mention',
          message: 'Pierre vous a mentionné dans un message',
          sender: {
            id: 'user789',
            name: 'Pierre Martin',
            avatar: 'https://i.pravatar.cc/150?img=8'
          },
          read: true,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5h ago
          priority: 'medium'
        },
        {
          id: '5',
          type: 'event',
          title: 'Nouvel événement',
          message: 'Réunion d\'équipe demain à 10h',
          read: false,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 jour
          priority: 'low'
        },
        {
          id: '6',
          type: 'system',
          title: 'Mise à jour système',
          message: 'Une nouvelle version de l\'application est disponible',
          read: true,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 jours
          priority: 'low'
        }
      ];

      setNotifications(mockNotifications);
      
      // Pour une vraie API :
      // const response = await fetch('/api/notifications');
      // const data = await response.json();
      // if (data.success) {
      //   setNotifications(data.notifications);
      // }
      
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  // Effet de chargement initial
  useEffect(() => {
    if (session?.user?.email) {
      fetchNotifications();
    }
  }, [session, fetchNotifications]);

  // Marquer une notification comme lue
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      // Simuler l'appel API
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, read: true } : notif
        )
      );
      
      // Pour une vraie API :
      // await fetch(`/api/notifications/${notificationId}/read`, { method: 'PUT' });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, []);

  // Marquer toutes comme lues
  const markAllAsRead = useCallback(async () => {
    try {
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, read: true }))
      );
      
      // Pour une vraie API :
      // await fetch('/api/notifications/read-all', { method: 'PUT' });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, []);

  // Supprimer une notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      setNotifications(prev => 
        prev.filter(notif => notif.id !== notificationId)
      );
      
      // Pour une vraie API :
      // await fetch(`/api/notifications/${notificationId}`, { method: 'DELETE' });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, []);

  // Supprimer toutes les notifications
  const deleteAllNotifications = useCallback(async () => {
    if (!confirm('Supprimer toutes les notifications ?')) return;
    
    try {
      setNotifications([]);
      
      // Pour une vraie API :
      // await fetch('/api/notifications', { method: 'DELETE' });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, []);

  // Accepter une demande d'ami
  const acceptFriendRequest = useCallback(async (notification: Notification) => {
    try {
      // Simuler l'acceptation
      alert(`Demande d'ami de ${notification.sender?.name} acceptée`);
      deleteNotification(notification.id);
      
      // Pour une vraie API :
      // await fetch(`/api/friends/accept/${notification.sender?.id}`, { method: 'POST' });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, [deleteNotification]);

  // Refuser une demande d'ami
  const declineFriendRequest = useCallback((notification: Notification) => {
    if (confirm(`Refuser la demande d'ami de ${notification.sender?.name} ?`)) {
      deleteNotification(notification.id);
    }
  }, [deleteNotification]);

  // Filtrer les notifications
  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.read;
    if (filter === 'read') return notif.read;
    return true;
  });

  // Grouper par date
  const groupedNotifications = filteredNotifications.reduce((groups: { [key: string]: Notification[] }, notif) => {
    const date = new Date(notif.createdAt).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(notif);
    return groups;
  }, {});

  // Statistiques
  const unreadCount = notifications.filter(n => !n.read).length;
  const totalCount = notifications.length;

  // Obtenir l'icône selon le type
  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'friend_request': return <UserPlus className="w-5 h-5" />;
      case 'message': return <MessageSquare className="w-5 h-5" />;
      case 'mention': return <AlertCircle className="w-5 h-5" />;
      case 'group_invite': return <UserPlus className="w-5 h-5" />;
      case 'event': return <Calendar className="w-5 h-5" />;
      case 'system': return <Bell className="w-5 h-5" />;
      default: return <Bell className="w-5 h-5" />;
    }
  };

  // Obtenir la couleur selon le type
  const getNotificationColor = (type: Notification['type']) => {
    switch (type) {
      case 'friend_request': return 'bg-blue-100 text-blue-600';
      case 'message': return 'bg-green-100 text-green-600';
      case 'mention': return 'bg-yellow-100 text-yellow-600';
      case 'group_invite': return 'bg-purple-100 text-purple-600';
      case 'event': return 'bg-indigo-100 text-indigo-600';
      case 'system': return 'bg-gray-100 text-gray-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  // Obtenir la couleur selon la priorité
  const getPriorityColor = (priority: Notification['priority']) => {
    switch (priority) {
      case 'high': return 'border-red-400';
      case 'medium': return 'border-yellow-400';
      case 'low': return 'border-gray-300';
      default: return 'border-gray-300';
    }
  };

  // Formater la date
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return `Il y a ${diffDays} jours`;
    
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
  };

  // Naviguer selon le type de notification
  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    
    switch (notification.type) {
      case 'message':
        if (notification.data?.conversationId) {
          router.push(`/messages?conversation=${notification.data.conversationId}`);
        } else {
          router.push('/messages');
        }
        break;
      case 'friend_request':
      case 'group_invite':
        // Ouvre une modal ou page de confirmation
        break;
      default:
        // Ne rien faire de spécial
        break;
    }
  };

  // Sauvegarder les paramètres
  const saveSettings = useCallback(async () => {
    try {
      // Simuler l'appel API
      console.log('Sauvegarde des paramètres:', notificationSettings);
      setShowSettings(false);
      alert('Paramètres sauvegardés');
      
      // Pour une vraie API :
      // await fetch('/api/notifications/settings', {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(notificationSettings)
      // });
      
    } catch (error) {
      console.error('Erreur:', error);
    }
  }, [notificationSettings]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    router.push('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Bell className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
                <p className="text-gray-500 text-sm">
                  {unreadCount} non lue{unreadCount !== 1 ? 's' : ''} • {totalCount} total
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                title="Paramètres"
              >
                <Settings className="w-5 h-5" />
              </button>
              
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium flex items-center"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Tout marquer comme lu
                </button>
              )}
              
              {totalCount > 0 && (
                <button
                  onClick={deleteAllNotifications}
                  className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm font-medium flex items-center"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Tout supprimer
                </button>
              )}
            </div>
          </div>
          
          {/* Filtres */}
          <div className="flex space-x-4 py-3">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Toutes ({totalCount})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'unread'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Non lues ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'read'
                  ? 'bg-green-100 text-green-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Lues ({totalCount - unreadCount})
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Paramètres (modal) */}
        {showSettings && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Paramètres des notifications
                  </h3>
                  <button
                    onClick={() => setShowSettings(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Demandes d'ami</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.friendRequests}
                        onChange={(e) => setNotificationSettings(prev => ({
                          ...prev,
                          friendRequests: e.target.checked
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Messages</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.messages}
                        onChange={(e) => setNotificationSettings(prev => ({
                          ...prev,
                          messages: e.target.checked
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Mentions</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.mentions}
                        onChange={(e) => setNotificationSettings(prev => ({
                          ...prev,
                          mentions: e.target.checked
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Son</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.sound}
                        onChange={(e) => setNotificationSettings(prev => ({
                          ...prev,
                          sound: e.target.checked
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Notifications push</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.pushNotifications}
                        onChange={(e) => setNotificationSettings(prev => ({
                          ...prev,
                          pushNotifications: e.target.checked
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-8">
                  <button
                    onClick={() => setShowSettings(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={saveSettings}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Sauvegarder
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contenu principal */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Chargement des notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
              <Bell className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-gray-900 mb-2">
              {filter === 'unread' ? 'Aucune notification non lue' : 'Aucune notification'}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              {filter === 'unread'
                ? 'Vous êtes à jour ! Revenez plus tard pour voir de nouvelles notifications.'
                : 'Les notifications apparaîtront ici.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedNotifications).map(([date, dateNotifications]) => (
              <div key={date}>
                <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wide">
                  {date}
                </h3>
                
                <div className="space-y-3">
                  {dateNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`bg-white rounded-lg shadow-sm border ${getPriorityColor(notification.priority)} ${
                        !notification.read ? 'border-l-4 border-l-blue-500' : ''
                      } hover:shadow-md transition-shadow duration-200`}
                    >
                      <div className="p-4">
                        <div className="flex items-start">
                          {/* Icône */}
                          <div className={`p-2 rounded-lg ${getNotificationColor(notification.type)} mr-4`}>
                            {getNotificationIcon(notification.type)}
                          </div>
                          
                          {/* Contenu */}
                          <div 
                            className="flex-1 cursor-pointer" 
                            onClick={() => handleNotificationClick(notification)}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-semibold text-gray-900">
                                  {notification.title}
                                  {!notification.read && (
                                    <span className="ml-2 inline-block w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                                  )}
                                </h4>
                                <p className="text-gray-600 mt-1">{notification.message}</p>
                                
                                {/* Infos supplémentaires */}
                                {notification.sender && (
                                  <div className="flex items-center mt-2">
                                    {notification.sender.avatar && (
                                      <img
                                        src={notification.sender.avatar}
                                        alt={notification.sender.name}
                                        className="w-6 h-6 rounded-full mr-2"
                                      />
                                    )}
                                    <span className="text-sm text-gray-500">
                                      De : {notification.sender.name}
                                    </span>
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <span className="text-xs text-gray-400">
                                  {formatTimeAgo(notification.createdAt)}
                                </span>
                                
                                <div className="flex space-x-1">
                                  {/* Actions selon le type */}
                                  {notification.type === 'friend_request' && (
                                    <>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          acceptFriendRequest(notification);
                                        }}
                                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                                        title="Accepter"
                                      >
                                        <Check className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          declineFriendRequest(notification);
                                        }}
                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                        title="Refuser"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                  
                                  {/* Marquer comme lu/non lu */}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (notification.read) {
                                        // Marquer comme non lu
                                        setNotifications(prev =>
                                          prev.map(n =>
                                            n.id === notification.id ? { ...n, read: false } : n
                                          )
                                        );
                                      } else {
                                        markAsRead(notification.id);
                                      }
                                    }}
                                    className="p-1.5 text-gray-400 hover:bg-gray-100 rounded"
                                    title={notification.read ? "Marquer comme non lu" : "Marquer comme lu"}
                                  >
                                    {notification.read ? (
                                      <EyeOff className="w-4 h-4" />
                                    ) : (
                                      <Eye className="w-4 h-4" />
                                    )}
                                  </button>
                                  
                                  {/* Supprimer */}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteNotification(notification.id);
                                    }}
                                    className="p-1.5 text-red-400 hover:bg-red-50 rounded"
                                    title="Supprimer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            
                            {/* Badge de priorité */}
                            <div className="flex items-center mt-3">
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                notification.priority === 'high'
                                  ? 'bg-red-100 text-red-700'
                                  : notification.priority === 'medium'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}>
                                {notification.priority === 'high' ? 'Haute' :
                                 notification.priority === 'medium' ? 'Moyenne' : 'Basse'} priorité
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Statistiques */}
        {filteredNotifications.length > 0 && (
          <div className="mt-8 p-6 bg-white rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistiques</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{totalCount}</div>
                <div className="text-sm text-blue-700">Total</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {notifications.filter(n => n.priority === 'high').length}
                </div>
                <div className="text-sm text-red-700">Haute priorité</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {notifications.filter(n => n.type === 'message').length}
                </div>
                <div className="text-sm text-green-700">Messages</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {notifications.filter(n => n.type === 'friend_request').length}
                </div>
                <div className="text-sm text-purple-700">Demandes d'ami</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
