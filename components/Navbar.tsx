// app/page.tsx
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
     const [notifications, setNotifications] = useState(3)
     const [messages, setMessages] = useState(2)
     const [isProfileOpen, setIsProfileOpen] = useState(false)

     // Rediriger vers login si pas connecté
     useEffect(() => {
          if (status === 'unauthenticated') {
               router.push('/login')
          }
     }, [status, router])

     if (status === 'loading') {
          return (
               <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
                    <div className="text-center">
                         <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-600 border-t-transparent mx-auto mb-4"></div>
                         <p className="text-gray-600">Chargement...</p>
                    </div>
               </div>
          )
     }

     if (!session) {
          return null
     }

     const handleLogout = async () => {
          await signOut({ callbackUrl: '/login' })
     }

     return (
          <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
               {/* Navigation principale */}
               <nav className="bg-white/80 backdrop-blur-md shadow-lg border-b border-gray-200 sticky top-0 z-50">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                         <div className="flex justify-between h-16">
                              {/* Logo et navigation gauche */}
                              <div className="flex items-center space-x-8">
                                   <div className="flex items-center space-x-3">
                                        <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
                                             <span className="text-white font-bold text-lg">LS</span>
                                        </div>
                                        <h1 className="text-xl font-bold text-gray-900 hidden md:block">LigneShop</h1>
                                   </div>

                                   {/* Navigation */}
                                   <div className="hidden md:flex items-center space-x-1">
                                        <a href="#" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                                             <HomeIcon className="w-4 h-4" />
                                             <span>Accueil</span>
                                        </a>
                                        <a href="#" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                                             <Package className="w-4 h-4" />
                                             <span>Produits</span>
                                        </a>
                                        <a href="#" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                                             <ShoppingCart className="w-4 h-4" />
                                             <span>Panier</span>
                                        </a>
                                        <a href="#" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                                             <Heart className="w-4 h-4" />
                                             <span>Favoris</span>
                                        </a>
                                   </div>
                              </div>

                              {/* Barre de recherche */}
                              <div className="flex-1 max-w-lg mx-4 hidden lg:block pt-4">
                                   <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                        <input
                                             type="search"
                                             placeholder="Rechercher des produits..."
                                             className="w-full pl-10 pr-4 py-2 bg-gray-100 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-black"
                                        />
                                   </div>
                              </div>

                              {/* Navigation droite */}
                              <div className="flex items-center space-x-4 pl-6">
                                   {/* Bouton recherche mobile */}
                                   <button className="lg:hidden p-2 text-gray-600 hover:text-indigo-600">
                                        <Search className="w-5 h-5" />
                                   </button>

                                   {/* Messages */}
                                   <div className="relative">
                                        <Link href="/messages" className="font-medium text-indigo-600 hover:text-indigo-500">


                                             <button className="p-2 text-gray-600 hover:text-indigo-600 relative" >
                                                  <MessageCircle className="w-5 h-5" />
                                                  {messages > 0 && (
                                                       <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                                            {messages}
                                                       </span>
                                                  )}
                                             </button>
                                        </Link>
                                   </div>

                                   {/* Notifications */}
                                   <div className="relative">
                                        <button className="p-2 text-gray-600 hover:text-indigo-600 relative">
                                             <Bell className="w-5 h-5" />
                                             {notifications > 0 && (
                                                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                                       {notifications}
                                                  </span>
                                             )}
                                        </button>
                                   </div>


                                   {/* Profil utilisateur */}
                                   <div className="relative">
                                        <button
                                             onClick={() => setIsProfileOpen(!isProfileOpen)}
                                             className="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-100 transition-colors"
                                        >
                                             <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center">
                                                  <User className="w-4 h-4 text-white" />

                                             </div>
                                             <ChevronDown className="w-4 h-4 text-gray-600" />
                                        </button>

                                        {/* Menu déroulant profil */}
                                        {isProfileOpen && (
                                             <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                                                  <div className="px-4 py-3 border-b border-gray-100">
                                                       <p className="text-sm font-medium text-gray-900">{session.user?.name}</p>
                                                       <p className="text-xs text-gray-500 truncate">{session.user?.email}</p>
                                                  </div>
                                                  <a href="/compte" className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                                                       <User className="w-4 h-4" />
                                                       <span>Mon profil</span>
                                                  </a>
                                                  <a href="#" className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                                                       <Settings className="w-4 h-4" />
                                                       <span>Paramètres</span>
                                                  </a>
                                                  <div className="border-t border-gray-100 mt-2 pt-2">
                                                       <button
                                                            onClick={handleLogout}
                                                            className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full"
                                                       >
                                                            <LogOut className="w-4 h-4" />
                                                            <span>Déconnexion</span>
                                                       </button>
                                                  </div>
                                             </div>
                                        )}
                                   </div>
                              </div>
                         </div>
                    </div>
               </nav>
          </div>
     )
}
