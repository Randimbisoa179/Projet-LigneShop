'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
    Search,
    Bell,
    MessageCircle,
    Home as HomeIcon,
    ShoppingCart,
    Package,
    User,
    Settings,
    LogOut,
    ChevronDown,
    Heart
} from 'lucide-react'

export default function Navbar() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [open, setOpen] = useState(false)

    useEffect(() => {
        if (status === 'unauthenticated') router.push('/login')
    }, [status, router])

    if (!session) return null

    const handleLogout = async () => {
        await signOut({ callbackUrl: '/login' })
    }

    return (
        <nav className="fixed top-0 left-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-yellow-400/20 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">

                    {/* Logo */}
                    <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center shadow-yellow-400 shadow-md">
                            <span className="text-black font-bold text-lg">LS</span>
                        </div>
                        <h1 className="text-xl font-bold text-yellow-300 hidden md:block">LigneShop</h1>
                    </div>

                    {/* Navigation */}
                    <div className="hidden md:flex items-center space-x-1">
                        <Link
                            href="/"
                            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-gray-300 hover:text-yellow-400 hover:bg-gray-900/40 transition-all"
                        >
                            <HomeIcon className="w-4 h-4" />
                            <span>Accueil</span>
                        </Link>

                        <Link
                            href="/produits"
                            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-gray-300 hover:text-yellow-400 hover:bg-gray-900/40 transition-all"
                        >
                            <Package className="w-4 h-4" />
                            <span>Produits</span>
                        </Link>

                        <Link
                            href="/panier"
                            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-gray-300 hover:text-yellow-400 hover:bg-gray-900/40 transition-all"
                        >
                            <ShoppingCart className="w-4 h-4" />
                            <span>Panier</span>
                        </Link>

                        <Link
                            href="/favoris"
                            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-gray-300 hover:text-yellow-400 hover:bg-gray-900/40 transition-all"
                        >
                            <Heart className="w-4 h-4" />
                            <span>Favoris</span>
                        </Link>
                    </div>

                    {/* Right Side */}
                    <div className="flex items-center space-x-4">

                        {/* Messages */}
                        <button className="relative text-gray-400 hover:text-yellow-400 transition" >
                            <a href="/messages">
                            <MessageCircle className="w-5 h-5" />
                            </a>
                        </button>

                        {/* Notifications */}
                        <button className="relative text-gray-400 hover:text-yellow-400 transition">
                            <Bell className="w-5 h-5" />
                           
                        </button>

                        {/* Profil */}
                        <div className="relative">
                            <button
                                onClick={() => setOpen(!open)}
                                className="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-800/50 transition"
                            >
                                <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center shadow-yellow-400/20 shadow-md">
                                   <img
  src={session.user?.image}
  alt={session.user?.name}
  className="w-8 h-8 rounded-full"
  crossOrigin="anonymous"
  referrerPolicy="no-referrer"
/>
                                </div>
                                <ChevronDown className="w-4 h-4 text-gray-300" />
                            </button>

                            {open && (
                                <div className="absolute right-0 mt-3 w-56 bg-gray-900 border border-yellow-400/20 rounded-xl shadow-xl p-2 text-gray-200">
                                    <div className="px-4 py-3 border-b border-gray-700">
                                        <p className="text-sm font-medium text-yellow-300">{session.user?.name}</p>
                                        <p className="text-xs text-gray-400">{session.user?.email}</p>
                                    </div>

                                    <Link href="/compte" className="flex items-center px-4 py-2 hover:bg-gray-800 rounded-lg">
                                        <User className="w-4 h-4 mr-2" />
                                        Tableau de bord
                                    </Link>

                                    <Link href="/settings" className="flex items-center px-4 py-2 hover:bg-gray-800 rounded-lg">
                                        <Settings className="w-4 h-4 mr-2" />
                                        Paramètres
                                    </Link>

                                    <button
                                        onClick={handleLogout}
                                        className="flex items-center px-4 py-2 text-red-500 hover:bg-red-500/20 rounded-lg w-full mt-2"
                                    >
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Déconnexion
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </nav>
    )
}

