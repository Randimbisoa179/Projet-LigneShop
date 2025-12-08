// app/api/users/update/route.ts - Version corrigée
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ 
        success: false, 
        error: 'Non autorisé' 
      }, { status: 401 });
    }

    // Vérifier que le corps de la requête n'est pas vide
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return NextResponse.json({ 
        success: false, 
        error: 'Content-Type doit être application/json' 
      }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch (error) {
      console.error('Erreur parsing JSON:', error);
      return NextResponse.json({ 
        success: false, 
        error: 'Données JSON invalides' 
      }, { status: 400 });
    }

    const { name, email, image } = body;

    // Validation basique
    if (!name?.trim() || !email?.trim()) {
      return NextResponse.json({ 
        success: false, 
        error: 'Le nom et l\'email sont requis' 
      }, { status: 400 });
    }

    // Vérifier si l'email est déjà utilisé par un autre utilisateur
    if (email !== session.user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() }
      });

      if (existingUser) {
        return NextResponse.json({ 
          success: false, 
          error: 'Cet email est déjà utilisé par un autre compte' 
        }, { status: 400 });
      }
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      updatedAt: new Date()
    };

    // Ajouter l'image seulement si fournie
    if (image !== undefined && image !== null) {
      updateData.image = image;
    }

    // Mettre à jour l'utilisateur
    const updatedUser = await prisma.user.update({
      where: { email: session.user.email },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return NextResponse.json({ 
      success: true, 
      user: updatedUser,
      message: 'Profil mis à jour avec succès'
    }, { status: 200 });

  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du profil:', error);
    
    // Gestion d'erreurs spécifiques
    if (error.code === 'P2002') {
      return NextResponse.json({ 
        success: false, 
        error: 'Cet email est déjà utilisé' 
      }, { status: 400 });
    }
    
    return NextResponse.json({ 
      success: false, 
      error: 'Une erreur est survenue lors de la mise à jour' 
    }, { status: 500 });
  }
}
