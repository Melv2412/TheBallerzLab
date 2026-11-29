// Données affichées sur la carte joueur du profil (face photo et face stats carrière)

// Totaux tous formats confondus pour la face photo (titres, MVP)
export function palmares(formats = []) {
  return formats.reduce((total, bloc) => ({ titres: total.titres + bloc.titres, mvp: total.mvp + bloc.mvp }), { titres: 0, mvp: 0 });
}

export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// Moyenne au format français : 26,2
export const moyenne = (valeur) => Number(valeur || 0).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
