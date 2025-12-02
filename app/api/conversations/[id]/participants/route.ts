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
