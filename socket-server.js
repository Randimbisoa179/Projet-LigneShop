// socket-server.js (à la racine du projet)
const { createServer } = require('http');
const { Server } = require('socket.io');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  path: '/socket.io/'
});

// Simuler quelques données pour tester
const mockConversations = [
  {
    id: 'conv1',
    name: 'Support LigneShop',
    isGroup: false,
    participants: [
      { userId: 'user1', user: { id: 'user1', name: 'Support', email: 'support@ligneshop.com' } },
      { userId: 'current', user: { id: 'current', name: 'Vous', email: 'user@example.com' } }
    ],
    lastMessage: { 
      id: 'msg1',
      content: 'Bonjour, comment pouvons-nous vous aider ?',
      senderId: 'user1',
      createdAt: new Date().toISOString()
    },
    lastMessageAt: new Date().toISOString()
  },
  {
    id: 'conv2',
    name: 'Groupe d\'amis',
    isGroup: true,
    participants: [
      { userId: 'user2', user: { id: 'user2', name: 'Alice', email: 'alice@example.com' } },
      { userId: 'user3', user: { id: 'user3', name: 'Bob', email: 'bob@example.com' } },
      { userId: 'current', user: { id: 'current', name: 'Vous', email: 'user@example.com' } }
    ],
    lastMessage: { 
      id: 'msg2',
      content: 'Salut tout le monde !',
      senderId: 'current',
      createdAt: new Date(Date.now() - 3600000).toISOString() // Il y a 1 heure
    },
    lastMessageAt: new Date(Date.now() - 3600000).toISOString()
  }
];

const mockMessages = {
  'conv1': [
    {
      id: 'msg1',
      content: 'Bonjour, comment pouvons-nous vous aider ?',
      senderId: 'user1',
      sender: { id: 'user1', name: 'Support', email: 'support@ligneshop.com' },
      createdAt: new Date(Date.now() - 600000).toISOString(), // Il y a 10 minutes
      updatedAt: new Date(Date.now() - 600000).toISOString()
    },
    {
      id: 'msg2',
      content: 'J\'ai un problème avec ma commande',
      senderId: 'current',
      sender: { id: 'current', name: 'Vous', email: 'user@example.com' },
      createdAt: new Date(Date.now() - 300000).toISOString(), // Il y a 5 minutes
      updatedAt: new Date(Date.now() - 300000).toISOString()
    }
  ],
  'conv2': [
    {
      id: 'msg3',
      content: 'Salut tout le monde !',
      senderId: 'current',
      sender: { id: 'current', name: 'Vous', email: 'user@example.com' },
      createdAt: new Date(Date.now() - 3600000).toISOString(), // Il y a 1 heure
      updatedAt: new Date(Date.now() - 3600000).toISOString()
    },
    {
      id: 'msg4',
      content: 'Salut ! Comment ça va ?',
      senderId: 'user2',
      sender: { id: 'user2', name: 'Alice', email: 'alice@example.com' },
      createdAt: new Date(Date.now() - 3500000).toISOString(), // Il y a 58 minutes
      updatedAt: new Date(Date.now() - 3500000).toISOString()
    }
  ]
};

io.on('connection', (socket) => {
  console.log('🔌 Nouvelle connexion Socket.io:', socket.id);

  // Simuler la connexion d'un utilisateur
  socket.on('join-conversations', (userId) => {
    console.log(`👤 Utilisateur ${userId} a rejoint ses conversations`);
    
    // Simuler le fait de rejoindre les salles
    mockConversations.forEach(conv => {
      socket.join(`conversation:${conv.id}`);
    });
    socket.join(`user:${userId}`);
    
    // Envoyer les conversations au client
    socket.emit('conversations-list', mockConversations);
  });

  socket.on('join-conversation', (conversationId) => {
    socket.join(`conversation:${conversationId}`);
    console.log(`💬 Socket ${socket.id} a rejoint conversation:${conversationId}`);
    
    // Envoyer les messages de cette conversation
    const messages = mockMessages[conversationId] || [];
    socket.emit('messages-list', messages);
  });

  socket.on('send-message', (data) => {
    console.log('📨 Nouveau message reçu:', data);

    // Créer un nouveau message simulé
    const newMessage = {
      id: `msg_${Date.now()}`,
      content: data.content,
      senderId: data.senderId,
      sender: {
        id: data.senderId,
        name: data.senderId === 'current' ? 'Vous' : 'Utilisateur',
        email: data.senderId === 'current' ? 'user@example.com' : 'other@example.com'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      conversationId: data.conversationId
    };

    // Ajouter aux messages simulés
    if (!mockMessages[data.conversationId]) {
      mockMessages[data.conversationId] = [];
    }
    mockMessages[data.conversationId].push(newMessage);

    // Mettre à jour la conversation
    const conversation = mockConversations.find(c => c.id === data.conversationId);
    if (conversation) {
      conversation.lastMessage = newMessage;
      conversation.lastMessageAt = newMessage.createdAt;
    }

    // Diffuser le message à tous les participants
    io.to(`conversation:${data.conversationId}`).emit('new-message', newMessage);
    
    // Mettre à jour la liste des conversations
    io.to(`conversation:${data.conversationId}`).emit('conversation-updated', {
      conversationId: data.conversationId,
      lastMessage: newMessage,
      lastMessageAt: newMessage.createdAt
    });

    console.log(`✅ Message envoyé dans conversation:${data.conversationId}`);
  });

  // Simuler la réception de messages
  socket.on('request-messages', (conversationId) => {
    const messages = mockMessages[conversationId] || [];
    socket.emit('messages-list', messages);
  });

  socket.on('disconnect', () => {
    console.log('❌ Déconnexion Socket.io:', socket.id);
  });

  // Simuler un message de bienvenue
  setTimeout(() => {
    socket.emit('welcome', {
      message: 'Connecté au serveur de messagerie LigneShop',
      timestamp: new Date().toISOString()
    });
  }, 1000);
});

const PORT = process.env.SOCKET_PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🚀 Socket.io server running on port ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
});
