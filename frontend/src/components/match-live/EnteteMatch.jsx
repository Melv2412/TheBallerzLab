import React from 'react'
import { Link } from 'react-router-dom'
import { ImageSecours } from '../ImageSecours'
import { BoutonPartage } from '../partage/ModalPartage'
import { imageResultat } from '../partage/imageResultat'
import { texteForfait } from './forfait'
import { formaterTemps, nomPeriode } from './chrono'

export const PHASES = { poule: 'Poule', '8eme': '8e de finale', quart: 'Quart de finale', demi: 'Demi-finale', finale: 'Finale' }

const ICONES = {
  feuille: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  partage: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>,
  tableau: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M12 5v14M7 10v4M17 10v4" /></>,
  stylo: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  presences: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="m16 11 2 2 4-4" /></>,
  drapeau: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  retour: <path d="M15 18l-6-6 6-6" />,
  bouclier: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />,
}

export function Icone({ nom, className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONES[nom]}
    </svg>
  )
}

const BOUTON = 'athletic-font uppercase tracking-widest text-xs font-bold rounded-xl px-4 py-2.5 inline-flex items-center justify-center gap-2 transition-colors'
const FANTOME = `${BOUTON} bg-white/5 hover:bg-white/10 border border-white/10 text-white`

const initiales = (nom) => {
  const mots = nom.trim().split(/\s+/)
  return ((mots[0]?.[0] || '') + (mots.length > 1 ? mots[mots.length - 1][0] : '')).toUpperCase()
}

function Cote({ nom, logo, score, perdant, droite }) {
  const bloc = (
    <div className={`min-w-0 flex flex-col ${droite ? 'items-end text-right' : 'items-start'}`}>
      <div className={`text-5xl sm:text-7xl lg:text-8xl font-black italic tracking-tighter leading-none tabular-nums ${perdant ? 'text-white/30' : 'text-white'}`}>
        {score ?? <span className="text-white/20">–</span>}
      </div>
      <div className={`mt-2 text-[10px] sm:text-xs font-black uppercase tracking-widest italic break-words max-w-full ${perdant ? 'text-gray-500' : 'text-primary-orange'}`}>
        {nom}
      </div>
    </div>
  )
  const pastille = (
    <div className="w-10 h-10 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden bg-white/5 ring-1 ring-white/10 grid place-items-center text-gray-500">
      <ImageSecours src={logo} alt={`Logo ${nom}`} secours={<Icone nom="bouclier" className="w-5 h-5 sm:w-7 sm:h-7" />} />
    </div>
  )
  return (
    <div className={`flex items-center gap-2 sm:gap-5 min-w-0 ${droite ? 'justify-end' : ''}`}>
      {droite ? <>{bloc}{pastille}</> : <>{pastille}{bloc}</>}
    </div>
  )
}

function Centre({ match }) {
  const phase = PHASES[match.phase] || match.phase
  const date = match.date_match ? new Date(match.date_match) : null
  const ligneDate = date && (
    date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
    (match.statut === 'a_venir' ? ` · ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '')
  )
  const petit = 'text-[10px] sm:text-xs'

  if (match.statut === 'en_cours' && !match.forfait) {
    return (
      <>
        <div className="flex items-center gap-2 justify-center">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse motion-reduce:animate-none" />
          <span className="athletic-font font-bold uppercase tracking-widest text-red-400 text-sm sm:text-lg">En direct</span>
        </div>
        <div className="text-lg sm:text-2xl font-black tabular-nums mt-1">
          {nomPeriode(match.periode_actuelle, match.reglement?.nb_periodes)}
          {typeof match.temps_restant_secondes === 'number' && ` · ${formaterTemps(match.temps_restant_secondes)}`}
        </div>
        {phase && <div className={`${petit} text-gray-500 mt-1 uppercase tracking-widest font-bold`}>{phase}</div>}
      </>
    )
  }
  const titre = match.forfait ? 'Forfait' : match.statut === 'termine' ? 'Terminé' : 'À venir'
  return (
    <>
      <div className={`athletic-font font-bold uppercase tracking-widest text-sm sm:text-xl ${match.forfait ? 'text-primary-orange' : ''}`}>{titre}</div>
      {ligneDate && <div className={`${petit} text-gray-400 mt-1 tabular-nums`}>{ligneDate}</div>}
      {phase && <div className={`${petit} text-gray-500 mt-1 uppercase tracking-widest font-bold`}>{phase}</div>}
    </>
  )
}

function BlocMvp({ mvp }) {
  const stat = (libelle, valeur) => (
    <div className="text-center">
      <span className="block text-[9px] font-black text-black/50 uppercase tracking-widest">{libelle}</span>
      <span className="text-lg sm:text-2xl font-black text-black tabular-nums">{valeur}</span>
    </div>
  )
  const contenu = (
    <div className="flex flex-col md:flex-row md:items-center gap-4">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden bg-black/80 text-white grid place-items-center font-black athletic-font text-sm sm:text-lg ring-2 ring-black/20">
          <ImageSecours src={mvp.photo} alt={mvp.nom} secours={<span>{initiales(mvp.nom)}</span>} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-black/60">MVP du match</div>
          <div className="text-xl sm:text-3xl font-black italic uppercase tracking-tighter text-black leading-tight break-words pr-2">{mvp.nom}</div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-black/60">n° {mvp.numero} · {mvp.equipe}</div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3 bg-black/10 rounded-xl px-4 py-2 shrink-0">
        {stat('Éval', mvp.evaluation)}
        {stat('Pts', mvp.stats.pts)}
        {stat('Pd', mvp.stats.ast)}
        {stat('Reb', mvp.stats.reb)}
      </div>
    </div>
  )
  const classe = 'block mx-4 sm:mx-8 mb-6 sm:mb-8 pebbled-bg rounded-2xl p-4 sm:p-5'
  return mvp.athlete
    ? <Link to={`/athlete/${mvp.athlete}`} className={`${classe} hover:brightness-105 transition`}>{contenu}</Link>
    : <div className={classe}>{contenu}</div>
}

// En-tête de la page d'un match : scores, statut, MVP et actions
export function EnteteMatch({ match, id, isOwner, onPresences, onForfait, onChangeStatut, children }) {
  const fini = match.statut === 'termine' || match.forfait
  const enAttente = match.statut === 'a_venir' && !match.forfait
  const perdDom = fini && match.score_domicile < match.score_exterieur
  const perdExt = fini && match.score_exterieur < match.score_domicile

  const gestion = []
  if (isOwner) {
    if (match.statut !== 'termine' && !match.forfait) {
      gestion.push(<Link key="saisie" to={`/match/${id}/saisie`} className={FANTOME}><Icone nom="stylo" /> Saisir la feuille</Link>)
    }
    if (match.statut === 'termine' && !match.forfait) {
      gestion.push(<button key="presences" onClick={onPresences} className={FANTOME}><Icone nom="presences" /> Présences</button>)
    }
    if (match.forfait || match.statut !== 'termine') {
      gestion.push(<button key="forfait" onClick={onForfait} className={FANTOME}><Icone nom="drapeau" /> {match.forfait ? 'Modifier le forfait' : 'Forfait'}</button>)
    }
    if (!match.forfait) {
      gestion.push(
        <select
          key="statut"
          aria-label="Statut du match"
          value={match.statut}
          onChange={(e) => onChangeStatut(e.target.value)}
          className={`${FANTOME} bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-orange`}
        >
          <option value="a_venir" className="bg-black">À venir</option>
          <option value="en_cours" className="bg-black">En cours</option>
          <option value="termine" className="bg-black">Terminé</option>
        </select>
      )
    }
  }

  return (
    <>
      <Link to={`/tournoi/${match.tournoi_slug}`} className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition-colors mb-4 font-bold text-xs uppercase tracking-widest">
        <Icone nom="retour" /> {match.tournoi_nom}
      </Link>
      {children}

      <div className="glass-card overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 sm:w-28 h-[3px] rounded-b-full bg-primary-orange" />
        <h1 className="sr-only">{match.equipe_domicile_nom} contre {match.equipe_exterieur_nom}</h1>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-8 px-3 sm:px-10 pt-6 sm:pt-10 pb-5 sm:pb-8">
          <Cote nom={match.equipe_domicile_nom} logo={match.equipe_domicile_logo} score={enAttente ? null : match.score_domicile} perdant={perdDom} />
          <div className="text-center px-1 sm:px-4"><Centre match={match} /></div>
          <Cote nom={match.equipe_exterieur_nom} logo={match.equipe_exterieur_logo} score={enAttente ? null : match.score_exterieur} perdant={perdExt} droite />
        </div>

        {match.forfait && (
          <p className="px-4 pb-6 -mt-2 text-center text-[11px] font-bold uppercase tracking-widest text-gray-400">
            {texteForfait(match)} · pas de feuille de stats
          </p>
        )}

        {match.mvp && <BlocMvp mvp={match.mvp} />}

        <div className="px-4 sm:px-8 py-4 border-t border-white/5 flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-center gap-3 md:gap-2">
          <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
            {!match.forfait && (
              <>
                <Link to={`/match/${id}/live`} className={`${BOUTON} col-span-2 bg-primary-orange hover:bg-orange-600 text-white`}>
                  <Icone nom="tableau" /> Tableau de marque
                </Link>
                <Link to={`/match/${id}/feuille`} className={FANTOME}>
                  <Icone nom="feuille" /> Feuille de match
                </Link>
              </>
            )}
            <BoutonPartage
              libelle={<><Icone nom="partage" /> Partager</>}
              className={FANTOME}
              titre={`${match.equipe_domicile_nom} vs ${match.equipe_exterieur_nom}`}
              texte={match.statut === 'termine' ? `Résultat : ${match.equipe_domicile_nom} ${match.score_domicile} - ${match.score_exterieur} ${match.equipe_exterieur_nom}` : `Suis le match en direct sur The Ballerz Lab`}
              // Terminé : la fiche avec les stats ; sinon le direct avec le chrono
              chemin={match.statut === 'termine' ? `/match/${id}` : `/match/${id}/live`}
              prive={match.tournoi_prive}
              image={match.statut === 'termine' ? () => imageResultat(match) : null}
            />
          </div>
          {gestion.length > 0 && (
            <div className="flex flex-col md:flex-row md:items-center gap-2 pt-3 md:pt-0 md:pl-4 md:ml-1 border-t md:border-t-0 md:border-l border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 md:mr-1">Gestion</span>
              <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">{gestion}</div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
