// Mode support : un superuser modifie les tournois des autres organisateurs (voir tournois/support.py).
// Gardé pour l'onglet seulement : fermer l'onglet le désactive, pour ne pas l'oublier allumé.
const CLE = 'mode_support'
export const EVENEMENT = 'support:change'

export const modeSupportActif = () => {
  try {
    return sessionStorage.getItem(CLE) === '1'
  } catch {
    return false
  }
}

export const changerModeSupport = (actif) => {
  try {
    if (actif) sessionStorage.setItem(CLE, '1')
    else sessionStorage.removeItem(CLE)
  } catch {
    // stockage indisponible : le mode reste éteint
  }
  window.dispatchEvent(new Event(EVENEMENT))
}
