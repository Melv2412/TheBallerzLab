from datetime import date

from django.contrib.auth.models import Group
from django.utils import timezone
from rest_framework import status

from tournois.models import Competition, Equipe, Joueur, Match, StatistiqueJoueur, Tournoi
from tournois.organisateurs import GROUPE_ORGANISATEURS

from .test_api import BaseAPITestCase


class EditionsTests(BaseAPITestCase):
    def setUp(self):
        super().setUp()
        self.orga.groups.add(Group.objects.get(name=GROUPE_ORGANISATEURS))
        self.client.force_authenticate(self.orga)
        self.tournoi.reglement = {**self.tournoi.reglement, 'nb_periodes': 1}
        self.tournoi.has_demis = True
        self.tournoi.victoires_requises_finale = 2
        self.tournoi.save()
        Joueur.objects.create(prenom='Paul', nom='Retire', numero_maillot=9, equipe=self.dom, retire=True)

    def nouvelle_edition(self, slug=None, **extra):
        donnees = {
            'nom': 'Interpromo 2027', 'date_debut': '2027-01-01', 'date_fin': '2027-01-02', 'edition': '2027', **extra,
        }
        return self.client.post(f'/api/tournois/{slug or self.tournoi.slug}/nouvelle_edition/', donnees, format='json')

    def jouer_finale(self, tournoi, gagnant, perdant, points=10):
        match = Match.objects.create(
            tournoi=tournoi, equipe_domicile=gagnant, equipe_exterieur=perdant, phase='finale', statut='termine',
            score_domicile=50, score_exterieur=40,
        )
        joueur = gagnant.joueurs.filter(retire=False).first()
        StatistiqueJoueur.objects.create(joueur=joueur, match=match, points=points, presence_confirmee=True)
        return match

    def test_nouvelle_edition_copie_reglement_et_effectifs(self):
        reponse = self.nouvelle_edition(copier_equipes=True)
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED, reponse.data)
        nouveau = Tournoi.objects.get(slug=reponse.data['slug'])
        self.assertEqual(nouveau.reglement['nb_periodes'], 1)
        self.assertTrue(nouveau.has_demis)
        self.assertEqual(nouveau.victoires_requises_finale, 2)
        self.assertEqual(nouveau.edition, '2027')
        self.assertEqual(nouveau.organisateur, self.orga)
        # Le tournoi source devient la première édition d'une compétition à son nom
        self.tournoi.refresh_from_db()
        self.assertEqual(nouveau.competition, self.tournoi.competition)
        self.assertEqual(nouveau.competition.nom, 'Interpromo')
        self.assertEqual(reponse.data['competition_slug'], nouveau.competition.slug)
        # Mêmes équipes, mêmes fiches athlètes et numéros, sans les joueurs retirés ni les matchs
        self.assertEqual(sorted(nouveau.equipes.values_list('nom', flat=True)), ['A', 'B'])
        copie = Joueur.objects.get(equipe__tournoi=nouveau)
        self.assertEqual((copie.athlete_id, copie.numero_maillot), (self.joueur.athlete_id, 4))
        self.assertFalse(nouveau.matchs.exists())

    def test_nouvelle_edition_sans_equipes(self):
        reponse = self.nouvelle_edition(copier_equipes=False)
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertFalse(Equipe.objects.filter(tournoi__slug=reponse.data['slug']).exists())

    def test_possible_depuis_un_tournoi_cloture(self):
        Tournoi.objects.filter(pk=self.tournoi.pk).update(cloture_le=timezone.now())
        self.assertEqual(self.nouvelle_edition().status_code, status.HTTP_201_CREATED)

    def test_reservee_a_l_organisateur(self):
        self.client.force_authenticate(self.intrus)
        self.assertEqual(self.nouvelle_edition().status_code, status.HTTP_403_FORBIDDEN)

    def test_meme_nom_refuse(self):
        reponse = self.nouvelle_edition(nom='interpromo')
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('nom', reponse.data)

    def test_ranger_un_tournoi_cloture_dans_une_competition(self):
        competition = Competition.objects.create(nom='Coupe', organisateur=self.orga)
        Tournoi.objects.filter(pk=self.tournoi.pk).update(cloture_le=timezone.now())
        reponse = self.client.patch(
            f'/api/tournois/{self.tournoi.slug}/', {'competition': competition.id, 'edition': ' 2025 '}, format='json',
        )
        self.assertEqual(reponse.status_code, status.HTTP_200_OK, reponse.data)
        self.assertEqual(reponse.data['edition'], '2025')
        # Les autres réglages restent verrouillés
        reponse = self.client.patch(f'/api/tournois/{self.tournoi.slug}/', {'nom': 'Autre'}, format='json')
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_competition_d_un_autre_organisateur_refusee(self):
        autre = Competition.objects.create(nom='Coupe', organisateur=self.intrus)
        reponse = self.client.patch(f'/api/tournois/{self.tournoi.slug}/', {'competition': autre.id}, format='json')
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_page_competition_palmares_et_stats_cumulees(self):
        self.jouer_finale(self.tournoi, self.dom, self.ext, points=12)
        self.jouer_finale(self.tournoi, self.dom, self.ext, points=3)  # finale en 2 victoires
        slug = self.nouvelle_edition(copier_equipes=True).data['slug']
        nouveau = Tournoi.objects.get(slug=slug)
        dom2, ext2 = nouveau.equipes.get(nom='A'), nouveau.equipes.get(nom='B')
        self.jouer_finale(nouveau, dom2, ext2, points=8)
        self.jouer_finale(nouveau, dom2, ext2, points=5)

        self.client.force_authenticate(None)
        page = self.client.get(f'/api/competitions/{nouveau.competition.slug}/').data
        self.assertEqual([e['slug'] for e in page['editions']], [slug, self.tournoi.slug])
        self.assertEqual(page['editions'][0]['champion']['nom'], 'A')
        self.assertEqual(page['editions'][0]['finaliste']['nom'], 'B')
        self.assertEqual(page['palmares'][0], {**page['palmares'][0], 'nom': 'A', 'titres': 2, 'finales': 2, 'editions': 2})
        jean = page['joueurs'][0]
        self.assertEqual((jean['athlete'], jean['points'], jean['matchs']), (self.joueur.athlete_id, 28, 4))
        self.assertEqual((jean['editions'], jean['titres']), (2, 2))
        self.assertFalse(page['peut_modifier'])
        self.assertNotIn('tournois_ajoutables', page)

    def test_edition_sans_match_pas_comptee_pour_le_joueur(self):
        self.jouer_finale(self.tournoi, self.dom, self.ext, points=12)
        slug = self.nouvelle_edition(copier_equipes=True).data['slug']  # inscrit, mais aucun match joué
        competition = Tournoi.objects.get(slug=slug).competition
        page = self.client.get(f'/api/competitions/{competition.slug}/').data
        self.assertEqual(page['joueurs'][0]['editions'], 1)

    def test_editions_privees_cachees_aux_visiteurs(self):
        slug = self.nouvelle_edition().data['slug']
        competition = Tournoi.objects.get(slug=slug).competition
        Tournoi.objects.filter(competition=competition).update(prive=True)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(f'/api/competitions/{competition.slug}/').status_code, 404)
        self.client.force_authenticate(self.orga)
        page = self.client.get(f'/api/competitions/{competition.slug}/').data
        self.assertEqual(len(page['editions']), 2)
        self.assertTrue(page['peut_modifier'])

    def test_creer_renommer_supprimer_une_competition(self):
        reponse = self.client.post('/api/competitions/', {'nom': 'Coupe d\'hiver'})
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        slug = reponse.data['slug']
        self.assertEqual(self.client.post('/api/competitions/', {'nom': "COUPE D'HIVER"}).status_code, 400)
        self.assertEqual([c['slug'] for c in self.client.get('/api/competitions/').data['results']], [slug])
        Tournoi.objects.filter(pk=self.tournoi.pk).update(competition_id=reponse.data['id'])

        self.client.force_authenticate(self.intrus)
        self.assertEqual(self.client.patch(f'/api/competitions/{slug}/', {'nom': 'X'}).status_code, 403)
        self.client.force_authenticate(self.orga)
        self.assertEqual(self.client.patch(f'/api/competitions/{slug}/', {'nom': 'Coupe'}).status_code, 200)
        self.assertEqual(self.client.delete(f'/api/competitions/{slug}/').status_code, 204)
        self.tournoi.refresh_from_db()
        self.assertIsNone(self.tournoi.competition)  # le tournoi reste

    def test_ancienne_edition_ajoutable(self):
        competition = Competition.objects.create(nom='Coupe', organisateur=self.orga)
        Tournoi.objects.create(
            nom='Coupe 2026', organisateur=self.orga, competition=competition,
            date_debut=date(2026, 6, 1), date_fin=date(2026, 6, 2),
        )
        page = self.client.get(f'/api/competitions/{competition.slug}/').data
        self.assertEqual([t['slug'] for t in page['tournois_ajoutables']], [self.tournoi.slug])
