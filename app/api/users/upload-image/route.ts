// app/api/users/upload-image/route.ts - Version avec uuid
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ 
        success: false, 
        error: 'Non autorisé' 
      }, { status: 401 });
    }

    const formData = await request.formData();
    const imageFile = formData.get('image') as File;

    if (!imageFile) {
      return NextResponse.json({ 
        success: false, 
        error: 'Aucune image fournie' 
      }, { status: 400 });
    }

    // Vérifier le type MIME
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(imageFile.type)) {
      return NextResponse.json({ 
        success: false, 
        error: 'Format d\'image non supporté. Utilisez JPG, PNG ou WebP.' 
      }, { status: 400 });
    }

    // Vérifier la taille (max 2MB)
    if (imageFile.size > 2 * 1024 * 1024) {
      return NextResponse.json({ 
        success: false, 
        error: "L'image ne doit pas dépasser 2MB" 
      }, { status: 400 });
    }

    // Créer le dossier d'upload
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'avatars');
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Générer un nom de fichier unique avec uuid
    const fileExtension = imageFile.name.split('.').pop() || 'jpg';
    const fileName = `${uuidv4()}.${fileExtension}`;
    const filePath = join(uploadDir, fileName);

    // Convertir et sauvegarder
    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // URL accessible
    const imageUrl = `/uploads/avatars/${fileName}`;

    // Mettre à jour la base de données
    // Essayer d'abord avec 'image', puis 'avatar' si erreur
    try {
      await prisma.user.update({
        where: { email: session.user.email },
        data: { 
          image: imageUrl,
          updatedAt: new Date()
        }
      });
    } catch (error: any) {
      // Si 'image' ne marche pas, essayer avec 'avatar'
      if (error.message.includes('Unknown argument `image`')) {
        await prisma.user.update({
          where: { email: session.user.email },
          data: { 
            avatar: imageUrl,
            updatedAt: new Date()
          }
        });
      } else {
        // Si c'est une autre erreur, la relancer
        throw error;
      }
    }

    return NextResponse.json({ 
      success: true, 
      imageUrl,
      message: 'Image téléchargée avec succès'
    }, { status: 200 });

  } catch (error) {
    console.error('Erreur lors de l\'upload de l\'image:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Erreur lors du téléchargement de l\'image' 
    }, { status: 500 });
  }
}
