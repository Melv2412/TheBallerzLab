import shutil
import tempfile

from django.contrib.auth.models import User
from django.core.files.storage import default_storage
from django.test import override_settings
from rest_framework import status
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from tournois import comptes
from tournois.models import AcceptationConditions, Athlete, DemandeEquipe, FichierASupprimer, StatistiqueJoueur, Tournoi

from .test_api import BaseAPITestCase
from .test_comptes import image

MEDIA = tempfile.mkdtemp()


class ConditionsInscriptionTests(BaseAPITestCase):
    donnees = {'username': 'nouveau', 'email': 'nouveau@exemple.fr', 'password': 'motdepasse-solide-42'}

    def test_age_et_conditions_obligatoires(self):
        reponse = self.client.post('/api/users/', self.donnees)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('age_minimum', reponse.data)
        self.assertIn('accepte_conditions', reponse.data)

    def test_cases_non_cochees_refusees(self):
        reponse = self.client.post('/api/users/', {**self.donnees, 'age_minimum': False, 'accepte_conditions': True})
        self.assertIn('15 ans', str(reponse.data['age_minimum']))
        reponse = self.client.post('/api/users/', {**self.donnees, 'age_minimum': True, 'accepte_conditions': False})
        self.assertIn('accepte_conditions', reponse.data)
        self.assertFalse(User.objects.filter(username='nouveau').exists())

    def test_acceptation_enregistree(self):
        reponse = self.client.post('/api/users/', {**self.donnees, 'age_minimum': True, 'accepte_conditions': True})
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        acceptation = AcceptationConditions.objects.get(utilisateur__username='nouveau')
        self.assertEqual(acceptation.version, comptes.VERSION_CONDITIONS)
        self.assertEqual(acceptation.age_minimum, 15)


@override_settings(MEDIA_ROOT=MEDIA)
class SuppressionCompteTests(BaseAPITestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(MEDIA, ignore_errors=True)
        super().tearDownClass()

    def supprimer(self, user, password='motdepasse-solide-42'):
        self.client.force_authenticate(user)
        return self.client.post('/api/users/supprimer_compte/', {'password': password})

    def test_mot_de_passe_requis(self):
        self.assertEqual(self.supprimer(self.orga, 'faux').status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(User.objects.filter(pk=self.orga.pk).exists())

    def test_non_connecte_refuse(self):
        reponse = self.client.post('/api/users/supprimer_compte/', {'password': 'motdepasse-solide-42'})
        self.assertEqual(reponse.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_administrateur_refuse(self):
        admin = User.objects.create_superuser('admin', password='motdepasse-solide-42')
        self.assertEqual(self.supprimer(admin).status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(User.objects.filter(pk=admin.pk).exists())

    def test_organisateur_ses_tournois_restent(self):
        self.assertEqual(self.supprimer(self.orga).status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=self.orga.pk).exists())
        self.assertIsNone(Tournoi.objects.get(pk=self.tournoi.pk).organisateur)

    def test_joueur_anonymise_stats_gardees(self):
        joueur_compte = User.objects.create_user('jean', email='jean@exemple.fr', password='motdepasse-solide-42')
        fiche = self.joueur.athlete
        fiche.utilisateur, fiche.email, fiche.postes, fiche.numero_carte = joueur_compte, 'jean@exemple.fr', ['meneur'], 7
        fiche.photo = image('profil.gif')
        fiche.save()
        self.joueur.photo = image('inscription.gif')
        self.joueur.save()
        photos = {fiche.photo.name, self.joueur.photo.name}
        self.stat.points = 12
        self.stat.save()
        DemandeEquipe.objects.create(tournoi=self.tournoi, capitaine=joueur_compte, nom='Les jeunes')

        self.assertEqual(self.supprimer(joueur_compte).status_code, status.HTTP_204_NO_CONTENT)

        self.assertFalse(User.objects.filter(username='jean').exists())
        fiche = Athlete.objects.get(pk=fiche.pk)
        self.assertEqual((fiche.prenom, fiche.nom), ('Joueur', 'anonyme'))
        self.assertIsNone(fiche.email)
        self.assertIsNone(fiche.utilisateur)
        self.assertFalse(fiche.photo)
        self.assertEqual((fiche.postes, fiche.numero_carte), ([], None))
        self.joueur.refresh_from_db()
        self.assertEqual((self.joueur.prenom, self.joueur.nom), ('Joueur', 'anonyme'))
        self.assertFalse(self.joueur.photo)
        self.assertEqual(StatistiqueJoueur.objects.get(pk=self.stat.pk).points, 12)
        self.assertFalse(DemandeEquipe.objects.filter(nom='Les jeunes').exists())
        # Les photos partent du stockage (notées, ou déjà effacées après la requête)
        notees = set(FichierASupprimer.objects.values_list('nom', flat=True))
        for nom in photos:
            self.assertTrue(nom in notees or not default_storage.exists(nom), nom)

    def test_sessions_revoquees(self):
        jeton = RefreshToken.for_user(self.intrus)
        self.assertEqual(self.supprimer(self.intrus).status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(BlacklistedToken.objects.filter(token__jti=jeton['jti']).exists())
        reponse = self.client.post('/api/token/refresh/', {'refresh': str(jeton)})
        self.assertEqual(reponse.status_code, status.HTTP_401_UNAUTHORIZED)
