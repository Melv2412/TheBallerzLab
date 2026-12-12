// Logique pure du tableau de marque (sans React) : facile à relire et à tester.

// Le serveur renvoie l'état du chrono au moment de la réponse ; on décompte localement depuis sa réception.
// Une seule requête par démarrage / pause au lieu d'une par seconde.
export const calculerChrono = (match, maintenant) => {
  const ecoule = match.chrono_en_cours ? Math.max(0, (maintenant - match._recuA) / 1000) : 0;
  const temps = Math.max(0, match.temps_restant_secondes - ecoule);
  const shotActif = match.shot_clock_secondes > 0;
  const shot = shotActif ? Math.max(0, match.shot_clock_secondes - ecoule) : match.shot_clock_secondes;
  return {
    // Arrondi supérieur : 9.4 s restantes s'affichent 10, comme sur un vrai tableau
    temps: Math.ceil(temps),
    shot: Math.ceil(shot),
    // Fin de période ou violation des 24 s : le serveur a déjà arrêté le chrono, il faut recharger
    aZero: match.chrono_en_cours && (temps === 0 || (shotActif && shot === 0)),
  };
};

export const avecHeureReception = (data) => ({ ...data, _recuA: Date.now() });

export const formaterTemps = (secondes) => {
  const minutes = Math.floor(secondes / 60);
  const reste = secondes % 60;
  return `${minutes}:${reste.toString().padStart(2, "0")}`;
};

// Nom de la période selon le nombre de périodes du règlement
export const nomPeriode = (periode, nbPeriodes = 4) => {
  if (periode > nbPeriodes) return `Prolongation ${periode - nbPeriodes}`;
  if (nbPeriodes === 1) return "Temps réglementaire";
  const nom = nbPeriodes === 2 ? "Mi-temps" : nbPeriodes === 4 ? "Quart" : "Période";
  const ordinal = periode === 1 ? (nom === "Mi-temps" || nom === "Période" ? "1re" : "1er") : `${periode}e`;
  return `${ordinal} ${nom}`;
};

// Évaluation simplifiée (même formule que le serveur)
export const evaluation = (stat) =>
  stat.points + stat.passes + stat.rebonds + stat.contres - stat.fautes;

// Nom de l'équipe qui a gagné un match terminé, null sinon (pas terminé ou égalité)
export const equipeGagnante = (match) => {
  if (!match || match.statut !== "termine" || match.score_domicile === match.score_exterieur) return null;
  return match.score_domicile > match.score_exterieur ? match.equipe_domicile_nom : match.equipe_exterieur_nom;
};

// MVP : meilleure évaluation ; match terminé : cherché dans l'équipe gagnante (même règle que le serveur)
export const meilleurJoueur = (stats, match) => {
  const gagnante = equipeGagnante(match);
  const liste = gagnante ? stats.filter((stat) => stat.equipe_nom === gagnante) : stats;
  return liste.length === 0
    ? null
    : liste.reduce((meilleur, stat) => (evaluation(stat) > evaluation(meilleur) ? stat : meilleur));
};

// Fautes personnelles avant exclusion (0 = jamais exclu)
export const limiteFautes = (match) => match.reglement?.fautes_exclusion ?? 5;

// Temps réglementaire ou prolongation fini avec un vainqueur : le chrono reste à 0
export const finDuTemps = (match, chrono) =>
  chrono.temps === 0 && !match.chrono_en_cours && match.periode_actuelle >= match.reglement.nb_periodes;

// Question à poser avant de terminer un match dont le temps de jeu n'est pas écoulé (null sinon).
// Chrono jamais lancé dans la période (stats saisies sans chrono) : seule la période compte.
export const finAnticipee = (match) => {
  const nb = match.reglement?.nb_periodes ?? 4;
  const temps = match.temps_restant_secondes;
  const chronoEntame = temps > 0 && temps < match.duree_periode_secondes;
  const reste = chronoEntame ? `, ${formaterTemps(Math.ceil(temps))} restantes` : "";
  if (match.periode_actuelle < nb) {
    return `Période en cours : ${nomPeriode(match.periode_actuelle, nb)} sur ${nb}${reste}. Terminer le match quand même ?`;
  }
  if (chronoEntame) return `Il reste ${formaterTemps(Math.ceil(temps))} au chrono. Terminer le match quand même ?`;
  return null;
};

export const estExclu = (stat, match) => {
  const limite = limiteFautes(match);
  return limite > 0 && stat.fautes >= limite;
};
