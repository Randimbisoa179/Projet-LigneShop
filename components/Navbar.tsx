'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
    HomeIcon,
    ShoppingCart,
    Package,
    User,
    Settings,
    LogOut,
    ChevronDown,
    Heart,
    MessageCircle,
    Bell,
    Loader2
} from 'lucide-react'

interface UserData {
    id: string
    name: string | null
    email: string | null
    image: string | null
    provider?: string
    online?: boolean
    isAdmin?: boolean
    lastSeenAt?: string
}

export default function Navbar() {
    const { data: session, status, update } = useSession()
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [userData, setUserData] = useState<UserData | null>(null)
    const [loadingUser, setLoadingUser] = useState(true)

    // Charger les données utilisateur fraîches depuis l'API
    const fetchUserData = async () => {
        if (!session?.user?.email) return
        
        setLoadingUser(true)
        try {
            const response = await fetch('/api/users/me', {
                cache: 'no-store', // Empêcher le cache
                next: { revalidate: 0 } // Pour Next.js 13+
            })
            
            if (response.ok) {
                const data = await response.json()
                if (data.success) {
                    setUserData(data.user)
                }
            }
        } catch (error) {
            console.error('Erreur chargement utilisateur:', error)
        } finally {
            setLoadingUser(false)
        }
    }

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/login')
        } else if (status === 'authenticated') {
            fetchUserData()
        }
    }, [status, router])

    // Rafraîchir périodiquement les données utilisateur
    useEffect(() => {
        if (status !== 'authenticated') return
        
        const interval = setInterval(() => {
            fetchUserData()
        }, 60000) // Rafraîchir toutes les minutes
        
        return () => clearInterval(interval)
    }, [status])

    // Rafraîchir au focus de la fenêtre
    useEffect(() => {
        const handleFocus = () => {
            if (status === 'authenticated') {
                fetchUserData()
                update() // Rafraîchir aussi la session NextAuth
            }
        }
        
        window.addEventListener('focus', handleFocus)
        return () => window.removeEventListener('focus', handleFocus)
    }, [status, update])

    if (status === 'loading') {
        return (
            <nav className="fixed top-0 left-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-yellow-400/20 shadow-lg">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-yellow-400 animate-spin" />
                </div>
            </nav>
        )
    }

    if (!session) return null

    // Utiliser les données fraîches ou fallback à la session
    const displayUser = userData || {
        name: session.user?.name,
        email: session.user?.email,
        image: session.user?.image,
        provider: session.user?.provider
    }

    const handleLogout = async () => {
        await signOut({ callbackUrl: '/login' })
    }

    // Fonction pour rafraîchir manuellement
    const handleRefreshUser = async () => {
        await Promise.all([
            fetchUserData(),
            update()
        ])
        router.refresh()
    }

    return (
        <nav className="fixed top-0 left-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-yellow-400/20 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">

                    {/* Logo */}
                    <div className="flex items-center space-x-4">
                        <Link href="/" className="flex items-center space-x-4">
                            <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center shadow-yellow-400 shadow-md">
                                <span className="text-black font-bold text-lg">LS</span>
                            </div>
                            <h1 className="text-xl font-bold text-yellow-300 hidden md:block">LigneShop</h1>
                        </Link>
                    </div>

                    {/* Navigation Desktop */}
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
                        <Link
                            href="/messages"
                            className="relative text-gray-400 hover:text-yellow-400 transition"
                        >
                            <MessageCircle className="w-5 h-5" />
                        </Link>

                        {/* Notifications */}
                        <button className="relative text-gray-400 hover:text-yellow-400 transition">
                        <Link
                            href="/notifications"
                            className="relative text-gray-400 hover:text-yellow-400 transition"
                        >
                            <Bell className="w-5 h-5" />
                             </Link>
                        </button>

                        {/* Indicateur de chargement */}
                        {loadingUser && (
                            <div className="hidden md:block">
                                <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />
                            </div>
                        )}

                        {/* Profil */}
                        <div className="relative">
                            <button
                                onClick={() => setOpen(!open)}
                                className="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-800/50 transition"
                                disabled={loadingUser}
                            >
                                <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center shadow-yellow-400/20 shadow-md overflow-hidden">
                                    {displayUser.image ? (
                                        <img
                                            src={displayUser.image}
                                            alt={displayUser.name || 'Profile'}
                                            className="w-full h-full object-cover"
                                            crossOrigin="anonymous"
                                            referrerPolicy="no-referrer"
                                            onError={(e) => {
                                                // Fallback si l'image échoue
                                                const target = e.target as HTMLImageElement
                                                target.style.display = 'none'
                                                const parent = target.parentElement
                                                if (parent) {
                                                    const initial = displayUser.name?.charAt(0) || 
                                                                   displayUser.email?.charAt(0) || 'U'
                                                    parent.innerHTML = `<span class="text-black font-semibold">${initial}</span>`
                                                }
                                            }}
                                        />
                                    ) : (
                                        <span className="text-black font-semibold">
                                            {displayUser.name?.charAt(0) || 
                                             displayUser.email?.charAt(0) || 'U'}
                                        </span>
                                    )}
                                    {loadingUser && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                            <Loader2 className="w-4 h-4 text-white animate-spin" />
                                        </div>
                                    )}
                                </div>
                                <ChevronDown className="w-4 h-4 text-gray-300" />
                            </button>

                            {open && (
                                <div className="absolute right-0 mt-3 w-56 bg-gray-900 border border-yellow-400/20 rounded-xl shadow-xl p-2 text-gray-200 z-50">
                                    <div className="px-4 py-3 border-b border-gray-700">
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-yellow-300 truncate">
                                                    {displayUser.name || 'Utilisateur'}
                                                </p>
                                                <p className="text-xs text-gray-400 truncate">
                                                    {displayUser.email || 'Non défini'}
                                                </p>
                                            </div>
                                           
                                        </div>
                                        
                                    </div>

                                    <Link 
                                        href="/account" 
                                        className="flex items-center px-4 py-2 hover:bg-gray-800 rounded-lg"
                                        onClick={() => setOpen(false)}
                                    >
                                        <User className="w-4 h-4 mr-2" />
                                        Mon compte
                                    </Link>

                                    <Link 
                                        href="/settings" 
                                        className="flex items-center px-4 py-2 hover:bg-gray-800 rounded-lg"
                                        onClick={() => setOpen(false)}
                                    >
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

            {/* Navigation Mobile */}
            <div className="md:hidden bg-gray-900/90 backdrop-blur-sm border-t border-gray-800">
                <div className="flex justify-around py-2">
                    <Link 
                        href="/" 
                        className="flex flex-col items-center text-gray-300 hover:text-yellow-400 p-2"
                        onClick={() => setOpen(false)}
                    >
                        <HomeIcon className="w-5 h-5" />
                        <span className="text-xs mt-1">Accueil</span>
                    </Link>
                    <Link 
                        href="/produits" 
                        className="flex flex-col items-center text-gray-300 hover:text-yellow-400 p-2"
                        onClick={() => setOpen(false)}
                    >
                        <Package className="w-5 h-5" />
                        <span className="text-xs mt-1">Produits</span>
                    </Link>
                    <Link 
                        href="/panier" 
                        className="flex flex-col items-center text-gray-300 hover:text-yellow-400 p-2"
                        onClick={() => setOpen(false)}
                    >
                        <ShoppingCart className="w-5 h-5" />
                        <span className="text-xs mt-1">Panier</span>
                    </Link>
                    <Link 
                        href="/account" 
                        className="flex flex-col items-center text-gray-300 hover:text-yellow-400 p-2"
                        onClick={() => setOpen(false)}
                    >
                        <User className="w-5 h-5" />
                        <span className="text-xs mt-1">Compte</span>
                    </Link>
                </div>
            </div>
        </nav>
    )
}
