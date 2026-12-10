from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from tournois.models import Equipe, ModificationSupport, Tournoi

from .test_api import BaseAPITestCase


class CoOrganisateursTests(BaseAPITestCase):
    """L'organisateur délègue la gestion de son tournoi ; supprimer, clôturer et déléguer lui restent réservés."""

    def setUp(self):
        super().setUp()
        self.aide = User.objects.create_user('aide', password='motdepasse-solide-42')
        self.url = f'/api/tournois/{self.tournoi.slug}/co_organisateurs/'

    def connecter(self, user):
        # Vraie connexion par jeton : le middleware de trace lit request.user
        self.client.force_authenticate(None)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {RefreshToken.for_user(user).access_token}')

    def ajouter_aide(self):
        self.connecter(self.orga)
        return self.client.post(self.url, {'username': 'AIDE'}, format='json')

    def test_ajout_par_l_organisateur(self):
        reponse = self.ajouter_aide()
        self.assertEqual(reponse.status_code, status.HTTP_200_OK, reponse.data)
        self.assertEqual(reponse.data['co_organisateurs'], [{'id': self.aide.id, 'username': 'aide'}])
        self.assertEqual(self.client.post(self.url, {'username': 'aide'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(self.url, {'username': 'orga'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(self.url, {'username': 'personne'}, format='json').status_code, 400)

    def test_le_co_organisateur_gere_le_tournoi_et_c_est_trace(self):
        self.ajouter_aide()
        self.connecter(self.aide)
        reponse = self.client.post('/api/equipes/', {'nom': 'Renfort', 'tournoi': self.tournoi.id})
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED, reponse.data)
        reponse = self.client.patch(f'/api/tournois/{self.tournoi.slug}/', {'nom': 'Renommé'}, format='json')
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(
            list(ModificationSupport.objects.values_list('motif', 'auteur_nom', 'methode')),
            [('co_organisateur', 'aide', 'PATCH'), ('co_organisateur', 'aide', 'POST')],
        )
        # L'organisateur voit le résumé : une ligne par personne et par jour
        self.connecter(self.orga)
        journal = self.client.get(self.url).data['journal']
        self.assertEqual([(j['auteur'], j['modifications']) for j in journal], [('aide', 2)])

    def test_actions_reservees_a_l_organisateur(self):
        self.ajouter_aide()
        self.connecter(self.aide)
        base = f'/api/tournois/{self.tournoi.slug}/'
        self.assertEqual(self.client.post(f'{base}cloturer/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.delete(base, {'confirmation': self.tournoi.nom}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(f'{base}apercu_suppression/').status_code, status.HTTP_403_FORBIDDEN)
        reponse = self.client.post(f'{base}nouvelle_edition/', {'nom': 'X', 'date_debut': '2027-01-01'}, format='json')
        self.assertEqual(reponse.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.post(self.url, {'username': 'intrus'}, format='json').status_code, 403)
        # Il voit la liste, sans le journal
        reponse = self.client.get(self.url)
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertNotIn('journal', reponse.data)
        self.assertFalse(Tournoi.objects.get(pk=self.tournoi.pk).cloture_le)

    def test_se_retirer_soi_meme_mais_pas_les_autres(self):
        self.ajouter_aide()
        self.client.post(self.url, {'username': 'intrus'}, format='json')
        self.connecter(self.aide)
        self.assertEqual(self.client.delete(self.url, {'id': self.intrus.id}, format='json').status_code, 403)
        self.assertEqual(self.client.delete(self.url, {'id': self.aide.id}, format='json').status_code, 204)
        self.assertEqual(list(self.tournoi.co_organisateurs.all()), [self.intrus])
        self.assertEqual(self.client.post('/api/equipes/', {'nom': 'Renfort', 'tournoi': self.tournoi.id}).status_code, 403)

    def test_l_organisateur_retire_un_co_organisateur(self):
        self.ajouter_aide()
        reponse = self.client.delete(self.url, {'id': self.aide.id}, format='json')
        self.assertEqual(reponse.data['co_organisateurs'], [])

    def test_tournoi_prive_visible_par_le_co_organisateur_sans_doublon(self):
        Tournoi.objects.filter(pk=self.tournoi.pk).update(prive=True)
        self.ajouter_aide()
        self.client.post(self.url, {'username': 'intrus'}, format='json')
        self.connecter(self.aide)
        self.assertEqual(self.client.get(f'/api/tournois/{self.tournoi.slug}/').status_code, status.HTTP_200_OK)
        slugs = [t['slug'] for t in self.client.get('/api/tournois/').data['results']]
        self.assertEqual(slugs.count(self.tournoi.slug), 1)

    def test_lien_d_inscription_montre_au_co_organisateur(self):
        Tournoi.objects.filter(pk=self.tournoi.pk).update(code_inscription='secret123')
        self.ajouter_aide()
        self.connecter(self.aide)
        donnees = self.client.get(f'/api/tournois/{self.tournoi.slug}/').data
        self.assertEqual(donnees['code_inscription'], 'secret123')
        self.assertEqual(donnees['co_organisateurs'], [self.aide.id])

    def test_liste_des_co_organisateurs_cachee_au_public(self):
        self.ajouter_aide()
        urls = (f'/api/tournois/{self.tournoi.slug}/', f'/api/matchs/{self.match.id}/')
        for url in urls:
            self.assertEqual(self.client.get(url).data['co_organisateurs'], [self.aide.id], url)
        self.connecter(self.intrus)
        for url in urls:
            self.assertEqual(self.client.get(url).data['co_organisateurs'], [], url)
        self.client.credentials()
        for url in urls:
            self.assertEqual(self.client.get(url).data['co_organisateurs'], [], url)

    def test_maximum(self):
        self.connecter(self.orga)
        for i in range(5):
            User.objects.create_user(f'u{i}')
            self.assertEqual(self.client.post(self.url, {'username': f'u{i}'}, format='json').status_code, 200)
        self.assertEqual(self.client.post(self.url, {'username': 'aide'}, format='json').status_code, 400)

    def test_tournoi_cloture_reste_en_lecture_seule(self):
        self.ajouter_aide()
        Tournoi.objects.filter(pk=self.tournoi.pk).update(cloture_le=timezone.now())
        self.connecter(self.aide)
        self.assertEqual(self.client.post('/api/equipes/', {'nom': 'Renfort', 'tournoi': self.tournoi.id}).status_code, 400)
        self.assertFalse(Equipe.objects.filter(nom='Renfort').exists())
