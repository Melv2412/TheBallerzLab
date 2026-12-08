import React from "react";
import { Link } from "react-router-dom";
import { AGE_MINIMUM, EDITEUR } from "./legal";
import { Contact, Liste, PageLegale, Section } from "./PageLegale";

const lien = "text-primary-orange hover:underline";

export default function Cgu() {
  return (
    <PageLegale titre="Conditions d'utilisation">
      <Section titre="1. Objet">
        <p>
          The Ballerz Lab (« THE LAB ») est un site gratuit de gestion de tournois de basket : création de tournois,
          d'équipes et de calendriers, prise de stats en direct, classements et profils de joueurs. Ces conditions
          fixent les règles d'utilisation du site. Créer un compte vaut acceptation de ces conditions et de la{" "}
          <Link to="/confidentialite" className={lien}>politique de confidentialité</Link>.
        </p>
      </Section>

      <Section titre="2. Éditeur">
        <p>
          Le site est édité à titre personnel par {EDITEUR}, en Côte d'Ivoire. Pour toute question, on peut le joindre{" "}
          <Contact />.
        </p>
      </Section>

      <Section titre="3. Comptes">
        <Liste
          elements={[
            `Il faut avoir au moins ${AGE_MINIMUM} ans pour créer un compte.`,
            "Les informations données à l'inscription (pseudo, email) doivent être exactes. Un seul compte par personne.",
            "Le mot de passe est personnel : tu es responsable de ce qui est fait avec ton compte.",
            "Un compte organisateur est validé par l'équipe THE LAB avant de pouvoir créer des tournois.",
            "Tu peux supprimer ton compte à tout moment depuis la page Mon compte.",
          ]}
        />
      </Section>

      <Section titre="4. Rôle des organisateurs">
        <p>
          Un organisateur est responsable des tournois qu'il crée et des informations qu'il y saisit, y compris par les
          co-organisateurs qu'il choisit pour gérer son tournoi avec lui. En particulier, il s'engage à :
        </p>
        <Liste
          elements={[
            "n'inscrire que des joueurs qui participent réellement à son tournoi, avec des noms exacts ;",
            "n'envoyer la photo d'un joueur qu'avec son accord, et celui d'un parent si le joueur a moins de 18 ans ;",
            "saisir les scores et les stats de bonne foi ;",
            "ne pas utiliser les emails des joueurs pour autre chose que les relier à leur fiche.",
          ]}
        />
      </Section>

      <Section titre="5. Contenus publiés">
        <p>
          Les tournois publics, leurs équipes, matchs, résultats et stats, ainsi que les profils de joueurs, sont
          visibles par tout le monde, sans compte. Un tournoi privé n'est visible que par son organisateur et ses co-organisateurs.
        </p>
        <p>
          Il est interdit de publier des contenus illicites, injurieux, discriminatoires ou qui portent atteinte aux
          droits d'autrui (noms, logos ou photos utilisés sans droit).
        </p>
      </Section>

      <Section titre="6. Modération">
        <p>
          L'éditeur peut corriger, masquer ou supprimer un contenu contraire à ces conditions, et suspendre ou supprimer
          le compte concerné. Les administrateurs peuvent intervenir sur un tournoi pour aider son organisateur ; chaque
          modification faite ainsi est enregistrée.
        </p>
      </Section>

      <Section titre="7. Disponibilité et responsabilité">
        <p>
          Le site est fourni gratuitement, tel quel. L'éditeur fait de son mieux pour qu'il fonctionne et que les données
          soient conservées, mais ne garantit pas l'absence d'interruption, d'erreur ou de perte de données. Les
          classements et stats sont calculés à partir de ce que saisissent les organisateurs : ils ne remplacent pas la
          feuille de match officielle d'une compétition.
        </p>
      </Section>

      <Section titre="8. Propriété intellectuelle">
        <p>
          Le nom The Ballerz Lab, le logo et le code du site appartiennent à l'éditeur. Les logos d'équipes et les photos
          restent la propriété de ceux qui les envoient : ils autorisent seulement leur affichage sur le site.
        </p>
      </Section>

      <Section titre="9. Modifications">
        <p>
          Ces conditions peuvent changer. La date de la version en vigueur est indiquée en haut de cette page. En cas de
          changement important, les utilisateurs en sont informés sur le site.
        </p>
      </Section>

      <Section titre="10. Droit applicable">
        <p>
          Ces conditions sont soumises au droit ivoirien. En cas de litige, une solution amiable est recherchée d'abord ;
          à défaut, les tribunaux d'Abidjan sont compétents.
        </p>
      </Section>
    </PageLegale>
  );
}
