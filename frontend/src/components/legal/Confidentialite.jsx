import React from "react";
import { Link } from "react-router-dom";
import { AGE_MINIMUM, EDITEUR } from "./legal";
import { Contact, Liste, PageLegale, Section } from "./PageLegale";

const lien = "text-primary-orange hover:underline";

export default function Confidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité">
      <Section titre="1. Responsable du traitement">
        <p>
          Les données personnelles du site The Ballerz Lab sont traitées par {EDITEUR}, éditeur du site, conformément à
          la loi ivoirienne n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel.
          L'autorité de contrôle est l'ARTCI (Autorité de Régulation des Télécommunications/TIC de Côte d'Ivoire).
        </p>
      </Section>

      <Section titre="2. Données collectées">
        <p>À la création du compte :</p>
        <Liste
          elements={[
            "pseudo, email et mot de passe (enregistré chiffré, jamais lisible) ;",
            `la date d'acceptation des conditions et la déclaration d'avoir au moins ${AGE_MINIMUM} ans.`,
          ]}
        />
        <p>Pour les joueurs inscrits dans un tournoi, par l'organisateur ou par le joueur lui-même :</p>
        <Liste
          elements={[
            "prénom, nom, numéro de maillot, équipe, postes ;",
            "photo, si elle est envoyée ;",
            "email, facultatif, pour relier les inscriptions d'un même joueur dans plusieurs tournois ;",
            "stats de match (points, passes, rebonds, contres, fautes) et résultats.",
          ]}
        />
        <p>
          Le site n'utilise ni publicité, ni outil de mesure d'audience, ni cookie de suivi. Le navigateur garde
          seulement la session de connexion et quelques préférences d'affichage.
        </p>
      </Section>

      <Section titre="3. À quoi elles servent">
        <Liste
          elements={[
            "faire fonctionner les comptes et la connexion ;",
            "organiser les tournois, afficher les effectifs, les matchs, les classements et les profils de joueurs ;",
            "aider l'organisateur à reconnaître les joueurs pendant la prise de stats (photo) ;",
            "assurer la sécurité du site (limitation des tentatives de connexion, journal des modifications faites par les administrateurs).",
          ]}
        />
        <p>Les données ne sont ni vendues, ni louées, ni utilisées à des fins publicitaires.</p>
      </Section>

      <Section titre="4. Qui les voit">
        <Liste
          elements={[
            "Tout le monde : les noms, numéros, photos, postes et stats des joueurs des tournois publics, et leurs profils.",
            "L'organisateur du tournoi et ses co-organisateurs : en plus, l'email des joueurs saisi par l'organisateur.",
            "Toi et les administrateurs seulement : l'email de ton compte.",
          ]}
        />
        <p>
          Les données sont hébergées par des prestataires techniques (Supabase pour la base de données et les images,
          Vercel pour le site), sur des serveurs situés hors de Côte d'Ivoire. Ils n'y accèdent que pour faire
          fonctionner le service.
        </p>
      </Section>

      <Section titre="5. Photos et mineurs">
        <p>
          Il faut avoir au moins {AGE_MINIMUM} ans pour créer un compte. Un organisateur ne peut publier la photo d'un
          joueur qu'avec son accord, et celui d'un parent si le joueur a moins de 18 ans. Un joueur, ou son parent, peut
          demander à tout moment le retrait de sa photo.
        </p>
      </Section>

      <Section titre="6. Durée de conservation">
        <Liste
          elements={[
            "Compte : jusqu'à sa suppression.",
            "Résultats et stats des matchs joués : conservés pour l'historique des tournois, sans nom une fois le compte du joueur supprimé.",
            "Tournoi mis à la corbeille : effacé définitivement au bout de 30 jours.",
          ]}
        />
      </Section>

      <Section titre="7. Tes droits">
        <p>
          Tu peux accéder à tes données, les faire corriger, t'opposer à leur traitement ou demander leur suppression.
          La suppression du compte se fait directement depuis la page{" "}
          <Link to="/mon-compte" className={lien}>
            Mon compte
          </Link>{" "}
          : ton email, ta photo et ton nom sont retirés, tes stats restent dans les matchs sous le nom « Joueur
          anonyme ». Pour les autres demandes, ou si tu n'as pas de compte, c'est <Contact />. Tu peux aussi saisir
          l'ARTCI.
        </p>
      </Section>

      <Section titre="8. Sécurité">
        <p>
          Connexion chiffrée (HTTPS), mots de passe chiffrés, sessions de courte durée révocables, nombre de tentatives
          limité. Aucun système n'étant parfait, l'éditeur s'engage à informer les utilisateurs concernés en cas de
          fuite de données.
        </p>
      </Section>
    </PageLegale>
  );
}
