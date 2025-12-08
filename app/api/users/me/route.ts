// app/api/users/me/route.ts - Version corrigée
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ 
        success: false, 
        error: 'Non authentifié' 
      }, { status: 401 });
    }
    
    // Recherche par email (fonctionne pour tous les types de connexion)
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        // Supprimez 'online' si ça n'existe pas
        // online: true,
        // isAdmin: true, // Si ça n'existe pas non plus
        // lastSeenAt: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        // Si vous avez un champ avatar séparé
        
        // Ajoutez d'autres champs qui existent dans votre schéma
        password: false, // false pour exclure le mot de passe
        
        accounts: {
          select: {
            provider: true,
            providerAccountId: true
          }
        },
        // Supprimez _count s'il cause des erreurs
        // _count: {
        //   select: {
        //     conversations: true,
        //     messages: true
        //   }
        // }
      }
    });
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        error: 'Utilisateur non trouvé' 
      }, { status: 404 });
    }
    
    // Formater la réponse
    const userData = {
      ...user,
      // Unifier les champs d'image
      image: user.image || user.avatar || null,
      // Déterminer le provider
      provider: user.accounts?.[0]?.provider || 'credentials',
      // Ajouter des champs par défaut pour la compatibilité
      online: false, // Valeur par défaut
      isAdmin: false, // Valeur par défaut
      lastSeenAt: user.updatedAt || new Date().toISOString()
    };
    
    // Supprimer le password s'il est présent
    if ('password' in userData) {
      delete (userData as any).password;
    }
    
    // Supprimer les champs inutiles de la réponse
    delete (userData as any).accounts;
    
    return NextResponse.json({ 
      success: true, 
      user: userData
    }, { status: 200 });
    
  } catch (error) {
    console.error('Erreur API users/me:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Erreur serveur interne' 
    }, { status: 500 });
  }
}
