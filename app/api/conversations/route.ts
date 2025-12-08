import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || '';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Récupérer l'utilisateur connecté
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Récupérer les conversations de l'utilisateur
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: currentUser.id
          }
        },
        OR: search ? [
          { name: { contains: search, mode: 'insensitive' } },
          {
            participants: {
              some: {
                user: {
                  name: { contains: search, mode: 'insensitive' }
                }
              }
            }
          }
        ] : undefined
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        },
        lastMessage: true,
        _count: {
          select: {
            messages: {
              where: {
                isDeleted: false,
                seenBy: {
                  none: {
                    userId: currentUser.id
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        lastMessageAt: 'desc'
      },
      take: limit,
      skip: offset
    });

    // Formater les données
    const formattedConversations = conversations.map(conv => {
      const otherParticipants = conv.participants
        .filter(p => p.userId !== currentUser.id)
        .map(p => p.user);

      const unreadCount = conv._count?.messages || 0;

      return {
        id: conv.id,
        name: conv.name || (otherParticipants.length === 1 
          ? otherParticipants[0].name 
          : otherParticipants.map(p => p.name).join(', ')),
        isGroup: conv.isGroup,
        lastMessage: conv.lastMessage?.content,
        lastMessageAt: conv.lastMessageAt,
        unreadCount,
        participants: conv.participants.map(p => ({
          userId: p.userId,
          name: p.user.name || 'Utilisateur',
          email: p.user.email,
          avatar: p.user.image,
          isAdmin: p.isAdmin,
          lastSeenAt: p.lastSeenAt
        })),
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt
      };
    });

    return NextResponse.json({ 
      success: true, 
      conversations: formattedConversations,
      total: conversations.length
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des conversations:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();
    const { name, participantIds } = body;

    if (!Array.isArray(participantIds) || participantIds.length === 0) {
      return NextResponse.json({ error: 'Participants requis' }, { status: 400 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que les participants existent
    const participants = await prisma.user.findMany({
      where: {
        id: { in: [...participantIds, currentUser.id] }
      }
    });

    if (participants.length !== participantIds.length + 1) {
      return NextResponse.json({ error: 'Certains utilisateurs n\'existent pas' }, { status: 404 });
    }

    // Créer la conversation
    const conversation = await prisma.conversation.create({
      data: {
        name: name || null,
        isGroup: participantIds.length > 1 || !!name,
        participants: {
          create: [
            ...participants.map(user => ({
              userId: user.id,
              isAdmin: user.id === currentUser.id
            }))
          ]
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      conversation: {
        id: conversation.id,
        name: conversation.name,
        isGroup: conversation.isGroup,
        participants: conversation.participants.map(p => ({
          userId: p.userId,
          name: p.user.name || 'Utilisateur',
          email: p.user.email,
          avatar: p.user.image
        })),
        createdAt: conversation.createdAt
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de la création de conversation:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}


