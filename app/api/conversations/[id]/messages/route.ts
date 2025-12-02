// app/api/conversations/[id]/messages/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET - Récupérer les messages d'une conversation
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    const conversationId = params.id;

    // Vérifier que l'utilisateur participe à la conversation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: session.user.id,
          conversationId
        }
      }
    });

    if (!participant) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get('cursor');
    const limit = parseInt(searchParams.get('limit') || '50');

    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        isDeleted: false,
        deletedForAll: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        reactions: {
          include: {
            user: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        seenBy: {
          include: {
            user: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      take: limit,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Marquer les messages comme vus
    const unreadMessages = messages.filter(
      message => message.senderId !== session.user.id &&
      !message.seenBy.some(seen => seen.userId === session.user.id)
    );

    if (unreadMessages.length > 0) {
      await prisma.messageSeen.createMany({
        data: unreadMessages.map(message => ({
          messageId: message.id,
          userId: session.user.id
        }))
      });
    }

    // Mettre à jour le lastSeenAt du participant
    await prisma.conversationParticipant.update({
      where: {
        id: participant.id
      },
      data: {
        lastSeenAt: new Date()
      }
    });

    return NextResponse.json({
      messages: messages.reverse(), // Du plus ancien au plus récent
      nextCursor: messages.length === limit ? messages[messages.length - 1].id : null
    });
  } catch (error) {
    console.error('Erreur GET messages:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST - Envoyer un message
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    const conversationId = params.id;
    const { content, contentType = 'text', fileUrl, fileName, fileSize } = await request.json();

    if (!content?.trim() && !fileUrl) {
      return NextResponse.json(
        { error: 'Contenu requis' },
        { status: 400 }
      );
    }

    // Vérifier que l'utilisateur participe à la conversation
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: session.user.id,
          conversationId
        }
      }
    });

    if (!participant) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    // Créer le message
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        content: content || '',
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
        lastMessageAt: new Date(),
        updatedAt: new Date()
      }
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error('Erreur POST message:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
