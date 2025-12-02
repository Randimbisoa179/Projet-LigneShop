// app/layout.tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from './providers'
import { MessagingProvider } from '@/components/Messaging/MessagingProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'LigneShop',
  description: 'Messagerie LigneShop',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className='bg-white '>
      <body className={inter.className}>
        <AuthProvider>
          <MessagingProvider>

            <main className="min-h-screen bg-white">
              {children}
            </main>
          </MessagingProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
