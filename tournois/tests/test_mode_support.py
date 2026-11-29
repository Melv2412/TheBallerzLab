from datetime import timedelta

from django.contrib.auth.models import User
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from tournois.models import Equipe, ModificationSupport, Tournoi

MOT_DE_PASSE = 'motdepasse-solide-42'


class ModeSupportTests(APITestCase):
    """Un superuser en mode support modifie le tournoi d'un autre, et chaque modification est tracée."""

    def setUp(self):
        cache.clear()
        self.orga = User.objects.create_user('orga', password=MOT_DE_PASSE)
        self.staff = User.objects.create_user('staff', password=MOT_DE_PASSE, is_staff=True)
        self.superuser = User.objects.create_superuser('patron', password=MOT_DE_PASSE)
        aujourd_hui = timezone.localdate()
        self.tournoi = Tournoi.objects.create(
            nom='Coupe', organisateur=self.orga, date_debut=aujourd_hui, date_fin=aujourd_hui + timedelta(days=30),
        )
        self.url = f'/api/tournois/{self.tournoi.slug}/'

    def connecter(self, user, support=False):
        """Vraie connexion par jeton : force_authenticate contournerait la lecture de l'en-tête."""
        en_tetes = {'HTTP_AUTHORIZATION': f'Bearer {RefreshToken.for_user(user).access_token}'}
        if support:
            en_tetes['HTTP_X_MODE_SUPPORT'] = '1'
        self.client.credentials(**en_tetes)

    def renommer(self, nom='Coupe support'):
        return self.client.patch(self.url, {'nom': nom}, format='json')

    def test_sans_mode_support_le_superuser_ne_modifie_pas(self):
        self.connecter(self.superuser)
        self.assertEqual(self.renommer().status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(ModificationSupport.objects.exists())

    def test_mode_support_modifie_et_trace(self):
        self.connecter(self.superuser, support=True)
        self.assertEqual(self.renommer().status_code, status.HTTP_200_OK)
        self.tournoi.refresh_from_db()
        self.assertEqual(self.tournoi.nom, 'Coupe support')
        trace = ModificationSupport.objects.get()
        self.assertEqual(trace.auteur, self.superuser)
        self.assertEqual(trace.auteur_nom, 'patron')
        self.assertEqual(trace.tournoi, self.tournoi)
        self.assertEqual(trace.methode, 'PATCH')
        self.assertEqual(trace.chemin, self.url)
        self.assertEqual(trace.statut, 200)

    def test_staff_non_superuser_ne_peut_pas_activer_le_mode(self):
        self.connecter(self.staff, support=True)
        self.assertEqual(self.renommer().status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(ModificationSupport.objects.exists())

    def test_lecture_et_echec_ne_sont_pas_traces(self):
        self.connecter(self.superuser, support=True)
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_200_OK)
        self.assertEqual(self.renommer(nom='').status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(ModificationSupport.objects.exists())

    def test_son_propre_tournoi_n_est_pas_trace(self):
        self.tournoi.organisateur = self.superuser
        self.tournoi.save(update_fields=['organisateur'])
        self.connecter(self.superuser, support=True)
        self.assertEqual(self.renommer().status_code, status.HTTP_200_OK)
        self.assertFalse(ModificationSupport.objects.exists())

    def test_creation_dans_le_tournoi_d_un_autre(self):
        self.connecter(self.superuser, support=True)
        reponse = self.client.post('/api/equipes/', {'nom': 'Lions', 'tournoi': self.tournoi.id}, format='json')
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED, reponse.data)
        self.assertTrue(Equipe.objects.filter(nom='Lions', tournoi=self.tournoi).exists())
        self.assertEqual(ModificationSupport.objects.get().methode, 'POST')

    def test_suppression_garde_le_nom_du_tournoi(self):
        self.connecter(self.superuser, support=True)
        reponse = self.client.delete(self.url, {'confirmation': 'Coupe'}, format='json')
        self.assertLess(reponse.status_code, 300, getattr(reponse, 'data', None))
        trace = ModificationSupport.objects.get()
        self.assertEqual(trace.tournoi_nom, 'Coupe')
        self.assertEqual(trace.methode, 'DELETE')

    def test_tournoi_cloture_reste_bloque(self):
        Tournoi.objects.filter(pk=self.tournoi.pk).update(cloture_le=timezone.now())
        self.connecter(self.superuser, support=True)
        self.assertGreaterEqual(self.renommer().status_code, 400)
        self.assertFalse(ModificationSupport.objects.exists())

    def test_profil_indique_le_superuser(self):
        self.connecter(self.superuser)
        self.assertTrue(self.client.get('/api/users/me/').data['is_superuser'])
        self.connecter(self.staff)
        self.assertFalse(self.client.get('/api/users/me/').data['is_superuser'])
