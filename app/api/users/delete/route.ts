// app/api/users/delete/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ 
        success: false, 
        error: 'Non autorisé' 
      }, { status: 401 });
    }

    // Vérifier une dernière fois
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true }
    });

    if (!user) {
      return NextResponse.json({ 
        success: false, 
        error: 'Utilisateur non trouvé' 
      }, { status: 404 });
    }

    // Supprimer l'utilisateur (les relations seront supprimées en cascade si configurées)
    await prisma.user.delete({
      where: { email: session.user.email }
    });

    return NextResponse.json({ 
      success: true,
      message: 'Compte supprimé avec succès'
    }, { status: 200 });

  } catch (error) {
    console.error('Erreur lors de la suppression du compte:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Erreur lors de la suppression du compte' 
    }, { status: 500 });
  }
}
