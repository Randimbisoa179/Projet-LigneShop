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
    const query = searchParams.get('q') || '';
    const excludeConversationId = searchParams.get('excludeConversationId');
    const limit = parseInt(searchParams.get('limit') || '20');

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    let excludeUserIds: string[] = [currentUser.id];

    // Si on veut exclure les utilisateurs déjà dans une conversation
    if (excludeConversationId) {
      const conversationParticipants = await prisma.conversationParticipant.findMany({
        where: { conversationId: excludeConversationId },
        select: { userId: true }
      });
      excludeUserIds = [...excludeUserIds, ...conversationParticipants.map(p => p.userId)];
    }

    // Rechercher les utilisateurs
    const users = await prisma.user.findMany({
      where: {
        id: { notIn: excludeUserIds },
        OR: query ? [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } }
        ] : undefined
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        // On pourrait ajouter d'autres informations comme le département
      },
      orderBy: { name: 'asc' },
      take: limit
    });

    return NextResponse.json({ 
      success: true, 
      users: users.map(user => ({
        id: user.id,
        name: user.name || user.email.split('@')[0],
        email: user.email,
        avatar: user.image,
        // Simuler un statut en ligne basé sur la dernière activité
        online: Math.random() > 0.3 // À remplacer par une logique réelle
      }))
    });

  } catch (error) {
    console.error('Erreur lors de la recherche d\'utilisateurs:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}
