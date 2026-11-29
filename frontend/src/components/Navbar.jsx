import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import PopupConnexion, { popupConnexionMasque } from './PopupConnexion'
import { IconeJoueur } from './Icones'

function Navbar() {
  const { user, logout, changerModeSupport } = useAuth()
  const navigate = useNavigate()
  const [popupOuvert, setPopupOuvert] = useState(false)

  const handleConnexion = () => {
    if (popupConnexionMasque()) navigate('/login')
    else setPopupOuvert(true)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="border-b border-white/5 bg-black/50 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="text-2xl sm:text-3xl font-black italic tracking-tighter text-white hover:text-primary-orange transition-all uppercase whitespace-nowrap">
            THE <span className="text-primary-orange">LAB</span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-8 min-w-0">
            {user ? (
              <div className="flex items-center gap-3 sm:gap-6 min-w-0">
                {user.is_superuser && !user.mode_support && (
                  <button
                    onClick={() => changerModeSupport(true)}
                    title="Modifier les tournois des autres organisateurs (chaque modification est enregistrée)"
                    className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-amber-400 border border-white/10 hover:border-amber-400/40 px-3 py-1.5 rounded-full transition-all whitespace-nowrap"
                  >
                    Support
                  </button>
                )}
                <Link
                  to="/mon-profil"
                  title="Mon profil"
                  className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-primary-orange bg-primary-orange/10 px-3 py-1.5 rounded-full border border-primary-orange/20 min-w-0 hover:bg-primary-orange/20 transition-all"
                >
                  <IconeJoueur className="text-sm" />
                  <span className="truncate max-w-[70px] sm:max-w-none">{user.username}</span>
                  <span className="hidden md:inline text-primary-orange/60">· Mon profil</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-red-500 transition-all whitespace-nowrap"
                  aria-label="Déconnexion"
                >
                  <span className="sm:hidden text-base">⏻</span>
                  <span className="hidden sm:inline">Déconnexion</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnexion}
                className="text-xs font-black uppercase tracking-widest text-white bg-primary-orange px-4 sm:px-6 py-2.5 rounded-xl whitespace-nowrap hover:bg-orange-600 transition-all shadow-lg shadow-primary-orange/20"
              >
                Connexion
              </button>
            )}
          </div>
        </div>
      </div>
      {user?.mode_support && (
        <div role="status" className="border-t border-amber-400/30 bg-amber-400/10">
          <div className="container mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="text-xs text-amber-200">
              <span className="font-black uppercase tracking-widest text-amber-400">Mode support</span>
              <span className="text-amber-200/80"> · tu peux modifier tous les tournois, chaque modification est enregistrée</span>
            </p>
            <button
              onClick={() => changerModeSupport(false)}
              className="text-[10px] font-black uppercase tracking-widest text-amber-400 hover:text-white transition-all whitespace-nowrap"
            >
              Quitter le mode support
            </button>
          </div>
        </div>
      )}
      {popupOuvert && <PopupConnexion onFermer={() => setPopupOuvert(false)} />}
    </nav>
  )
}

export default Navbar

