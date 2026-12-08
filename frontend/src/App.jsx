import React, { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Link, Routes, Route, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ListeTournois from './components/ListeTournois'
import Navbar from './components/Navbar'
import ErrorBoundary from './components/ErrorBoundary'

// Pages chargées à la demande : l'accueil n'embarque pas le code du live ou du tournoi
const DetailTournoi = lazy(() => import('./components/DetailTournoi'))
const DetailMatch = lazy(() => import('./components/DetailMatch'))
const MatchLive = lazy(() => import('./components/MatchLive'))
const FeuilleMatch = lazy(() => import('./components/FeuilleMatch'))
const EcranSalle = lazy(() => import('./components/EcranSalle'))
const SaisieFeuille = lazy(() => import('./components/SaisieFeuille'))
const ProfilAthlete = lazy(() => import('./components/ProfilAthlete'))
const MonProfil = lazy(() => import('./components/MonProfil'))
const Invitation = lazy(() => import('./components/Invitation'))
const InscriptionEquipe = lazy(() => import('./components/InscriptionEquipe'))
const Login = lazy(() => import('./components/Login'))
const Register = lazy(() => import('./components/Register'))
const Cgu = lazy(() => import('./components/legal/Cgu'))
const Confidentialite = lazy(() => import('./components/legal/Confidentialite'))
const MonCompte = lazy(() => import('./components/legal/MonCompte'))
const PageCompetition = lazy(() => import('./components/competition/PageCompetition'))

const Chargement = () => (
  <div className="flex justify-center py-20">
    <div className="w-10 h-10 border-4 border-primary-orange/30 border-t-primary-orange rounded-full animate-spin" />
  </div>
)

// Pied de page : documents légaux et compte, sur toutes les pages sauf l'écran de salle
function PiedDePage() {
  const { user } = useAuth()
  const lien = 'hover:text-primary-orange transition-colors'
  return (
    <footer className="print:hidden container mx-auto px-4 pb-8 pt-4">
      <nav aria-label="Informations légales" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-gray-500">
        <Link to="/cgu" className={lien}>Conditions d'utilisation</Link>
        <Link to="/confidentialite" className={lien}>Confidentialité</Link>
        {user && <Link to="/mon-compte" className={lien}>Mon compte</Link>}
      </nav>
    </footer>
  )
}

function Pages() {
  // L'écran de salle occupe tout l'écran : pas de barre de navigation
  const ecranSalle = useLocation().pathname.endsWith('/ecran')
  return (
    <div className="min-h-screen">
      {!ecranSalle && (
        <div className="print:hidden">
          <Navbar />
        </div>
      )}
      <div className={ecranSalle ? '' : 'container mx-auto px-4 py-8 print:p-0 print:max-w-none'}>
        <Suspense fallback={<Chargement />}>
          <Routes>
            <Route path="/" element={<ListeTournois />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/tournoi/:slug" element={<DetailTournoi />} />
            <Route path="/competition/:slug" element={<PageCompetition />} />
            <Route path="/match/:id" element={<DetailMatch />} />
            <Route path="/match/:id/live" element={<MatchLive />} />
            <Route path="/match/:id/feuille" element={<FeuilleMatch />} />
            <Route path="/match/:id/ecran" element={<EcranSalle />} />
            <Route path="/match/:id/saisie" element={<SaisieFeuille />} />
            <Route path="/athlete/:id" element={<ProfilAthlete />} />
            <Route path="/mon-profil" element={<MonProfil />} />
            <Route path="/invitation/:code" element={<Invitation />} />
            <Route path="/inscription/:code" element={<InscriptionEquipe />} />
            <Route path="/cgu" element={<Cgu />} />
            <Route path="/confidentialite" element={<Confidentialite />} />
            <Route path="/mon-compte" element={<MonCompte />} />
          </Routes>
        </Suspense>
      </div>
      {!ecranSalle && <PiedDePage />}
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Pages />
      </Router>
    </ErrorBoundary>
  )
}

export default App


