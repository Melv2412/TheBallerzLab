import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { messageErreur, nouvelleEdition } from "../../api";
import { anSuivant, libelleAnnees, nomCompetition, nomSuivant } from "./editions";

const champ =
  "w-full rounded-xl px-4 py-3 bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-primary-orange";
const etiquette = "block text-xs font-bold text-gray-400";

// Crée l'édition suivante d'un tournoi : même règlement, mêmes phases, et au choix mêmes équipes et effectifs
export function ModalNouvelleEdition({ tournoi, onFermer }) {
  const navigate = useNavigate();
  const nomPropose = nomSuivant(tournoi.nom, tournoi.date_debut);
  const [donnees, setDonnees] = useState({
    nom: nomPropose,
    edition: libelleAnnees(nomPropose),
    // Mêmes dates, un an plus tard ; modifiables
    date_debut: anSuivant(tournoi.date_debut),
    date_fin: anSuivant(tournoi.date_fin),
    copier_equipes: true,
    competition_nom: nomCompetition(tournoi.nom),
  });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const changer = (cle) => (e) =>
    setDonnees({ ...donnees, [cle]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const creer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    try {
      const { data } = await nouvelleEdition(tournoi.slug, {
        ...donnees,
        ...(tournoi.competition ? { competition_nom: undefined } : {}),
      });
      onFermer();
      navigate(`/tournoi/${data.slug}`);
    } catch (error) {
      setErreur(messageErreur(error, "Création impossible."));
      setEnvoi(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-xl flex items-center justify-center z-[60] p-4">
      <form
        onSubmit={creer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-nouvelle-edition"
        className="bg-[#1a1a1b] border-2 border-primary-orange/30 rounded-3xl p-6 sm:p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4"
      >
        <h2 id="titre-nouvelle-edition" className="text-2xl font-black italic uppercase text-white">
          Nouvelle édition
        </h2>
        <p className="text-sm text-gray-300">
          Reprend le règlement, les phases finales et la carte de {tournoi.nom}. Les matchs ne sont pas copiés.
        </p>

        <label className={etiquette}>
          Nom du tournoi
          <input value={donnees.nom} onChange={changer("nom")} required maxLength={200} autoFocus className={`${champ} mt-1`} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={etiquette}>
            Début
            <input type="date" value={donnees.date_debut} onChange={changer("date_debut")} required className={`${champ} mt-1`} />
          </label>
          <label className={etiquette}>
            Fin
            <input
              type="date"
              value={donnees.date_fin}
              onChange={changer("date_fin")}
              min={donnees.date_debut || undefined}
              required
              className={`${champ} mt-1`}
            />
          </label>
        </div>
        <label className={etiquette}>
          Édition (facultatif)
          <input
            value={donnees.edition}
            onChange={changer("edition")}
            maxLength={50}
            placeholder="2027, Saison 3…"
            className={`${champ} mt-1`}
          />
        </label>
        {!tournoi.competition && (
          <label className={etiquette}>
            Nom de la compétition qui regroupe les éditions
            <input
              value={donnees.competition_nom}
              onChange={changer("competition_nom")}
              required
              maxLength={100}
              className={`${champ} mt-1`}
            />
          </label>
        )}
        <label className="flex items-start gap-3 text-sm text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={donnees.copier_equipes}
            onChange={changer("copier_equipes")}
            className="mt-1 accent-[#ff6b00]"
          />
          <span>Reprendre les équipes et leurs effectifs (mêmes joueurs, numéros, logos et photos)</span>
        </label>

        {erreur && <p className="text-sm text-red-400 font-bold">{erreur}</p>}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onFermer}
            className="bg-white/10 text-white flex-1 py-4 rounded-xl font-black uppercase tracking-widest text-xs"
          >
            Annuler
          </button>
          <button type="submit" disabled={envoi} className="btn-basketball flex-1 py-4 disabled:opacity-50">
            {envoi ? "Création..." : "Créer"}
          </button>
        </div>
      </form>
    </div>
  );
}
