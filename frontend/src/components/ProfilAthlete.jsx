import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  changerNumeroAthlete,
  changerNumeroCarte,
  changerPostesAthlete,
  envoyerPhotoAthlete,
  getAthlete,
  getImageUrl,
  messageErreur,
  supprimerPhotoAthlete,
} from "../api";
import { useAuth } from "../AuthContext";
import { compresserImage } from "../images";
import { POSTES, libellePostes } from "../postes";
import { CarteJoueur } from "./profil/CarteJoueur";
import { pluriel } from "./profil/donneesCarte";

const STATS = [
  { cle: "points", label: "Points" },
  { cle: "rebonds", label: "Rebonds" },
  { cle: "passes", label: "Passes" },
  { cle: "contres", label: "Contres" },
  { cle: "fautes", label: "Fautes" },
  { cle: "evaluation", label: "Éval" },
];

function IconeTrophee() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="inline w-3.5 h-3.5 -mt-0.5 mr-1 fill-none stroke-current [stroke-width:1.75] [stroke-linecap:round] [stroke-linejoin:round]">
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3" />
    </svg>
  );
}

const COULEURS_RESULTAT = {
  champion: "bg-yellow-400 text-black",
  elimine: "bg-white/10 text-gray-300",
  en_cours: "bg-primary-orange/20 text-primary-orange",
  poule: "bg-white/5 text-gray-400",
};

// Carte du joueur (photo devant, stats carrière derrière) ; le joueur relié change sa photo,
// compressée dans le navigateur avant l'envoi
function Photo({ profil, modifiable, onChange }) {
  const champ = useRef(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const photo = getImageUrl(profil.photo);

  const envoyer = async (requete) => {
    setEnvoi(true);
    setErreur("");
    try {
      const { data } = await requete();
      onChange(data);
    } catch (error) {
      setErreur(messageErreur(error, "Impossible d'enregistrer la photo."));
    } finally {
      setEnvoi(false);
    }
  };

  const choisir = (e) => {
    const fichier = e.target.files?.[0];
    e.target.value = ""; // permet de rechoisir le même fichier
    if (fichier) envoyer(async () => envoyerPhotoAthlete(profil.id, await compresserImage(fichier)));
  };

  const actions = modifiable && (
    <div className="flex gap-3 text-[10px] font-black uppercase tracking-widest">
          <button type="button" onClick={() => champ.current?.click()} disabled={envoi} className="text-primary-orange hover:underline disabled:opacity-50">
            {photo ? "Changer" : "Ajouter une photo"}
          </button>
          {profil.photo_perso && (
            <button type="button" onClick={() => envoyer(() => supprimerPhotoAthlete(profil.id))} disabled={envoi} className="text-gray-500 hover:text-red-400 disabled:opacity-50">
              Retirer
            </button>
          )}
          <input ref={champ} type="file" accept="image/*" className="hidden" onChange={choisir} />
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-2 shrink-0 w-full sm:w-[300px]">
      <CarteJoueur profil={profil} envoi={envoi} actions={actions} />
      {erreur && <p className="text-xs text-red-400 max-w-[260px] text-center">{erreur}</p>}
    </div>
  );
}

// Postes du joueur (un ou plusieurs) : affichés partout, modifiables par le joueur relié
function Postes({ profil, modifiable, onChange }) {
  const [edition, setEdition] = useState(false);
  const [choix, setChoix] = useState(profil.postes || []);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const libelle = libellePostes(profil.postes);

  const basculer = (code) => setChoix((actuels) => (actuels.includes(code) ? actuels.filter((c) => c !== code) : [...actuels, code]));

  const enregistrer = async () => {
    setEnvoi(true);
    setErreur("");
    try {
      const { data } = await changerPostesAthlete(profil.id, choix);
      onChange(data);
      setEdition(false);
    } catch (error) {
      setErreur(messageErreur(error, "Impossible d'enregistrer les postes."));
    } finally {
      setEnvoi(false);
    }
  };

  if (!edition) {
    if (!libelle && !modifiable) return null;
    return (
      <p className="text-sm text-gray-300 mt-1">
        {libelle && <span>Poste : {libelle}</span>}
        {modifiable && (
          <button
            type="button"
            onClick={() => {
              setChoix(profil.postes || []);
              setEdition(true);
            }}
            className={`${libelle ? "ml-3" : ""} text-[10px] font-black uppercase tracking-widest text-primary-orange hover:underline`}
          >
            {libelle ? "Changer" : "Choisir mes postes"}
          </button>
        )}
      </p>
    );
  }

  return (
    <div className="mt-2">
      <p className="text-xs text-gray-400 mb-2">Un ou plusieurs postes, valables dans tous tes tournois</p>
      <div className="flex flex-wrap gap-2">
        {POSTES.map(({ code, label }) => (
          <button
            key={code}
            type="button"
            aria-pressed={choix.includes(code)}
            onClick={() => basculer(code)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              choix.includes(code) ? "bg-primary-orange border-primary-orange text-white" : "border-white/15 text-gray-300 hover:border-white/40"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex gap-3 mt-3 text-[10px] font-black uppercase tracking-widest">
        <button type="button" onClick={enregistrer} disabled={envoi} className="text-primary-orange hover:underline disabled:opacity-50">
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button type="button" onClick={() => setEdition(false)} disabled={envoi} className="text-gray-500 hover:text-white">
          Annuler
        </button>
      </div>
      {erreur && <p className="text-xs text-red-400 mt-2">{erreur}</p>}
    </div>
  );
}

// Numéro de la carte du profil : celui du premier tournoi tant que le joueur n'en a pas choisi un.
// Sans lien avec les numéros par tournoi (qui dépendent des numéros déjà pris dans chaque équipe)
function NumeroCarte({ profil, onChange }) {
  const [edition, setEdition] = useState(false);
  const [valeur, setValeur] = useState(profil.numero_carte == null ? "" : String(profil.numero_carte));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const envoyer = async (numero) => {
    setEnvoi(true);
    setErreur("");
    try {
      const { data } = await changerNumeroCarte(profil.id, numero);
      onChange(data);
      setEdition(false);
    } catch (error) {
      setErreur(messageErreur(error, "Impossible de changer le numéro de carte."));
    } finally {
      setEnvoi(false);
    }
  };

  const enregistrer = (e) => {
    e.preventDefault();
    const numero = Number.parseInt(valeur, 10);
    if (Number.isNaN(numero) || numero < 0 || numero > 99) {
      setErreur("Le numéro doit être entre 0 et 99.");
      return;
    }
    envoyer(numero);
  };

  const bouton = "text-[10px] font-black uppercase tracking-widest hover:underline disabled:opacity-50";

  if (!edition) {
    return (
      <p className="text-sm text-gray-300 mt-1">
        Numéro de carte : {profil.numero_carte ?? "aucun"}
        {!profil.numero_carte_choisi && profil.numero_carte != null && <span className="text-gray-500"> (premier tournoi)</span>}
        <button type="button" onClick={() => setEdition(true)} className={`ml-3 text-primary-orange ${bouton}`}>
          Changer
        </button>
      </p>
    );
  }

  return (
    <form onSubmit={enregistrer} className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
      <label htmlFor="numero-carte" className="text-sm text-gray-300">
        Numéro de carte
      </label>
      <input
        id="numero-carte"
        type="number"
        min="0"
        max="99"
        inputMode="numeric"
        value={valeur}
        onChange={(e) => setValeur(e.target.value)}
        className="w-16 bg-white/5 border border-white/15 rounded-lg px-2 py-1 text-white text-sm"
        autoFocus
      />
      <button type="submit" disabled={envoi} className={`text-primary-orange ${bouton}`}>
        {envoi ? "…" : "OK"}
      </button>
      {profil.numero_carte_choisi && (
        <button type="button" onClick={() => envoyer(null)} disabled={envoi} className={`text-gray-400 ${bouton}`}>
          Reprendre celui du premier tournoi
        </button>
      )}
      <button type="button" onClick={() => setEdition(false)} disabled={envoi} className={`text-gray-500 ${bouton}`}>
        Annuler
      </button>
      {erreur && <span className="basis-full text-xs text-red-400">{erreur}</span>}
    </form>
  );
}

// Numéro du joueur dans l'équipe de ce tournoi : il le change lui-même s'il est libre dans l'effectif
function Numero({ profil, tournoi, modifiable, onChange }) {
  const [edition, setEdition] = useState(false);
  const [valeur, setValeur] = useState(String(tournoi.numero));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const enregistrer = async (e) => {
    e.preventDefault();
    const numero = Number.parseInt(valeur, 10);
    if (Number.isNaN(numero) || numero < 0 || numero > 99) {
      setErreur("Le numéro doit être entre 0 et 99.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const { data } = await changerNumeroAthlete(profil.id, tournoi.joueur_id, numero);
      onChange(data);
      setEdition(false);
    } catch (error) {
      setErreur(messageErreur(error, "Impossible de changer le numéro."));
    } finally {
      setEnvoi(false);
    }
  };

  if (!edition) {
    return (
      <>
        #{tournoi.numero}
        {modifiable && tournoi.numero_modifiable && (
          <button
            type="button"
            onClick={() => {
              setValeur(String(tournoi.numero));
              setErreur("");
              setEdition(true);
            }}
            className="ml-2 text-[10px] font-black uppercase tracking-widest text-primary-orange hover:underline"
          >
            Changer
          </button>
        )}
      </>
    );
  }

  return (
    <form onSubmit={enregistrer} className="inline-flex flex-wrap items-center gap-2 align-middle">
      <label className="sr-only" htmlFor={`numero-${tournoi.joueur_id}`}>
        Nouveau numéro
      </label>
      <input
        id={`numero-${tournoi.joueur_id}`}
        type="number"
        min="0"
        max="99"
        inputMode="numeric"
        value={valeur}
        onChange={(e) => setValeur(e.target.value)}
        className="w-16 bg-white/5 border border-white/15 rounded-lg px-2 py-1 text-white text-sm"
        autoFocus
      />
      <button type="submit" disabled={envoi} className="text-[10px] font-black uppercase tracking-widest text-primary-orange hover:underline disabled:opacity-50">
        {envoi ? "…" : "OK"}
      </button>
      <button type="button" onClick={() => setEdition(false)} disabled={envoi} className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white">
        Annuler
      </button>
      {erreur && <span className="basis-full text-xs text-red-400">{erreur}</span>}
    </form>
  );
}

// Profil public : carrière cumulée sur tous les tournois, puis le détail tournoi par tournoi
export default function ProfilAthlete() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profil, setProfil] = useState(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    setProfil(null);
    setErreur(false);
    getAthlete(id)
      .then(({ data }) => setProfil(data))
      .catch(() => setErreur(true));
  }, [id]);

  if (erreur) return <div className="text-center py-10">Profil introuvable.</div>;
  if (!profil) return <div className="text-center py-10 animate-pulse">Chargement du profil...</div>;

  const { carriere } = profil;
  const monProfil = user?.athlete != null && String(user.athlete) === String(profil.id);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="glass-card p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
        <Photo profil={profil} modifiable={monProfil} onChange={setProfil} />
        <div className="text-center sm:text-left sm:pt-4">
          <h1 className="text-3xl sm:text-4xl font-black uppercase italic tracking-tighter">
            {profil.prenom} <span className="text-primary-orange">{profil.nom}</span>
          </h1>
          {profil.compte_verifie && (
            <span
              className="inline-block mt-1 text-[10px] font-black uppercase tracking-widest text-green-400 bg-green-500/10 border border-green-500/30 px-2 py-1 rounded-full"
              title="Le joueur a relié son compte à cette fiche"
            >
              ✓ Compte vérifié
            </span>
          )}
          <Postes key={profil.postes?.join()} profil={profil} modifiable={monProfil} onChange={setProfil} />
          {monProfil && <NumeroCarte key={profil.numero_carte} profil={profil} onChange={setProfil} />}
          <p className="text-sm text-gray-400 mt-1">
            {pluriel(carriere.tournois, "tournoi")} · {pluriel(carriere.matchs, "match")} joué{carriere.matchs > 1 ? "s" : ""}
          </p>
          {(profil.carriere_par_format || []).map((bloc) => (
            <p key={bloc.format} className="text-xs text-gray-500 mt-1">
              {bloc.format} : {pluriel(bloc.matchs, "match")} · totaux {bloc.points} pts, {bloc.rebonds} reb, {bloc.passes} pd
            </p>
          ))}
        </div>
      </header>

      <section>
        <h2 className="text-lg font-black uppercase mb-3">Tournois</h2>
        {profil.tournois.length === 0 && <p className="text-gray-400">Aucun tournoi pour le moment.</p>}
        <div className="space-y-3">
          {profil.tournois.map((t) => (
            <article key={t.joueur_id} className="glass-card p-4">
              <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                <div>
                  <Link to={`/tournoi/${t.tournoi_slug}`} className="font-black uppercase hover:text-primary-orange">
                    {t.tournoi_nom}
                  </Link>
                  <p className="text-xs text-gray-400">
                    {new Date(t.date_debut).toLocaleDateString("fr-FR", { dateStyle: "long" })} · {t.format} · {t.equipe_nom} ·{" "}
                    <Numero profil={profil} tournoi={t} modifiable={monProfil} onChange={setProfil} />
                    {t.mvp > 0 && ` · MVP ×${t.mvp}`}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${COULEURS_RESULTAT[t.resultat.code]}`}>
                  {t.resultat.code === "champion" && <IconeTrophee />}
                  {t.resultat.libelle}
                </span>
              </div>
              {t.matchs > 0 ? (
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center text-sm">
                  <div>
                    <p className="font-black">{t.matchs}</p>
                    <p className="text-[10px] text-gray-400 uppercase">Matchs</p>
                  </div>
                  {STATS.map(({ cle, label }) => (
                    <div key={cle}>
                      <p className="font-black">{t.moyennes[cle]}</p>
                      <p className="text-[10px] text-gray-400 uppercase">{label} / m</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500">Aucun match joué dans ce tournoi.</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
