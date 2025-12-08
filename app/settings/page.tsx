// app/account/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Camera, 
  LogOut, 
  Trash2, 
  Save, 
  Loader2, 
  Shield,
  Globe,
  CheckCircle,
  AlertCircle,
  Upload
} from "lucide-react";
import Link from "next/link";

export default function AccountPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState({
    profile: false,
    delete: false,
    session: true,
    image: false
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  // Charger les données utilisateur
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!session?.user?.email) return;
      
      setLoading(prev => ({ ...prev, session: true }));
      setMessage(null);
      
      try {
        const response = await fetch(`/api/users/me`);
        const data = await response.json();
        
        if (data.success) {
          const user = data.user;
          setName(user.name || "");
          setEmail(user.email || "");
          setImage(user.image || user.avatar || null);
        } else {
          setMessage({ 
            type: 'error', 
            text: data.error || "Erreur lors du chargement du profil" 
          });
        }
      } catch (error) {
        console.error("Erreur lors du chargement du profil:", error);
        setMessage({ 
          type: 'error', 
          text: "Erreur de connexion au serveur" 
        });
      } finally {
        setLoading(prev => ({ ...prev, session: false }));
      }
    };

    if (session?.user?.email) {
      fetchUserProfile();
    }
  }, [session]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérifier la taille (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ 
        type: 'error', 
        text: "L'image ne doit pas dépasser 2MB" 
      });
      return;
    }

    // Prévisualisation locale
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload immédiat
    setLoading(prev => ({ ...prev, image: true }));
    
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/users/upload-image', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setImage(data.imageUrl);
        setMessage({ 
          type: 'success', 
          text: "Photo de profil mise à jour !" 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: data.error || "Erreur lors de l'upload" 
        });
      }
    } catch (error) {
      console.error("Erreur upload:", error);
      setMessage({ 
        type: 'error', 
        text: "Erreur lors de l'upload" 
      });
    } finally {
      setLoading(prev => ({ ...prev, image: false }));
    }
  };

 // Dans app/account/page.tsx - Correction de handleUpdateProfile
const handleUpdateProfile = async () => {
  if (!session?.user?.email) return;
  
  setLoading(prev => ({ ...prev, profile: true }));
  setMessage(null);

  try {
    // Préparer les données
    const updateData = {
      name: name.trim(),
      email: email.trim(),
      // Envoyer seulement l'image si c'est une URL (pas base64)
      image: image?.startsWith('http') ? image : null
    };

    console.log('Envoi des données:', updateData); // Pour debug

    const response = await fetch("/api/users/update", {
      method: "PUT",
      headers: { 
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updateData),
    });

    // Vérifier d'abord le statut
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Réponse erreur:', errorText);
      
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: 'Erreur serveur' };
      }
      
      throw new Error(errorData.error || `Erreur ${response.status}`);
    }

    const data = await response.json();

    if (data.success) {
      setMessage({ 
        type: 'success', 
        text: "✅ Profil mis à jour avec succès !" 
      });
      
      // Rafraîchir la session
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } else {
      throw new Error(data.error || "Erreur lors de la mise à jour");
    }
  } catch (error: any) {
    console.error("Erreur:", error);
    setMessage({ 
      type: 'error', 
      text: error.message || "❌ Erreur lors de la mise à jour" 
    });
  } finally {
    setLoading(prev => ({ ...prev, profile: false }));
  }
};

  const handleDeleteAccount = async () => {
    if (!confirm("⚠️ Êtes-vous ABSOLUMENT sûr ?\n\nCette action supprimera :\n• Votre compte définitivement\n• Toutes vos conversations\n• Tous vos messages\n• Votre historique\n\nCette action est IRREVERSIBLE !")) {
      return;
    }

    const confirmText = prompt("Tapez 'SUPPRIMER' pour confirmer la suppression :");
    if (confirmText !== 'SUPPRIMER') {
      setMessage({ 
        type: 'error', 
        text: "Suppression annulée" 
      });
      return;
    }

    setLoading(prev => ({ ...prev, delete: true }));
    setMessage(null);

    try {
      const response = await fetch("/api/users/delete", { 
        method: "DELETE" 
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setMessage({ 
          type: 'success', 
          text: "✅ Compte supprimé. Redirection..." 
        });
        
        setTimeout(() => {
          signOut({ callbackUrl: "/" });
        }, 2000);
      } else {
        setMessage({ 
          type: 'error', 
          text: data.error || "❌ Erreur lors de la suppression" 
        });
      }
    } catch (error) {
      console.error("Erreur:", error);
      setMessage({ 
        type: 'error', 
        text: "❌ Erreur de connexion" 
      });
    } finally {
      setLoading(prev => ({ ...prev, delete: false }));
    }
  };

  const handleUseGooglePhoto = () => {
    if (session?.user?.image) {
      setImage(session.user.image);
      setMessage({ 
        type: 'info', 
        text: "Photo Google sélectionnée" 
      });
    }
  };

  if (status === "loading" || loading.session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 mx-auto mb-6">
              <div className="animate-spin rounded-full h-20 w-20 border-4 border-indigo-200 border-t-indigo-600"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <User className="w-8 h-8 text-indigo-600 animate-pulse" />
            </div>
          </div>
          <p className="text-gray-600 font-medium">Chargement de votre profil...</p>
          <p className="text-sm text-gray-400 mt-2">Veuillez patienter</p>
        </div>
      </div>
    );
  }

  if (!session) {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-4">
              <Link 
                href="/" 
                className="p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-all duration-200 hover:shadow-md"
              >
                <ArrowLeft className="h-5 w-5 text-gray-700" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Mon Compte
                </h1>
                <p className="text-sm text-gray-500">Gérez vos informations personnelles</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-full border border-indigo-100">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm font-medium text-indigo-700">
                  Connecté
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {message && (
          <div className={`mb-8 p-4 rounded-xl border ${
            message.type === 'success' 
              ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 text-green-800' 
              : message.type === 'error'
              ? 'bg-gradient-to-r from-red-50 to-rose-50 border-red-200 text-red-800'
              : 'bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200 text-blue-800'
          }`}>
            <div className="flex items-center">
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 mr-3 flex-shrink-0" />
              ) : message.type === 'error' ? (
                <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
              ) : (
                <Globe className="w-5 h-5 mr-3 flex-shrink-0" />
              )}
              <span className="font-medium">{message.text}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile Card */}
          <div className="lg:col-span-2 space-y-8">
            {/* Profile Card */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200/50 hover:shadow-2xl transition-all duration-300">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-8 py-6">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <User className="w-6 h-6 mr-3" />
                  Informations du profil
                </h2>
                <p className="text-indigo-100 text-sm mt-1">
                  Mettez à jour vos informations personnelles
                </p>
              </div>

              <div className="p-8">
                {/* Photo Section */}
                <div className="mb-10">
                  <label className="block text-sm font-semibold text-gray-700 mb-6">
                    <div className="flex items-center">
                      <Camera className="w-5 h-5 mr-2 text-indigo-600" />
                      Photo de profil
                    </div>
                  </label>
                  <div className="flex flex-col sm:flex-row items-center space-y-6 sm:space-y-0 sm:space-x-8">
                    <div className="relative">
                      <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-white shadow-xl ring-4 ring-indigo-100">
                        {image ? (
                          <img 
                            src={image} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                            crossOrigin="anonymous"
                            referrerPolicy="no-referrer"
                          />
                        ) : session.user?.image ? (
                          <img 
                            src={session.user.image} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                            crossOrigin="anonymous"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center">
                            <User className="w-16 h-16 text-indigo-600" />
                          </div>
                        )}
                        {loading.image && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <div className="absolute -bottom-3 -right-3">
                        <label className="bg-gradient-to-r from-indigo-600 to-purple-600 p-3 rounded-full shadow-lg border-2 border-white cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-200">
                          <Upload className="w-5 h-5 text-white" />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                            disabled={loading.image}
                          />
                        </label>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-2">
                          PNG, JPG, JPEG jusqu'à 2MB
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setImage(null)}
                            className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                            disabled={loading.image}
                          >
                            Supprimer la photo
                          </button>
                          {session.user?.provider === 'google' && session.user?.image && (
                            <button
                              onClick={handleUseGooglePhoto}
                              className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                              disabled={loading.image}
                            >
                              Photo Google
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form */}
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      <div className="flex items-center">
                        <User className="w-5 h-5 mr-2 text-indigo-600" />
                        Nom complet
                      </div>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-gray-50/50 transition-all duration-200"
                      placeholder="Votre nom complet"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      <div className="flex items-center">
                        <Mail className="w-5 h-5 mr-2 text-indigo-600" />
                        Adresse email
                      </div>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-gray-50/50 transition-all duration-200"
                      placeholder="votre@email.com"
                    />
                    <p className="mt-3 text-sm text-gray-500 bg-gray-50 p-3 rounded-lg border border-gray-200">
                      Vous recevrez les notifications et les confirmations à cette adresse
                    </p>
                  </div>

                  {/* Provider Info */}
                  {session.user?.provider === 'google' && (
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200">
                      <div className="flex items-center">
                        <div className="p-2 bg-white rounded-lg border border-blue-100 mr-3">
                          <svg className="w-6 h-6" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-blue-800">Compte Google connecté</h4>
                          <p className="text-sm text-blue-600">
                            Certaines informations sont gérées par Google
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Update Button */}
                  <div className="pt-6">
                    <button
                      onClick={handleUpdateProfile}
                      disabled={loading.profile || !name.trim() || !email.trim()}
                      className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-semibold flex items-center justify-center shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg"
                    >
                      {loading.profile ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                          Mise à jour en cours...
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5 mr-3" />
                          Mettre à jour le profil
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Actions & Info */}
          <div className="space-y-8">
            {/* Security Card */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200/50">
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-5">
                <h3 className="text-lg font-bold text-white flex items-center">
                  <Shield className="w-5 h-5 mr-3" />
                  Sécurité
                </h3>
              </div>
              <div className="p-6">
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full flex items-center justify-center px-4 py-3.5 border-2 border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 font-medium group"
                >
                  <LogOut className="w-5 h-5 mr-3 text-gray-500 group-hover:text-red-500 transition-colors" />
                  <span className="group-hover:text-red-600 transition-colors">Se déconnecter</span>
                </button>
              </div>
            </div>

            {/* Account Info Card */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200/50">
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-5 border-b border-gray-200">
                <h3 className="text-lg font-bold text-gray-800">
                  Informations du compte
                </h3>
              </div>
              <div className="p-6">
                <div className="space-y-5">
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      ID utilisateur
                    </dt>
                    <dd className="text-sm font-mono text-gray-900 bg-gray-50 p-3 rounded-lg border border-gray-200 truncate">
                      {session.user?.id || 'Non disponible'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Méthode de connexion
                    </dt>
                    <dd className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700 border border-blue-200">
                      {session.user?.provider === 'google' ? 'Google OAuth' : 'Email/Mot de passe'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Statut du compte
                    </dt>
                    <dd className="inline-flex items-center">
                      <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
                      <span className="text-sm font-medium text-gray-700">Actif</span>
                    </dd>
                  </div>
                </div>
              </div>
            </div>

            {/* Danger Zone Card */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-red-200/50">
              <div className="bg-gradient-to-r from-red-600 to-rose-600 px-6 py-5">
                <h3 className="text-lg font-bold text-white flex items-center">
                  <AlertCircle className="w-5 h-5 mr-3" />
                  Zone dangereuse
                </h3>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 leading-relaxed">
                    <span className="font-semibold text-red-600">Attention :</span> La suppression de votre compte est permanente. Cette action ne peut pas être annulée.
                  </p>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={loading.delete}
                    className="w-full flex items-center justify-center px-4 py-3.5 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-xl hover:from-red-600 hover:to-rose-600 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading.delete ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                        Suppression...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-5 h-5 mr-3" />
                        Supprimer mon compte
                      </>
                    )}
                  </button>
                  <p className="text-xs text-gray-500 text-center pt-2">
                    Cette action supprime toutes vos données définitivement
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
