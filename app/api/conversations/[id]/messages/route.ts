import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // params est une Promise
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Attendre params avant d'accéder à ses propriétés
    const { id: conversationId } = await params; // <-- CORRECTION ICI
    
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const before = searchParams.get('before');

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que l'utilisateur fait partie de la conversation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: currentUser.id,
          conversationId: conversationId // <-- Utilisez la variable déstructurée
        }
      }
    });

    if (!participant) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Récupérer les messages
    const messages = await prisma.message.findMany({
      where: {
        conversationId: conversationId, // <-- Utilisez la variable
        isDeleted: false,
        ...(before ? { createdAt: { lt: new Date(before) } } : {})
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        seenBy: {
          where: {
            userId: currentUser.id
          }
        },
        reactions: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });

    // Marquer les messages comme lus
    const unreadMessages = messages.filter(msg => msg.seenBy.length === 0);
    
    if (unreadMessages.length > 0) {
      await prisma.messageSeen.createMany({
        data: unreadMessages.map(msg => ({
          messageId: msg.id,
          userId: currentUser.id
        }))
      });
    }

    // Formater les messages
    const formattedMessages = messages.reverse().map(msg => ({
      id: msg.id,
      content: msg.content,
      sender: msg.sender.name || 'Utilisateur',
      senderId: msg.senderId,
      senderAvatar: msg.sender.image,
      timestamp: msg.createdAt.toISOString(),
      roomId: msg.conversationId,
      isEdited: msg.isEdited,
      isDeleted: msg.isDeleted,
      fileUrl: msg.fileUrl,
      fileName: msg.fileName,
      fileSize: msg.fileSize,
      contentType: msg.contentType,
      reactions: msg.reactions.map(r => ({
        emoji: r.emoji,
        user: r.user
      })),
      seen: msg.seenBy.length > 0
    }));

    return NextResponse.json({ 
      success: true, 
      messages: formattedMessages,
      hasMore: messages.length === limit
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des messages:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // params est une Promise
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Attendre params avant d'accéder à ses propriétés
    const { id: conversationId } = await params; // <-- CORRECTION ICI
    
    const body = await request.json();
    const { content, fileUrl, fileName, fileSize, contentType = 'text' } = body;

    if (!content?.trim() && !fileUrl) {
      return NextResponse.json({ error: 'Message vide' }, { status: 400 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que l'utilisateur fait partie de la conversation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: currentUser.id,
          conversationId: conversationId // <-- Utilisez la variable déstructurée
        }
      }
    });

    if (!participant) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Créer le message
    const message = await prisma.message.create({
      data: {
        conversationId: conversationId, // <-- Utilisez la variable
        senderId: currentUser.id,
        content: content?.trim() || '',
        contentType,
        fileUrl,
        fileName,
        fileSize
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        }
      }
    });

    // Mettre à jour la conversation (dernier message)
    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageId: message.id,
        lastMessageAt: new Date()
      }
    });

    // Marquer le message comme lu par l'expéditeur
    await prisma.messageSeen.create({
      data: {
        messageId: message.id,
        userId: currentUser.id
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: {
        id: message.id,
        content: message.content,
        sender: message.sender.name || 'Utilisateur',
        senderId: message.senderId,
        senderAvatar: message.sender.image,
        timestamp: message.createdAt.toISOString(),
        roomId: message.conversationId,
        fileUrl: message.fileUrl,
        fileName: message.fileName,
        contentType: message.contentType
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de l\'envoi du message:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}
