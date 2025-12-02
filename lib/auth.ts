// lib/auth.ts - version corrigée
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope: "openid email profile"
        }
      },
      // Ajoutez ces options pour déboguer
      allowDangerousEmailAccountLinking: true,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            console.log("Email ou mot de passe manquant");
            return null;
          }

          console.log("Tentative de connexion pour:", credentials.email);

          const user = await prisma.user.findUnique({
            where: {
              email: credentials.email.toLowerCase(),
            },
          });

          if (!user) {
            console.log("Utilisateur non trouvé");
            return null;
          }

          if (!user.password) {
            console.log("Utilisateur sans mot de passe (connexion sociale)");
            return null;
          }

          console.log("Vérification du mot de passe...");
          const isValid = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!isValid) {
            console.log("Mot de passe incorrect");
            return null;
          }

          console.log("Connexion réussie pour:", user.email);
          
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
          };
        } catch (error) {
          console.error("Erreur dans authorize:", error);
          return null;
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 jours
  },
  callbacks: {
    async signIn({ user, account, profile, email }) {
      try {
        console.log("signIn callback:", { 
          email: user.email, 
          provider: account?.provider 
        });
        
        // Si connexion avec Google
        if (account?.provider === "google") {
          console.log("Connexion Google détectée:", user.email);
          
          // Vérifier si l'utilisateur existe déjà
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email! },
          });

          // Si l'utilisateur n'existe pas, le créer
          if (!existingUser) {
            console.log("Création d'un nouvel utilisateur Google:", user.email);
            
            await prisma.user.create({
              data: {
                email: user.email!,
                name: user.name || user.email?.split('@')[0] || 'Utilisateur',
                image: user.image,
                emailVerified: new Date(),
              },
            });
          }
        }
        return true;
      } catch (error) {
        console.error("Erreur dans signIn callback:", error);
        return false;
      }
    },
    async jwt({ token, user, account, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      if (account) {
        token.provider = account.provider;
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.provider = token.provider as string;
        session.accessToken = token.accessToken as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
    signOut: "/",
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === "development",
  useSecureCookies: process.env.NODE_ENV === "production",
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production'
      }
    }
  },
};
