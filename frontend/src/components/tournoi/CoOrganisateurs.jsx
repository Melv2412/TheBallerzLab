import React, { useCallback, useEffect, useState } from "react";
import { ajouterCoOrganisateur, getCoOrganisateurs, messageErreur, retirerCoOrganisateur } from "../../api";
import { useAuth } from "../../AuthContext";
import { useRetours } from "../retours/contexte";

const jourLisible = (jour) =>
  new Date(`${jour}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

// Comptes à qui l'organisateur confie la gestion du tournoi en son absence.
// Ils gèrent matchs, équipes, joueurs et réglages ; supprimer, clôturer, nouvelle édition et cette liste restent à l'organisateur.
export function CoOrganisateurs({ tournoi, estProprietaire, recharger }) {
  const { user } = useAuth();
  const retours = useRetours();
  const [donnees, setDonnees] = useState(null);
  const [pseudo, setPseudo] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    try {
      const { data } = await getCoOrganisateurs(tournoi.slug);
      setDonnees(data);
    } catch (err) {
      retours.erreur(messageErreur(err, "Impossible de charger les co-organisateurs"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tournoi.slug]);

  useEffect(() => {
    charger();
  }, [charger]);

  const ajouter = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      const { data } = await ajouterCoOrganisateur(tournoi.slug, pseudo.trim());
      setDonnees(data);
      setPseudo("");
      retours.succes("Co-organisateur ajouté.");
    } catch (err) {
      retours.erreur(messageErreur(err, "Ajout impossible"));
    } finally {
      setEnvoi(false);
    }
  };

  const retirer = async (compte) => {
    const soiMeme = compte.id === user?.id;
    const ok = await retours.confirmer({
      titre: soiMeme ? "Te retirer ?" : `Retirer ${compte.username} ?`,
      message: soiMeme
        ? "Tu ne pourras plus gérer ce tournoi, sauf si l'organisateur t'ajoute à nouveau."
        : "Ce compte ne pourra plus gérer le tournoi.",
      libelleOk: "Retirer",
    });
    if (!ok) return;
    try {
      const { data, status } = await retirerCoOrganisateur(tournoi.slug, compte.id);
      if (status === 204) {
        retours.succes("Tu n'es plus co-organisateur de ce tournoi.");
        recharger?.();
        return;
      }
      setDonnees(data);
    } catch (err) {
      retours.erreur(messageErreur(err, "Retrait impossible"));
    }
  };

  const liste = donnees?.co_organisateurs ?? [];
  const complet = donnees && liste.length >= donnees.maximum;

  return (
    <div className="border-b border-white/5 pb-6">
      <h3 className="text-lg font-black uppercase text-primary-orange mb-2 tracking-wider">Co-organisateurs</h3>
      <p className="text-xs text-gray-500 mb-6 italic">
        * Ils gèrent le tournoi comme toi : matchs, stats en direct, équipes, joueurs et réglages. Supprimer, clôturer,
        créer une nouvelle édition et choisir les co-organisateurs restent réservés à l'organisateur.
      </p>

      {donnees === null ? (
        <p className="text-sm text-gray-500">Chargement…</p>
      ) : (
        <ul className="space-y-2 mb-4">
          {liste.length === 0 && <li className="text-sm text-gray-500">Aucun co-organisateur pour l'instant.</li>}
          {liste.map((compte) => (
            <li
              key={compte.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3"
            >
              <span className="font-bold text-sm text-white truncate">{compte.username}</span>
              {(estProprietaire || compte.id === user?.id) && (
                <button
                  type="button"
                  onClick={() => retirer(compte)}
                  className="text-xs font-bold text-gray-400 hover:text-red-400 shrink-0"
                >
                  {compte.id === user?.id ? "Me retirer" : "Retirer"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {estProprietaire && donnees && (
        <>
          <form onSubmit={ajouter} className="flex flex-col sm:flex-row gap-3">
            <label className="sr-only" htmlFor="pseudo-co-organisateur">
              Pseudo du compte
            </label>
            <input
              id="pseudo-co-organisateur"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Pseudo du compte"
              maxLength={150}
              disabled={complet}
              className="flex-1 px-5 py-3 glass-input rounded-2xl focus:outline-none disabled:opacity-40"
            />
            <button
              type="submit"
              disabled={envoi || complet || !pseudo.trim()}
              className="btn-basketball text-xs disabled:opacity-50"
            >
              Ajouter
            </button>
          </form>
          <p className="text-xs text-gray-500 mt-2">
            {complet
              ? `Maximum atteint (${donnees.maximum}).`
              : "Le compte doit déjà exister sur le site. Tu peux le retirer à tout moment."}
          </p>

          {donnees.journal?.length > 0 && (
            <div className="mt-6">
              <span className="block text-xs font-black text-gray-400 mb-2 uppercase tracking-widest">
                Modifications des 30 derniers jours
              </span>
              <ul className="text-sm text-gray-300 space-y-1">
                {donnees.journal.map((ligne) => (
                  <li key={`${ligne.auteur}-${ligne.jour}`} className="flex justify-between gap-3">
                    <span>
                      {jourLisible(ligne.jour)} · <span className="font-bold">{ligne.auteur}</span>
                    </span>
                    <span className="text-gray-500 tabular-nums">
                      {ligne.modifications} modification{ligne.modifications > 1 ? "s" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
