import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// DELETE - Retirer un participant d'une conversation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    // D'ABORD récupérer les params
    const resolvedParams = await params;
    const conversationId = resolvedParams.id;
    const targetUserId = resolvedParams.userId;
    
    console.log('DELETE API - Params reçus:', { conversationId, targetUserId });
    
    if (!targetUserId || targetUserId === 'undefined') {
      return NextResponse.json({ 
        error: 'User ID manquant ou invalide' 
      }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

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
            user: true
          }
        }
      }
    });

    if (!conversation) {
      return NextResponse.json({ 
        error: 'Conversation non trouvée ou accès non autorisé' 
      }, { status: 404 });
    }

    // Vérifier que l'utilisateur cible est dans la conversation
    const targetParticipant = conversation.participants.find(
      p => p.userId === targetUserId
    );
    
    if (!targetParticipant) {
      return NextResponse.json({ 
        error: 'L\'utilisateur n\'est pas dans cette conversation' 
      }, { status: 400 });
    }

    // Vérifier les permissions
    const currentParticipant = conversation.participants.find(
      p => p.userId === currentUser.id
    );
    
    // Empêcher de se retirer soi-même
    if (targetUserId === currentUser.id) {
      return NextResponse.json({ 
        error: 'Utilisez "Quitter la conversation" au lieu de vous retirer' 
      }, { status: 400 });
    }

    // Pour les conversations 1-1, supprimer la conversation
    if (!conversation.isGroup) {
      await prisma.conversation.delete({
        where: { id: conversationId }
      });

      return NextResponse.json({ 
        success: true, 
        message: 'Conversation 1-1 supprimée',
        conversationId
      });
    }

    // Pour les groupes : vérifier si c'est un groupe et si l'utilisateur est admin
    if (!currentParticipant?.isAdmin) {
      return NextResponse.json({ 
        error: 'Seuls les administrateurs peuvent retirer des participants' 
      }, { status: 403 });
    }
    
    // Empêcher les admins de retirer d'autres admins
    if (targetParticipant.isAdmin) {
      return NextResponse.json({ 
        error: 'Vous ne pouvez pas retirer un autre administrateur' 
      }, { status: 403 });
    }

    // Retirer le participant (supprimer la relation)
    await prisma.conversationParticipant.delete({
      where: {
        conversationId_userId: {
          conversationId,
          userId: targetUserId
        }
      }
    });

    // Vérifier s'il reste des participants
    const remainingParticipants = conversation.participants.filter(
      p => p.userId !== targetUserId
    );
    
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
        content: `${targetParticipant.user.name} a été retiré de la conversation`,
        senderId: 'system',
        conversationId,
        isSystemMessage: true
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: `${targetParticipant.user.name} a été retiré de la conversation`,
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
      { error: 'Erreur serveur: ' + (error.message || 'Unknown error') }, 
      { status: 500 }
    );
  }
}

