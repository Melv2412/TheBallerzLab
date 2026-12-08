// Libellé d'une édition : son libellé (« 2027 ») s'il existe, sinon le nom du tournoi
export const libelleEdition = (edition) => edition.edition || edition.nom

export const STATUTS = {
  a_venir: { libelle: 'À venir', couleur: 'text-blue-300' },
  en_cours: { libelle: 'En cours', couleur: 'text-primary-orange' },
  termine: { libelle: 'Terminé, pas de finale jouée', couleur: 'text-gray-500' },
}

const ANNEE = /\b(?:19|20)\d{2}\b/g

// Nom proposé pour la nouvelle édition : chaque année du nom + 1 (« 2025-2026 » devient « 2026-2027 »)
export const nomSuivant = (nom) =>
  nom.match(ANNEE) ? nom.replace(ANNEE, (annee) => String(Number(annee) + 1)) : ''

// Libellé proposé : les années du nom (« 2027 », « 2026-2027 »)
export const libelleAnnees = (nom) => (nom.match(ANNEE) ?? []).join('-')

// Nom de compétition proposé : le nom du tournoi sans ses années (« Interpromo 2026 » donne « Interpromo »)
export const nomCompetition = (nom) =>
  nom.replace(ANNEE, '').replace(/[\s\-/]+$/, '').replace(/\s{2,}/g, ' ').trim() || nom
