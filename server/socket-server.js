// server/socket-server.js
const { createServer } = require('http');
const { Server } = require('socket.io');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXTAUTH_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log('Nouvelle connexion Socket.io:', socket.id);

  // Mêmes événements que dans lib/socket-server.ts
  socket.on('join-conversations', async (userId) => {
    try {
      const conversations = await prisma.conversation.findMany({
        where: {
          participants: {
            some: { userId }
          }
        },
        select: { id: true }
      });

      conversations.forEach(conv => {
        socket.join(`conversation:${conv.id}`);
      });
      socket.join(`user:${userId}`);
      
      console.log(`Utilisateur ${userId} a rejoint ses conversations`);
    } catch (error) {
      console.error('Erreur join-conversations:', error);
    }
  });

  socket.on('join-conversation', (conversationId) => {
    socket.join(`conversation:${conversationId}`);
    console.log(`Socket ${socket.id} a rejoint conversation:${conversationId}`);
  });

  socket.on('send-message', async (data) => {
    try {
      console.log('Nouveau message reçu:', data);

      const message = await prisma.message.create({
        data: {
          conversationId: data.conversationId,
          senderId: data.senderId,
          content: data.content,
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true
            }
          }
        }
      });

      await prisma.conversation.update({
        where: { id: data.conversationId },
        data: {
          lastMessageId: message.id,
          lastMessageAt: new Date(),
          updatedAt: new Date()
        }
      });

      io.to(`conversation:${data.conversationId}`).emit('new-message', {
        ...message,
        createdAt: message.createdAt.toISOString(),
        updatedAt: message.updatedAt.toISOString()
      });

      io.to(`conversation:${data.conversationId}`).emit('conversation-updated', {
        conversationId: data.conversationId,
        lastMessage: message,
        lastMessageAt: message.createdAt.toISOString()
      });

    } catch (error) {
      console.error('Erreur send-message:', error);
      socket.emit('error', { message: 'Erreur lors de l\'envoi du message' });
    }
  });

  socket.on('disconnect', () => {
    console.log('Déconnexion Socket.io:', socket.id);
  });
});

const PORT = process.env.SOCKET_PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`);
});

io.on('connection', (socket) => {
  console.log('✅ Nouvelle connexion Socket.io:', socket.id);
  
  // Créer une nouvelle conversation
  socket.on('create-conversation', (data) => {
    console.log('🆕 Demande création conversation:', data);
    
    const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Créer une room pour cette conversation
    const roomName = `room_${conversationId}`;
    
    // Répondre au client
    socket.emit('conversation-created', {
      id: conversationId,
      roomId: roomName,
      name: data.name || `Conversation ${Date.now()}`,
      participants: data.participants || [],
      timestamp: new Date().toISOString()
    });
    
    console.log(`✅ Conversation créée: ${conversationId}`);
  });
