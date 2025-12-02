// lib/auth.ts
import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import { prisma } from './db'
import bcrypt from 'bcryptjs'

declare module 'next-auth' {
     interface Session {
          user: {
               id: string
               name?: string | null
               email?: string | null
               image?: string | null
          }
     }
}

export const authOptions: NextAuthOptions = {
     adapter: PrismaAdapter(prisma),
     providers: [
          GoogleProvider({
               clientId: process.env.GOOGLE_CLIENT_ID!,
               clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }),
          CredentialsProvider({
               id: 'credentials',
               name: 'credentials',
               credentials: {
                    email: { label: 'Email', type: 'email' },
                    password: { label: 'Password', type: 'password' }
               },
               async authorize(credentials) {
                    try {
                         if (!credentials?.email || !credentials?.password) {
                              return null
                         }

                         const user = await prisma.user.findUnique({
                              where: {
                                   email: credentials.email.toLowerCase()
                              }
                         })

                         if (!user || !user.password) {
                              return null
                         }

                         const isPasswordValid = await bcrypt.compare(
                              credentials.password,
                              user.password
                         )

                         if (!isPasswordValid) {
                              return null
                         }

                         return {
                              id: user.id,
                              email: user.email,
                              name: user.name,
                              image: user.image,
                         }
                    } catch (error) {
                         console.error('Auth error:', error)
                         return null
                    }
               }
          })
     ],
     session: {
          strategy: 'jwt',
     },
     callbacks: {
          async jwt({ token, user }) {
               if (user) {
                    token.id = user.id
               }
               return token
          },
          async session({ session, token }) {
               if (token && session.user) {
                    session.user.id = token.id as string
               }
               return session
          },
     },
     pages: {
          signIn: '/login',
          signOut: '/',
          error: '/login',
     },
     debug: process.env.NODE_ENV === 'development',
     secret: process.env.NEXTAUTH_SECRET,
}