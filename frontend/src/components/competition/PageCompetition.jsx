import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteCompetition,
  getCompetition,
  getImageUrl,
  messageErreur,
  updateCompetition,
  updateTournoi,
} from "../../api";
import { ImageSecours } from "../ImageSecours";
import { useRetours } from "../retours/contexte";
import { libelleEdition, STATUTS } from "./editions";

const titreSection = "text-xs font-black uppercase tracking-widest text-gray-400 mb-3";
const champ =
  "w-full rounded-xl px-4 py-3 bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-primary-orange";

function Logo({ src, taille = "w-8 h-8" }) {
  return (
    <span className={`${taille} shrink-0 rounded-lg bg-white/5 overflow-hidden flex items-center justify-center`}>
      <ImageSecours src={getImageUrl(src)} alt="" secours={<span className="text-sm">🛡️</span>} />
    </span>
  );
}

function LigneEdition({ edition }) {
  const statut = STATUTS[edition.statut];
  return (
    <Link
      to={`/tournoi/${edition.slug}`}
      className="glass-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 hover:border-primary-orange/40 transition-colors"
    >
      <div className="min-w-0 sm:w-56 shrink-0">
        <p className="text-lg font-black text-white truncate">{libelleEdition(edition)}</p>
        <p className="text-[11px] text-gray-400 font-bold">
          {new Date(edition.date_debut).toLocaleDateString("fr-FR")} · {edition.nb_equipes} équipes
          {edition.prive && " · privé"}
        </p>
      </div>
      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        {edition.champion ? (
          <p className="flex items-center gap-2 min-w-0">
            <Logo src={edition.champion.logo} taille="w-6 h-6" />
            <span className="font-black text-white truncate">{edition.champion.nom}</span>
            <span className="text-[10px] text-primary-orange font-black uppercase shrink-0">Champion</span>
          </p>
        ) : (
          <p className={`text-xs font-bold ${statut.couleur}`}>{statut.libelle}</p>
        )}
        {edition.mvp && (
          <p className="text-gray-300 truncate">
            <span className="text-[10px] text-gray-500 font-black uppercase mr-2">MVP</span>
            {edition.mvp.nom}
          </p>
        )}
      </div>
    </Link>
  );
}

function Palmares({ equipes }) {
  if (!equipes.some((e) => e.finales > 0)) return null;
  return (
    <section>
      <h2 className={titreSection}>Palmarès</h2>
      <div className="glass-card divide-y divide-white/5">
        {equipes
          .filter((e) => e.finales > 0)
          .map((e) => (
            <div key={e.nom} className="flex items-center gap-3 px-4 py-3">
              <Logo src={e.logo} />
              <span className="flex-1 min-w-0 font-black text-white truncate">{e.nom}</span>
              <span className="text-sm tabular-nums text-white font-black w-16 text-right">
                {e.titres} titre{e.titres > 1 ? "s" : ""}
              </span>
              <span className="text-xs tabular-nums text-gray-400 w-20 text-right">
                {e.finales} finale{e.finales > 1 ? "s" : ""}
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}

const COLONNES = [
  ["matchs", "MJ"],
  ["points", "PTS"],
  ["rebonds", "REB"],
  ["passes", "PD"],
  ["contres", "CT"],
];

function StatsCumulees({ joueurs }) {
  const [tous, setTous] = useState(false);
  if (joueurs.length === 0) return null;
  const affiches = tous ? joueurs : joueurs.slice(0, 15);
  return (
    <section>
      <h2 className={titreSection}>Stats cumulées</h2>
      <div className="glass-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
              <th className="text-left px-4 py-3">Joueur</th>
              <th className="px-2 py-3 text-right">Éd.</th>
              {COLONNES.map(([cle, libelle]) => (
                <th key={cle} className="px-2 py-3 text-right">
                  {libelle}
                </th>
              ))}
              <th className="px-4 py-3 text-right">PTS/M</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {affiches.map((j) => (
              <tr key={j.athlete}>
                <td className="px-4 py-2.5 max-w-[12rem]">
                  <Link to={`/athlete/${j.athlete}`} className="font-bold text-white hover:text-primary-orange truncate block">
                    {j.nom}
                    {j.titres > 0 && <span className="ml-2 text-[10px] text-primary-orange">{"★".repeat(j.titres)}</span>}
                  </Link>
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-gray-400">{j.editions}</td>
                {COLONNES.map(([cle]) => (
                  <td key={cle} className="px-2 py-2.5 text-right tabular-nums text-gray-300">
                    {j[cle]}
                  </td>
                ))}
                <td className="px-4 py-2.5 text-right tabular-nums font-black text-white">{j.moyennes.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {joueurs.length > 15 && (
        <button
          type="button"
          onClick={() => setTous(!tous)}
          className="mt-3 text-xs font-black uppercase tracking-widest text-primary-orange hover:underline"
        >
          {tous ? "Réduire" : `Voir les ${joueurs.length} joueurs`}
        </button>
      )}
    </section>
  );
}

// Organisateur : renommer, ranger une ancienne édition, supprimer la compétition (les tournois restent)
function Gestion({ page, recharger }) {
  const navigate = useNavigate();
  const { erreur, confirmer } = useRetours();
  const [nom, setNom] = useState(page.nom);
  const [ajout, setAjout] = useState("");
  const [libelle, setLibelle] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const agir = async (action) => {
    setEnvoi(true);
    try {
      await action();
    } catch (error) {
      erreur(messageErreur(error, "Action impossible."));
    } finally {
      setEnvoi(false);
    }
  };

  const renommer = (e) => {
    e.preventDefault();
    agir(async () => {
      const { data } = await updateCompetition(page.slug, { nom });
      if (data.slug !== page.slug) navigate(`/competition/${data.slug}`, { replace: true });
      else recharger();
    });
  };

  const ajouter = (e) => {
    e.preventDefault();
    agir(async () => {
      await updateTournoi(ajout, { competition: page.id, edition: libelle });
      setAjout("");
      setLibelle("");
      recharger();
    });
  };

  const supprimer = async () => {
    const ok = await confirmer({
      message: `Supprimer la compétition ${page.nom} ? Ses tournois restent, ils ne sont plus regroupés.`,
      libelleOk: "Supprimer",
      danger: true,
    });
    if (ok) agir(async () => {
      await deleteCompetition(page.slug);
      navigate("/", { replace: true });
    });
  };

  return (
    <section className="glass-card p-5 space-y-5">
      <h2 className="text-xs font-black uppercase tracking-widest text-gray-400">Gérer la compétition</h2>
      <form onSubmit={renommer} className="flex flex-col sm:flex-row gap-3">
        <label className="flex-1 text-xs font-bold text-gray-400">
          Nom
          <input value={nom} onChange={(e) => setNom(e.target.value)} required maxLength={100} className={`${champ} mt-1`} />
        </label>
        <button
          type="submit"
          disabled={envoi || !nom.trim() || nom.trim() === page.nom}
          className="sm:self-end px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 font-black uppercase text-xs"
        >
          Renommer
        </button>
      </form>

      {page.tournois_ajoutables?.length > 0 && (
        <form onSubmit={ajouter} className="flex flex-col sm:flex-row gap-3">
          <label className="flex-1 text-xs font-bold text-gray-400">
            Ajouter un de tes tournois comme édition
            <select value={ajout} onChange={(e) => setAjout(e.target.value)} required className={`${champ} mt-1`}>
              <option value="">Choisir un tournoi</option>
              {page.tournois_ajoutables.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.nom} ({new Date(t.date_debut).getFullYear()})
                </option>
              ))}
            </select>
          </label>
          <label className="sm:w-32 text-xs font-bold text-gray-400">
            Édition
            <input
              value={libelle}
              onChange={(e) => setLibelle(e.target.value)}
              maxLength={50}
              placeholder="2025"
              className={`${champ} mt-1`}
            />
          </label>
          <button
            type="submit"
            disabled={envoi || !ajout}
            className="sm:self-end px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 font-black uppercase text-xs"
          >
            Ajouter
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={supprimer}
        disabled={envoi}
        className="text-xs font-black uppercase tracking-widest text-red-400 hover:underline disabled:opacity-40"
      >
        Supprimer la compétition
      </button>
    </section>
  );
}

export default function PageCompetition() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [introuvable, setIntrouvable] = useState(false);

  const recharger = useCallback(() => {
    getCompetition(slug)
      .then(({ data }) => setPage(data))
      .catch(() => setIntrouvable(true));
  }, [slug]);

  useEffect(() => {
    setPage(null);
    setIntrouvable(false);
    recharger();
  }, [recharger]);

  if (introuvable) {
    return (
      <div className="glass-card p-8 text-center max-w-lg mx-auto">
        <p className="text-gray-300 font-bold">Compétition introuvable.</p>
        <Link to="/" className="text-primary-orange mt-4 inline-block font-bold underline">
          Retour à la liste
        </Link>
      </div>
    );
  }
  if (!page) return <p className="text-center text-gray-400 py-20">Chargement…</p>;

  const titres = page.editions.filter((e) => e.champion).length;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      <header>
        <Link to="/" className="text-gray-400 hover:text-white mb-4 inline-block font-bold text-xs uppercase tracking-widest">
          ← Retour aux championnats
        </Link>
        <h1 className="text-4xl sm:text-5xl font-black italic tracking-tighter text-white uppercase break-words">
          {page.nom}
        </h1>
        <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">
          {page.editions.length} édition{page.editions.length > 1 ? "s" : ""}
          {titres > 0 && ` · ${titres} terminée${titres > 1 ? "s" : ""} avec un champion`}
        </p>
      </header>

      <section>
        <h2 className={titreSection}>Éditions</h2>
        <div className="space-y-3">
          {page.editions.map((e) => (
            <LigneEdition key={e.slug} edition={e} />
          ))}
        </div>
      </section>

      <Palmares equipes={page.palmares} />
      <StatsCumulees joueurs={page.joueurs} />
      {page.peut_modifier && page.tournois_ajoutables && <Gestion key={page.nom} page={page} recharger={recharger} />}
    </div>
  );
}
