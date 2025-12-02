// app/api/messages/[id]/reactions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST - Ajouter/retirer une réaction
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

    const messageId = params.id;
    const { emoji } = await request.json();

    if (!emoji) {
      return NextResponse.json(
        { error: 'Émoji requis' },
        { status: 400 }
      );
    }

    // Vérifier si la réaction existe déjà
    const existingReaction = await prisma.messageReaction.findUnique({
      where: {
        messageId_userId_emoji: {
          messageId,
          userId: session.user.id,
          emoji
        }
      }
    });

    let reaction;
    
    if (existingReaction) {
      // Retirer la réaction
      await prisma.messageReaction.delete({
        where: {
          id: existingReaction.id
        }
      });
      reaction = null;
    } else {
      // Ajouter la réaction
      reaction = await prisma.messageReaction.create({
        data: {
          messageId,
          userId: session.user.id,
          emoji
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        }
      });
    }

    return NextResponse.json({ reaction });
  } catch (error) {
    console.error('Erreur POST reaction:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// GET - Récupérer les réactions d'un message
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

    const messageId = params.id;

    const reactions = await prisma.messageReaction.findMany({
      where: { messageId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return NextResponse.json(reactions);
  } catch (error) {
    console.error('Erreur GET reactions:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
