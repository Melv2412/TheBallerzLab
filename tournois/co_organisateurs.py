"""
Co-organisateurs : l'organisateur donne à d'autres comptes le droit de gérer son tournoi en son absence.

- Ils font tout ce que fait l'organisateur (équipes, joueurs, matchs, stats en direct, réglages, liens d'invitation),
  et voient le tournoi même privé.
- Restent réservés à l'organisateur : supprimer, restaurer ou clôturer le tournoi, en créer une nouvelle édition,
  ajouter ou retirer des co-organisateurs. Un co-organisateur peut seulement se retirer lui-même.
- Chacune de leurs modifications est notée (ModificationSupport, motif « co_organisateur ») : l'organisateur voit
  un résumé par personne et par jour dans les paramètres, le détail est dans l'admin.
"""
from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import ModificationSupport

MAXIMUM = 5
JOURS_JOURNAL = 30


def est_co_organisateur(user, tournoi):
    if not user.is_authenticated:
        return False
    cache = getattr(tournoi, '_prefetched_objects_cache', {}).get('co_organisateurs')
    if cache is not None:
        return any(u.pk == user.pk for u in cache)
    return tournoi.co_organisateurs.filter(pk=user.pk).exists()


def ids_visibles(user, tournoi):
    """Id des co-organisateurs, montrés seulement à ceux qui gèrent le tournoi (organisateur, co-organisateurs, staff)."""
    if user is None or not user.is_authenticated:
        return []
    ids = [u.pk for u in tournoi.co_organisateurs.all()]
    if user.pk == tournoi.organisateur_id or user.pk in ids or user.is_staff:
        return ids
    return []


def liste(tournoi):
    return [{'id': u.id, 'username': u.username} for u in tournoi.co_organisateurs.order_by('username')]


def ajouter(tournoi, pseudo):
    pseudo = (pseudo or '').strip()
    if not pseudo:
        raise ValidationError({'username': "Indique le pseudo du compte."})
    user = User.objects.filter(username__iexact=pseudo, is_active=True).first()
    if user is None:
        raise ValidationError({'username': "Aucun compte avec ce pseudo."})
    if user.pk == tournoi.organisateur_id:
        raise ValidationError({'username': "C'est l'organisateur du tournoi."})
    if tournoi.co_organisateurs.filter(pk=user.pk).exists():
        raise ValidationError({'username': "Ce compte est déjà co-organisateur."})
    if tournoi.co_organisateurs.count() >= MAXIMUM:
        raise ValidationError({'username': f"{MAXIMUM} co-organisateurs au maximum."})
    tournoi.co_organisateurs.add(user)


def retirer(tournoi, user_id):
    tournoi.co_organisateurs.remove(user_id)


def journal(tournoi):
    """Modifications des co-organisateurs des 30 derniers jours : une ligne par personne et par jour."""
    depuis = timezone.now() - timedelta(days=JOURS_JOURNAL)
    lignes = (
        ModificationSupport.objects.filter(tournoi=tournoi, motif='co_organisateur', created_at__gte=depuis)
        .annotate(jour=TruncDate('created_at'))
        .values('auteur_nom', 'jour')
        .annotate(nb=Count('id'))
        .order_by('-jour', 'auteur_nom')
    )
    return [{'auteur': ligne['auteur_nom'], 'jour': ligne['jour'], 'modifications': ligne['nb']} for ligne in lignes]
