// app/dashboard/page.tsx
'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function Compte() {
     const { data: session, status } = useSession()
     const router = useRouter()

     useEffect(() => {
          if (status === 'unauthenticated') {
               router.push('/login')
          }
     }, [status, router])

     if (status === 'loading') {
          return (
               <div className="min-h-screen flex items-center justify-center bg-black">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
               </div>
          )
     }

     if (!session) {
          return null
     }

     return (
          <div className="py-12 px-4">
               <div className="max-w-7xl mx-auto">
                    <div className="mb-8">
                         <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
                         <p className="text-gray-600 mt-2">
                              Bienvenue, {session.user?.name || session.user?.email}
                         </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                         <div className="bg-white rounded-lg shadow p-6">
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">Votre profil</h3>
                              <p className="text-gray-600 mb-4">
                                   Email: {session.user?.email}
                              </p>
                         </div>

                         <div className="bg-white rounded-lg shadow p-6">
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">Commandes</h3>
                              <p className="text-gray-600 mb-4">
                                   Vous n'avez pas encore de commandes
                              </p>
                         </div>

                         <div className="bg-white rounded-lg shadow p-6">
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">Services</h3>
                              <p className="text-gray-600 mb-4">
                                   Gérer vos préférences et paramètres
                              </p>
                         </div>
                    </div>
               </div>
          </div>
     )
}
