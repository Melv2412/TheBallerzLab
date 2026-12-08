import { describe, expect, it } from 'vitest'
import { libelleAnnees, libelleEdition, nomCompetition, nomSuivant } from './editions'

describe('editions', () => {
  it('libellé : édition sinon nom', () => {
    expect(libelleEdition({ nom: 'Coupe 2026', edition: '' })).toBe('Coupe 2026')
    expect(libelleEdition({ nom: 'Coupe', edition: '2026' })).toBe('2026')
  })
  it('nom suivant : dernière année + 1', () => {
    expect(nomSuivant('Interpromo 2026')).toBe('Interpromo 2027')
    expect(nomSuivant('Coupe 2025-2026')).toBe('Coupe 2026-2027')
    expect(nomSuivant('Interpromo')).toBe('')
  })
})

describe('propositions', () => {
  it('libellé et compétition tirés du nom', () => {
    expect(libelleAnnees('Coupe 2026-2027')).toBe('2026-2027')
    expect(libelleAnnees('Coupe')).toBe('')
    expect(nomCompetition('Interpromo 2026')).toBe('Interpromo')
    expect(nomCompetition('Coupe 2025-2026')).toBe('Coupe')
    expect(nomCompetition('2026')).toBe('2026')
  })
})
