"""
Comptes : conditions acceptées à l'inscription et suppression du compte par son titulaire.

Droit applicable : loi ivoirienne n° 2013-450 du 19 juin 2013 sur la protection des données à caractère
personnel (autorité de contrôle : ARTCI). Les textes sont dans le frontend (pages /cgu et /confidentialite).
"""
from django.db import transaction
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from .images import noter
from .models import Athlete, Joueur

# À changer quand les CGU ou la politique de confidentialité changent (date de la version en vigueur)
VERSION_CONDITIONS = '2026-12-08'
AGE_MINIMUM = 15

# Nom affiché à la place de celui d'un joueur qui a supprimé son compte (ses stats restent dans les matchs)
PRENOM_ANONYME = 'Joueur'
NOM_ANONYME = 'anonyme'


@transaction.atomic
def supprimer_compte(user):
    """
    Supprime le compte et les données personnelles qui y sont rattachées.
    - Organisateur : ses tournois restent, sans organisateur (le staff peut les reprendre).
    - Joueur relié : email, photos, postes et numéro de carte retirés ; nom remplacé partout, y compris
      dans ses inscriptions (Joueur) ; les stats restent pour que les résultats des matchs ne changent pas.
    - Demandes d'inscription d'équipe et acceptation des conditions : supprimées avec le compte.
    - Sessions ouvertes sur d'autres appareils : révoquées.
    """
    BlacklistedToken.objects.bulk_create(
        [BlacklistedToken(token=jeton) for jeton in OutstandingToken.objects.filter(user=user)],
        ignore_conflicts=True,
    )
    fiche = Athlete.objects.filter(utilisateur=user).first()
    if fiche is not None:
        inscriptions = Joueur.objects.filter(athlete=fiche)
        noter(inscriptions.exclude(photo='').exclude(photo__isnull=True).values_list('photo', flat=True))
        inscriptions.update(prenom=PRENOM_ANONYME, nom=NOM_ANONYME, photo=None)
        if fiche.photo:
            noter([fiche.photo.name])
        Athlete.objects.filter(pk=fiche.pk).update(
            prenom=PRENOM_ANONYME, nom=NOM_ANONYME, email=None, photo=None, postes=[], numero_carte=None,
            utilisateur=None,
        )
    user.delete()
