// app/api/conversations/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET - Liste des conversations de l'utilisateur
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: session.user.id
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
                email: true,
                image: true
              }
            }
          }
        },
        lastMessage: {
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        _count: {
          select: {
            messages: {
              where: {
                NOT: {
                  seenBy: {
                    some: {
                      userId: session.user.id
                    }
                  }
                },
                senderId: {
                  not: session.user.id
                }
              }
            }
          }
        }
      },
      orderBy: {
        lastMessageAt: 'desc'
      }
    });

    return NextResponse.json(conversations);
  } catch (error) {
    console.error('Erreur GET conversations:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle conversation
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401 }
      );
    }

    const { participantIds, name, isGroup = false } = await request.json();

    if (!participantIds || participantIds.length === 0) {
      return NextResponse.json(
        { error: 'Participants requis' },
        { status: 400 }
      );
    }

    // Ajouter l'utilisateur courant aux participants
    const allParticipantIds = [...new Set([session.user.id, ...participantIds])];

    // Pour les conversations privées (2 personnes), vérifier si elle existe déjà
    if (!isGroup && allParticipantIds.length === 2) {
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          isGroup: false,
          participants: {
            every: {
              userId: {
                in: allParticipantIds
              }
            }
          },
          AND: [
            {
              participants: {
                some: { userId: session.user.id }
              }
            },
            {
              participants: {
                some: { userId: participantIds[0] }
              }
            }
          ]
        },
        include: {
          participants: {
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
        }
      });

      if (existingConversation) {
        return NextResponse.json(existingConversation);
      }
    }

    // Créer la conversation
    const conversation = await prisma.conversation.create({
      data: {
        name,
        isGroup,
        participants: {
          create: allParticipantIds.map(userId => ({
            userId,
            isAdmin: userId === session.user.id && isGroup // Le créateur est admin
          }))
        }
      },
      include: {
        participants: {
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
      }
    });

    return NextResponse.json(conversation, { status: 201 });
  } catch (error) {
    console.error('Erreur POST conversation:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
