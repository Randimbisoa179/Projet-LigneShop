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


export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { id: conversationId } = await params;
    
    // Validation de l'ID
    if (!conversationId || conversationId.trim() === '') {
      return NextResponse.json({ error: 'ID de conversation invalide' }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Corps de requête JSON invalide' }, { status: 400 });
    }
    
    const { name, isGroup } = body;

    // Vérifier qu'au moins un champ à modifier est fourni
    if (name === undefined && isGroup === undefined) {
      return NextResponse.json({ 
        error: 'Aucune donnée à modifier fournie' 
      }, { status: 400 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que la conversation existe ET que l'utilisateur y participe
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: currentUser.id
          }
        }
      }
    });

    if (!conversation) {
      return NextResponse.json({ 
        error: 'Conversation non trouvée ou accès non autorisé' 
      }, { status: 404 });
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      updatedAt: new Date()
    };

    if (name !== undefined) {
      updateData.name = name === '' ? null : name;
    }
    
    if (isGroup !== undefined) {
      updateData.isGroup = Boolean(isGroup);
    }

    // Mettre à jour la conversation
    const updatedConversation = await prisma.conversation.update({
      where: { id: conversationId },
      data: updateData,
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
        id: updatedConversation.id,
        name: updatedConversation.name,
        isGroup: updatedConversation.isGroup,
        participants: updatedConversation.participants.map(p => ({
          userId: p.userId,
          name: p.user.name || 'Utilisateur',
          email: p.user.email,
          avatar: p.user.image,
          isAdmin: p.isAdmin
        })),
        updatedAt: updatedConversation.updatedAt
      }
    });

  } catch (error: any) {
    console.error('Erreur lors de la modification de la conversation:', error);
    
    // Gestion d'erreurs spécifiques Prisma
    if (error.code === 'P2025') {
      return NextResponse.json({ 
        error: 'Conversation non trouvée' 
      }, { status: 404 });
    }
    
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}
// DELETE - Supprimer une conversation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { id: conversationId } = await params;
    
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que la conversation existe ET que l'utilisateur y participe
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: currentUser.id
          }
        }
      },
      include: {
        participants: true
      }
    });

    if (!conversation) {
      return NextResponse.json({ 
        error: 'Conversation non trouvée ou accès non autorisé' 
      }, { status: 404 });
    }

    // Vérifier si c'est un groupe
    const userParticipant = conversation.participants.find(p => p.userId === currentUser.id);
    const isGroupAdmin = conversation.isGroup && userParticipant?.isAdmin;
    
    // Gestion du deleteForAll (optionnel, avec valeur par défaut)
    let deleteForAll = false;
    
    try {
      // Essayer de parser le body seulement s'il existe
      const contentType = request.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const body = await request.json().catch(() => ({}));
        deleteForAll = body.deleteForAll || false;
      }
    } catch (error) {
      // Ignorer les erreurs de parsing JSON
      console.log('No JSON body provided, using default values');
    }

    // Logique de suppression
    if (deleteForAll) {
      // Supprimer pour tous les participants
      // Vérifier que l'utilisateur est admin pour deleteForAll
      if (!isGroupAdmin) {
        return NextResponse.json({ 
          error: 'Seuls les administrateurs peuvent supprimer pour tous' 
        }, { status: 403 });
      }
      
      // Supprimer complètement la conversation
      await prisma.conversation.delete({
        where: { id: conversationId }
      });

      return NextResponse.json({ 
        success: true, 
        message: 'Conversation supprimée pour tous les participants',
        conversationId
      });
    } else {
      // L'utilisateur quitte seulement la conversation
      await prisma.conversationParticipant.deleteMany({
        where: {
          conversationId,
          userId: currentUser.id
        }
      });

      const remainingParticipants = conversation.participants.filter(p => p.userId !== currentUser.id);
      
      // Si plus de participants, supprimer la conversation
      if (remainingParticipants.length === 0) {
        await prisma.conversation.delete({
          where: { id: conversationId }
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'Conversation supprimée (aucun participant restant)',
          conversationId
        });
      }

      return NextResponse.json({ 
        success: true, 
        message: 'Vous avez quitté la conversation',
        conversationId
      });
    }

  } catch (error: any) {
    console.error('Erreur DELETE conversation:', error);
    
    if (error.code === 'P2025') {
      return NextResponse.json({ 
        error: 'Conversation non trouvée' 
      }, { status: 404 });
    }
    
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}
