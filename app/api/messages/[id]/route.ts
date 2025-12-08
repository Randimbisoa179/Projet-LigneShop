import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
   { params }: { params: Promise<{ id: string }> } 
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

      const { id: messageId } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Message vide' }, { status: 400 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Vérifier que l'utilisateur est l'expéditeur du message
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: { conversation: true }
    });

    if (!message) {
      return NextResponse.json({ error: 'Message non trouvé' }, { status: 404 });
    }

    if (message.senderId !== currentUser.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    // Mettre à jour le message
    const updatedMessage = await prisma.message.update({
      where: { id: messageId },
      data: {
        content: content.trim(),
        isEdited: true,
        updatedAt: new Date()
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

    // Mettre à jour la conversation si c'est le dernier message
    if (message.conversation.lastMessageId === messageId) {
      await prisma.conversation.update({
        where: { id: message.conversationId },
        data: {
          lastMessageAt: new Date()
        }
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: {
        id: updatedMessage.id,
        content: updatedMessage.content,
        isEdited: updatedMessage.isEdited,
        updatedAt: updatedMessage.updatedAt
      }
    });

  } catch (error) {
    console.error('Erreur lors de la modification du message:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } 
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

      const { id: messageId } = await params;
    const body = await request.json();
    const { deleteForAll = false } = body;

    const currentUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!currentUser) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    // Fonction helper pour trouver le message
    const findMessage = async () => {
      // Essayer avec différentes clés possibles
      const possibilities = [
        { id: messageId },
        { messageId: messageId },
        { uid: messageId },
        { externalId: messageId }
      ];
      
      for (const whereClause of possibilities) {
        try {
          const msg = await prisma.message.findFirst({
            where: whereClause,
            include: { conversation: true }
          });
          if (msg) return msg;
        } catch (e) {
          // Continuer avec la prochaine possibilité
          continue;
        }
      }
      return null;
    };

    const message = await findMessage();

    if (!message) {
      return NextResponse.json({ error: 'Message non trouvé' }, { status: 404 });
    }

    if (message.senderId !== currentUser.id) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    // Trouver la clé primaire réelle
    let primaryKeyField = 'id';
    if ('messageId' in message) primaryKeyField = 'messageId';
    else if ('uid' in message) primaryKeyField = 'uid';
    else if ('externalId' in message) primaryKeyField = 'externalId';

    const updatedMessage = await prisma.message.update({
      where: { 
        [primaryKeyField]: message[primaryKeyField as keyof typeof message]
      },
      data: {
        isDeleted: true,
        deletedForAll: deleteForAll, // CORRECTION: utiliser deleteForAll
        ...(deleteForAll && { content: '' })
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: {
        id: updatedMessage.id || updatedMessage.messageId || updatedMessage.uid,
        isDeleted: updatedMessage.isDeleted
      }
    });

  } catch (error) {
    console.error('Erreur lors de la suppression du message:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' }, 
      { status: 500 }
    );
  }
}
