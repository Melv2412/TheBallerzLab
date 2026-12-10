"""
Compétitions et éditions : un tournoi qui revient (chaque année, chaque saison) est une édition de sa compétition.

- La page d'une compétition rassemble ses éditions visibles, leur champion et leur MVP, le palmarès des équipes
  (rapprochées par leur nom, la casse ne compte pas) et les stats cumulées des joueurs (rapprochés par leur fiche).
- « Nouvelle édition » crée un tournoi qui reprend le règlement, les phases et la carte d'une édition, et si on
  le demande ses équipes et leurs effectifs (mêmes fiches athlètes, mêmes numéros, mêmes logos et photos).
"""
from collections import defaultdict

from django.db import transaction

from .carriere import _cumul
from .models import Competition, Equipe, Joueur, StatistiqueJoueur, Tournoi
from .phases_finales import series_de_la_phase
from .services import A_JOUE, _url_photo, meilleurs_joueurs

# Réglages repris d'une édition à la suivante
CHAMPS_COPIES = [
    'has_8emes', 'has_quarts', 'has_demis', 'has_finale', 'prive', 'carte_couleur',
    'victoires_requises_8eme', 'victoires_requises_quart', 'victoires_requises_demi', 'victoires_requises_finale',
]


def finale(tournoi):
    """(champion_id, finaliste_id) quand la finale est jouée, sinon (None, None)."""
    if not tournoi.has_finale:
        return None, None
    series = series_de_la_phase(tournoi, 'finale')
    if not series or series[-1]['vainqueur'] is None:
        return None, None
    serie = series[-1]
    champion = serie['vainqueur']
    finaliste = next(e for e in serie['equipes'] if e != champion)
    return champion, finaliste


def statut(tournoi, aujourd_hui):
    if tournoi.cloture_le is not None or tournoi.date_fin < aujourd_hui:
        return 'termine'
    if tournoi.date_debut > aujourd_hui:
        return 'a_venir'
    return 'en_cours'


def editions_visibles(competition, filtre):
    return list(
        competition.editions.filter(filtre, supprime_le__isnull=True).order_by('-date_debut', '-id')
    )


def page_competition(competition, editions, aujourd_hui):
    """Éditions, palmarès des équipes et stats cumulées des joueurs de ces éditions."""
    equipes = {e.id: e for e in Equipe.objects.filter(tournoi__in=editions)}
    lignes, titres, finales = [], defaultdict(int), defaultdict(int)
    equipes_championnes = set()
    for tournoi in editions:
        champion_id, finaliste_id = finale(tournoi)
        mvp = (meilleurs_joueurs(tournoi, limite=1) or [None])[0]
        champion = equipes.get(champion_id)
        finaliste = equipes.get(finaliste_id)
        if champion is not None:
            equipes_championnes.add(champion.id)
            titres[champion.nom.strip().upper()] += 1
            finales[champion.nom.strip().upper()] += 1
        if finaliste is not None:
            finales[finaliste.nom.strip().upper()] += 1
        lignes.append({
            'nom': tournoi.nom,
            'slug': tournoi.slug,
            'edition': tournoi.edition,
            'date_debut': tournoi.date_debut,
            'date_fin': tournoi.date_fin,
            'prive': tournoi.prive,
            'statut': statut(tournoi, aujourd_hui),
            'nb_equipes': sum(1 for e in equipes.values() if e.tournoi_id == tournoi.id),
            'champion': _equipe(champion),
            'finaliste': _equipe(finaliste),
            'mvp': mvp and {'nom': mvp['nom'], 'athlete': mvp['athlete'], 'equipe': mvp['equipe'], 'photo': mvp['photo']},
        })

    # Palmarès : une équipe qui revient sous le même nom est la même équipe
    participations = defaultdict(set)
    noms_affiches = {}
    logos = {}
    for equipe in sorted(equipes.values(), key=lambda e: e.tournoi_id):
        cle = equipe.nom.strip().upper()
        participations[cle].add(equipe.tournoi_id)
        noms_affiches.setdefault(cle, equipe.nom)
        if equipe.logo:
            logos[cle] = equipe.logo.name
    palmares = sorted(
        (
            {
                'nom': noms_affiches[cle], 'logo': _url_photo(logos.get(cle)), 'titres': titres[cle],
                'finales': finales[cle], 'editions': len(participations[cle]),
            }
            for cle in participations
        ),
        key=lambda e: (-e['titres'], -e['finales'], -e['editions'], e['nom']),
    )

    return {
        'id': competition.id,
        'nom': competition.nom,
        'slug': competition.slug,
        'organisateur': competition.organisateur_id,
        'editions': lignes,
        'palmares': palmares,
        'joueurs': joueurs_cumules(editions, equipes_championnes),
    }


def _equipe(equipe):
    if equipe is None:
        return None
    return {'id': equipe.id, 'nom': equipe.nom, 'logo': _url_photo(equipe.logo.name if equipe.logo else None)}


def joueurs_cumules(editions, equipes_championnes):
    """Stats cumulées par athlète sur les matchs terminés des éditions (mêmes règles que la carrière)."""
    stats = list(
        StatistiqueJoueur.objects.filter(
            A_JOUE, match__tournoi__in=editions, match__statut='termine', match__forfait='',
        ).select_related('joueur__athlete', 'match')
    )
    par_athlete = defaultdict(list)
    for stat in stats:
        par_athlete[stat.joueur.athlete_id].append(stat)
    inscriptions = defaultdict(set)
    for athlete_id, equipe_id, tournoi_id in Joueur.objects.filter(
        equipe__tournoi__in=editions, athlete_id__in=par_athlete,
    ).values_list('athlete_id', 'equipe_id', 'equipe__tournoi_id'):
        inscriptions[athlete_id].add((equipe_id, tournoi_id))

    joueurs = []
    for athlete_id, liste in par_athlete.items():
        athlete = liste[0].joueur.athlete
        ligne = _cumul(liste)
        ligne.update({
            'athlete': athlete_id,
            'nom': f"{athlete.prenom} {athlete.nom}",
            'photo': _url_photo(athlete.photo.name if athlete.photo else None),
            # Éditions jouées (au moins un match), pas seulement celles où il est inscrit
            'editions': len({stat.match.tournoi_id for stat in liste}),
            'titres': sum(1 for equipe, _ in inscriptions[athlete_id] if equipe in equipes_championnes),
        })
        joueurs.append(ligne)
    joueurs.sort(key=lambda j: (-j['points'], -j['evaluation'], j['nom']))
    return joueurs


def competition_de(source, nom=None):
    """Compétition de l'édition source ; créée à partir de son nom si elle n'en a pas encore."""
    if source.competition_id is not None:
        return source.competition
    nom = (nom or source.nom).strip()
    competition = Competition.objects.filter(organisateur=source.organisateur, nom__iexact=nom).first()
    if competition is None:
        competition = Competition.objects.create(nom=nom, organisateur=source.organisateur)
    source.competition = competition
    source.save(update_fields=['competition', 'updated_at'])
    return competition


@transaction.atomic
def copier_vers(source, nouveau, copier_equipes):
    """Reprend la carte de l'édition source, et si demandé ses équipes et leurs effectifs."""
    if source.carte_image and not nouveau.carte_image:
        Tournoi.objects.filter(pk=nouveau.pk).update(carte_image=source.carte_image.name)
    if not copier_equipes:
        return
    for equipe in source.equipes.prefetch_related('joueurs'):
        copie = Equipe.objects.create(nom=equipe.nom, tournoi=nouveau, logo=equipe.logo.name if equipe.logo else None)
        Joueur.objects.bulk_create([
            Joueur(
                athlete_id=joueur.athlete_id, prenom=joueur.prenom, nom=joueur.nom,
                numero_maillot=joueur.numero_maillot, equipe=copie, photo=joueur.photo.name if joueur.photo else None,
            )
            for joueur in equipe.joueurs.all() if not joueur.retire
        ])
