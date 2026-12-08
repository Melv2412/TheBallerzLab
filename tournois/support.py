"""
Mode support : un superuser modifie le tournoi d'un autre organisateur depuis le site.

- Il l'active lui-même (le frontend envoie alors l'en-tête `X-Mode-Support: 1` et affiche un bandeau).
- Sans l'en-tête, il n'a que les droits d'un compte normal : pas de modification par erreur.
- Chaque modification réussie sur un tournoi qui n'est pas le sien est notée (ModificationSupport, visible dans l'admin).
  La même trace sert aux co-organisateurs (motif « co_organisateur », voir co_organisateurs.py).
"""
from rest_framework.permissions import SAFE_METHODS
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import ModificationSupport, Tournoi

EN_TETE = 'HTTP_X_MODE_SUPPORT'


class AuthentificationAvecSupport(JWTAuthentication):
    """Authentification JWT habituelle, qui note en plus si un superuser a activé le mode support."""

    def authenticate(self, request):
        resultat = super().authenticate(request)
        if resultat is not None:
            user = resultat[0]
            user.mode_support = user.is_superuser and request.META.get(EN_TETE) == '1'
        return resultat


def acces_support(user, tournoi):
    """Le mode support donne accès au tournoi ; il est retenu pour la trace de la requête."""
    if not getattr(user, 'mode_support', False):
        return False
    noter_acces(user, tournoi, 'support')
    return True


def noter_acces(user, tournoi, motif):
    """Retient le tournoi modifié par un tiers (support ou co-organisateur) pour la trace de la requête."""
    user.tournoi_support = tournoi
    user.motif_trace = motif


class TraceSupportMiddleware:
    """Après la réponse : note la modification si elle a réussi grâce au mode support."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        user = getattr(request, 'user', None)
        tournoi = getattr(user, 'tournoi_support', None)
        if tournoi is not None and request.method not in SAFE_METHODS and response.status_code < 400:
            ModificationSupport.objects.create(
                auteur=user, auteur_nom=user.username, motif=getattr(user, 'motif_trace', 'support'),
                tournoi=tournoi if Tournoi.objects.filter(pk=tournoi.pk).exists() else None, tournoi_nom=tournoi.nom,
                methode=request.method, chemin=request.path[:300], statut=response.status_code,
            )
        return response
