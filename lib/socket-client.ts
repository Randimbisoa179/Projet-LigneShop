// lib/socket-client.ts
'use client'

import { io, Socket } from 'socket.io-client';

class SocketClient {
  private static instance: SocketClient;
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  private constructor() {
    this.connect();
  }

  static getInstance(): SocketClient {
    if (!SocketClient.instance) {
      SocketClient.instance = new SocketClient();
    }
    return SocketClient.instance;
  }

  private connect() {
    if (this.socket?.connected) return;

    this.socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      path: '/socket.io/',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.setupListeners();
  }

  private setupListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('Socket.io connecté:', this.socket?.id);
      this.emitEvent('connect');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket.io déconnecté:', reason);
      this.emitEvent('disconnect', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Erreur connexion Socket.io:', error);
      this.emitEvent('connect_error', error);
    });

    // Écouter les événements génériques
    this.socket.onAny((event, ...args) => {
      this.emitEvent(event, ...args);
    });
  }

  // Rejoindre les conversations d'un utilisateur
  joinConversations(userId: string) {
    this.socket?.emit('join-conversations', userId);
  }

  // Rejoindre une conversation spécifique
  joinConversation(conversationId: string) {
    this.socket?.emit('join-conversation', conversationId);
  }

  // Envoyer un message
  sendMessage(data: {
    conversationId: string;
    content: string;
    senderId: string;
  }) {
    this.socket?.emit('send-message', data);
  }

  // Marquer un message comme lu
  markAsRead(data: {
    messageId: string;
    userId: string;
    conversationId: string;
  }) {
    this.socket?.emit('mark-as-read', data);
  }

  // Écouter un événement
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(callback);

    // Écouter aussi via socket.io
    this.socket?.on(event, callback as any);

    return () => this.off(event, callback);
  }

  // Arrêter d'écouter un événement
  off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
    this.socket?.off(event, callback as any);
  }

  private emitEvent(event: string, ...args: any[]) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Erreur dans le callback pour ${event}:`, error);
        }
      });
    }
  }

  // Déconnexion
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Vérifier si connecté
  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketClient = SocketClient.getInstance();
