from types import SimpleNamespace

from django.test import SimpleTestCase

from tournois.services import mvp_du_match


def stat(nom, points=0, passes=0, rebonds=0, contres=0, fautes=0, equipe_id=1):
    joueur = SimpleNamespace(
        prenom='P', nom=nom, numero_maillot=1, equipe=SimpleNamespace(nom='E'), equipe_id=equipe_id,
        athlete_id=None, athlete=None, photo=None,
    )
    return SimpleNamespace(joueur=joueur, points=points, passes=passes, rebonds=rebonds, contres=contres, fautes=fautes)


def match(statut, score_domicile, score_exterieur):
    return SimpleNamespace(
        statut=statut, score_domicile=score_domicile, score_exterieur=score_exterieur,
        equipe_domicile_id=1, equipe_exterieur_id=2,
    )


class MvpDuMatchTests(SimpleTestCase):
    def test_meilleure_evaluation(self):
        mvp = mvp_du_match([stat('A', points=10), stat('B', points=8, passes=4), stat('C', points=20, fautes=5)])
        self.assertEqual((mvp['nom'], mvp['evaluation']), ('P C', 15))

    def test_egalite_premier_joueur_garde(self):
        self.assertEqual(mvp_du_match([stat('A', points=4), stat('B', rebonds=4)])['nom'], 'P A')

    def test_aucune_evaluation_positive(self):
        self.assertIsNone(mvp_du_match([stat('A'), stat('B', fautes=2)]))
        self.assertIsNone(mvp_du_match([]))

    def test_match_termine_mvp_dans_equipe_gagnante(self):
        stats = [stat('A', points=30, equipe_id=1), stat('B', points=10, equipe_id=2)]
        # En cours : meilleur du match, quelle que soit l'équipe
        self.assertEqual(mvp_du_match(stats, match('en_cours', 30, 40))['nom'], 'P A')
        # Terminé, l'extérieur gagne : on cherche le MVP dans l'équipe gagnante
        self.assertEqual(mvp_du_match(stats, match('termine', 30, 40))['nom'], 'P B')
        # Terminé, le domicile gagne : le meilleur du match est déjà dans l'équipe gagnante
        self.assertEqual(mvp_du_match(stats, match('termine', 40, 30))['nom'], 'P A')
        # Égalité : pas d'équipe gagnante, meilleur du match
        self.assertEqual(mvp_du_match(stats, match('termine', 30, 30))['nom'], 'P A')
