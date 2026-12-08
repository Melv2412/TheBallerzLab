import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { messageErreur, supprimerCompte } from "../../api";
import { useAuth } from "../../AuthContext";
import { ChampMotDePasse } from "../ChampMotDePasse";

const CONSEQUENCES = {
  organisateur: "Tes tournois restent en ligne, sans organisateur : l'équipe THE LAB pourra les reprendre.",
  joueur:
    "Ton email, ta photo et ton nom sont retirés. Tes stats restent dans les matchs joués, sous le nom « Joueur anonyme ».",
};

// « Mon compte » : liens légaux et suppression du compte (mot de passe demandé)
export default function MonCompte() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ouvert, setOuvert] = useState(false);
  const [password, setPassword] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  if (!user) return <Navigate to="/login" replace />;

  const supprimer = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur("");
    try {
      await supprimerCompte(password);
      logout();
      navigate("/", { replace: true });
    } catch (error) {
      setErreur(messageErreur(error));
      setEnvoi(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      <header className="glass-card p-6">
        <h1 className="text-2xl font-black uppercase tracking-tight truncate">{user.username}</h1>
        <p className="text-xs text-gray-400 font-bold">Mon compte</p>
      </header>

      <section className="glass-card p-6 space-y-2 text-sm">
        <h2 className="font-black">Documents</h2>
        <p className="text-gray-300">
          <Link to="/cgu" className="text-primary-orange hover:underline">
            Conditions d'utilisation
          </Link>
          {" · "}
          <Link to="/confidentialite" className="text-primary-orange hover:underline">
            Politique de confidentialité
          </Link>
        </p>
      </section>

      <section className="glass-card p-6 space-y-4 border border-red-500/20">
        <h2 className="font-black text-red-400">Supprimer mon compte</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
          <li>{CONSEQUENCES.joueur}</li>
          <li>{CONSEQUENCES.organisateur}</li>
          <li>C'est définitif : le compte ne peut pas être récupéré.</li>
        </ul>
        {user.is_superuser ? (
          <p className="text-xs text-gray-400">Un compte administrateur se supprime depuis l'administration.</p>
        ) : !ouvert ? (
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className="text-xs font-black uppercase tracking-widest text-red-400 border border-red-500/40 rounded-xl px-4 py-2 hover:bg-red-500/10"
          >
            Supprimer mon compte
          </button>
        ) : (
          <form onSubmit={supprimer} className="space-y-3">
            <label className="block text-xs font-bold text-gray-400">
              Retape ton mot de passe pour confirmer
              <ChampMotDePasse
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                autoFocus
                classeOeil="text-gray-500 hover:text-white"
                className="mt-2 w-full rounded-xl px-4 py-3 bg-white/5 border border-white/10 text-white focus:outline-none focus:border-red-400"
              />
            </label>
            {erreur && <p className="text-xs text-red-400">{erreur}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setOuvert(false);
                  setPassword("");
                  setErreur("");
                }}
                className="flex-1 bg-white/5 border border-white/10 hover:bg-white/10 py-3 rounded-xl font-black uppercase text-xs"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={envoi || !password}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 py-3 rounded-xl font-black uppercase text-xs text-white"
              >
                {envoi ? "Suppression…" : "Supprimer définitivement"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
