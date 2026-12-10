// Libellé d'une édition : son libellé (« 2027 ») s'il existe, sinon le nom du tournoi
export const libelleEdition = (edition) => edition.edition || edition.nom

export const STATUTS = {
  a_venir: { libelle: 'À venir', couleur: 'text-blue-300' },
  en_cours: { libelle: 'En cours', couleur: 'text-primary-orange' },
  termine: { libelle: 'Terminé, pas de finale jouée', couleur: 'text-gray-500' },
}

const ANNEE = /\b(?:19|20)\d{2}\b/g

// Date « AAAA-MM-JJ » un an plus tard (le 29 février devient le 28) ; vide si pas de date
export const anSuivant = (date) => {
  if (!date) return ''
  const [annee, mois, jour] = date.split('-')
  return `${Number(annee) + 1}-${mois}-${mois === '02' && jour === '29' ? '28' : jour}`
}

// Nom proposé pour la nouvelle édition : chaque année du nom + 1 (« 2025-2026 » devient « 2026-2027 ») ;
// sans année dans le nom, celle qui suit le début du tournoi (« Test Mobile » commencé en 2026 donne « Test Mobile 2027 »)
export const nomSuivant = (nom, dateDebut) => {
  if (nom.match(ANNEE)) return nom.replace(ANNEE, (annee) => String(Number(annee) + 1))
  return dateDebut ? `${nom.trim()} ${anSuivant(dateDebut).slice(0, 4)}` : ''
}

// Libellé proposé : les années du nom (« 2027 », « 2026-2027 »)
export const libelleAnnees = (nom) => (nom.match(ANNEE) ?? []).join('-')

// Nom de compétition proposé : le nom du tournoi sans ses années (« Interpromo 2026 » donne « Interpromo »)
export const nomCompetition = (nom) =>
  nom.replace(ANNEE, '').replace(/[\s\-/]+$/, '').replace(/\s{2,}/g, ' ').trim() || nom
