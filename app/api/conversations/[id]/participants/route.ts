import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
    { params }: { params: Promise<{ id: string }> } 
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

       const { id: conversationId } = await params; 
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'ID utilisateur requis' }, { status: 400 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que l'utilisateur courant peut ajouter des participants
    const currentParticipant = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: currentUser.id,
          conversationId
        }
      }
    });

    if (!currentParticipant) {
      return NextResponse.json({ error: 'Accès non autorisé' }, { status: 403 });
    }

    // Vérifier que l'utilisateur à ajouter existe
    const userToAdd = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!userToAdd) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Ajouter le participant
    const participant = await prisma.conversationParticipant.create({
      data: {
        userId,
        conversationId
      },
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
    });

    // Marquer la conversation comme un groupe
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { isGroup: true }
    });

    return NextResponse.json({ 
      success: true, 
      participant: {
        userId: participant.userId,
        name: participant.user.name || 'Utilisateur',
        email: participant.user.email,
        avatar: participant.user.image,
        joinedAt: participant.joinedAt
      }
    });

  } catch (error) {
    console.error('Erreur lors de l\'ajout du participant:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { id: conversationId, userId: targetUserId } = await params;
    
    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que la conversation existe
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
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!conversation) {
      return NextResponse.json({ 
        error: 'Conversation non trouvée ou accès non autorisé' 
      }, { status: 404 });
    }

    // Vérifier que l'utilisateur cible existe
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId }
    });

    if (!targetUser) {
      return NextResponse.json({ 
        error: 'Utilisateur cible non trouvé' 
      }, { status: 404 });
    }

    // Vérifier que l'utilisateur cible est dans la conversation
    const targetParticipant = conversation.participants.find(p => p.userId === targetUserId);
    if (!targetParticipant) {
      return NextResponse.json({ 
        error: 'L\'utilisateur n\'est pas dans cette conversation' 
      }, { status: 400 });
    }

    // Vérifier les permissions
    const currentParticipant = conversation.participants.find(p => p.userId === currentUser.id);
    
    // Règles de permission :
    // 1. L'utilisateur ne peut pas se retirer lui-même via cet endpoint (utiliser DELETE conversation)
    // 2. Seuls les admins peuvent retirer d'autres utilisateurs (pour les groupes)
    // 3. Pour les conversations 1-1, on peut "retirer" l'autre en supprimant la conversation

    // 1. Empêcher de se retirer soi-même
    if (targetUserId === currentUser.id) {
      return NextResponse.json({ 
        error: 'Utilisez "Quitter la conversation" au lieu de vous retirer' 
      }, { status: 400 });
    }

    // 2. Vérifier si c'est un groupe et si l'utilisateur est admin
    if (conversation.isGroup) {
      if (!currentParticipant?.isAdmin) {
        return NextResponse.json({ 
          error: 'Seuls les administrateurs peuvent retirer des participants' 
        }, { status: 403 });
      }
      
      // Empêcher les admins de retirer d'autres admins (sauf si super admin)
      if (targetParticipant.isAdmin) {
        return NextResponse.json({ 
          error: 'Vous ne pouvez pas retirer un autre administrateur' 
        }, { status: 403 });
      }
    } else {
      // Pour les conversations 1-1, on supprime la conversation entière
      await prisma.conversation.delete({
        where: { id: conversationId }
      });

      return NextResponse.json({ 
        success: true, 
        message: 'Conversation 1-1 supprimée',
        conversationId
      });
    }

    // Retirer le participant
    await prisma.conversationParticipant.delete({
      where: {
        conversationId_userId: {
          conversationId,
          userId: targetUserId
        }
      }
    });

    // Vérifier s'il reste des participants
    const remainingParticipants = conversation.participants.filter(p => p.userId !== targetUserId);
    
    if (remainingParticipants.length === 0) {
      // Si plus de participants, supprimer la conversation
      await prisma.conversation.delete({
        where: { id: conversationId }
      });
      
      return NextResponse.json({ 
        success: true, 
        message: 'Dernier participant retiré, conversation supprimée',
        conversationId
      });
    }

    // Créer un message système pour informer du départ
    await prisma.message.create({
      data: {
        content: `${targetUser.name} a été retiré de la conversation`,
        senderId: 'system',
        conversationId,
        isSystemMessage: true
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: `${targetUser.name} a été retiré de la conversation`,
      removedUserId: targetUserId,
      remainingParticipants: remainingParticipants.length
    });

  } catch (error: any) {
    console.error('Erreur DELETE participant:', error);
    
    // Gestion des erreurs spécifiques Prisma
    if (error.code === 'P2025') {
      return NextResponse.json({ 
        error: 'Participant non trouvé' 
      }, { status: 404 });
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json({ 
        error: 'Violation de contrainte de clé étrangère' 
      }, { status: 400 });
    }
    
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}


