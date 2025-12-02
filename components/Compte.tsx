// app/dashboard/page.tsx
'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function Dashboard() {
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
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
            </div>
        )
    }

    if (!session) return null

    return (
        <div className="min-h-screen bg-gradient-to-b from-black via-gray-900 to-black text-gray-100 pt-28 pb-16 px-4">

            <div className="max-w-7xl mx-auto">

                {/* Header Section */}
                <div className="mb-16 text-center">
                    <h1 className="text-5xl font-extrabold text-yellow-400 drop-shadow-xl tracking-wide">
                        Tableau de bord
                    </h1>
                    <p className="text-gray-300 mt-3 text-xl">
                        Bienvenue, <span className="text-yellow-300 font-medium">{session.user?.name || session.user?.email}</span>
                    </p>

                    {/* Ligne décorative */}
                    <div className="w-24 h-1 bg-yellow-400 mx-auto mt-6 rounded-full shadow-yellow-400 shadow-md"></div>
                </div>

                {/* Projet Final */}
                <div className="grid md:grid-cols-3 gap-10">

                    {/* CARD */}
                    <div className="relative bg-gray-900/60 backdrop-blur-md p-7 rounded-2xl border border-yellow-400/20 
                        shadow-xl hover:shadow-yellow-400/20 hover:-translate-y-2 transition-all duration-300">

                        {/* Glow */}
                        <div className="absolute inset-0 rounded-2xl opacity-0 hover:opacity-10 transition bg-yellow-300 blur-xl"></div>

                        <h3 className="text-2xl font-semibold text-yellow-300 mb-3">Votre profil</h3>
                        <p className="text-gray-300 text-lg">
                            Email : <span className="text-yellow-200">{session.user?.email}</span>
                        </p>
                    </div>

                    <div className="relative bg-gray-900/60 backdrop-blur-md p-7 rounded-2xl border border-yellow-400/20 
                        shadow-xl hover:shadow-yellow-400/20 hover:-translate-y-2 transition-all duration-300">
                        
                        <div className="absolute inset-0 rounded-2xl opacity-0 hover:opacity-10 transition bg-yellow-300 blur-xl"></div>

                        <h3 className="text-2xl font-semibold text-yellow-300 mb-3">Commandes</h3>
                        <p className="text-gray-300 text-lg">
                            Vous n'avez pas encore de commandes.
                        </p>
                    </div>

                    <div className="relative bg-gray-900/60 backdrop-blur-md p-7 rounded-2xl border border-yellow-400/20 
                        shadow-xl hover:shadow-yellow-400/20 hover:-translate-y-2 transition-all duration-300">
                        
                        <div className="absolute inset-0 rounded-2xl opacity-0 hover:opacity-10 transition bg-yellow-300 blur-xl"></div>

                        <h3 className="text-2xl font-semibold text-yellow-300 mb-3">Services</h3>
                        <p className="text-gray-300 text-lg">
                            Gérer vos préférences et paramètres.
                        </p>
                    </div>

                </div>
            </div>
        </div>
    )
}

