// Même règle que le serveur (tournois/views.py, peut_modifier) : l'organisateur du tournoi,
// ou le staff pour un tournoi sans organisateur. Le serveur vérifie de toute façon chaque requête.
// Mode support (superuser qui l'a activé, voir support.js) : tous les tournois, comme leur organisateur.
// Réglages réservés à l'organisateur lui-même : le staff n'est pas concerné, sauf en mode support
export const estOrganisateur = (user, organisateurId) =>
  Boolean(user?.id) && ((organisateurId != null && organisateurId === user.id) || Boolean(user.mode_support))

// Co-organisateurs : les comptes à qui l'organisateur a confié la gestion du tournoi
export const peutModifier = (user, organisateurId, coOrganisateurs = []) => {
  if (!user?.id) return false
  if (user.mode_support) return true
  if (coOrganisateurs?.includes(user.id)) return true
  if (organisateurId == null) return Boolean(user.is_staff)
  return organisateurId === user.id
}

// Un tournoi clôturé est en lecture seule, même pour son organisateur
export const peutEditer = (user, organisateurId, clotureLe, coOrganisateurs) =>
  !clotureLe && peutModifier(user, organisateurId, coOrganisateurs)
