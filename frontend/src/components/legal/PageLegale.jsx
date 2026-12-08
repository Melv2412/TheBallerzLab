import React from "react";
import { Link } from "react-router-dom";
import { CONTACT, EDITEUR, VERSION_CONDITIONS } from "./legal";

// Mise en page commune des textes légaux : titre, date de version, sections numérotées
export function PageLegale({ titre, children }) {
  return (
    <article className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <header className="glass-card p-6 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">{titre}</h1>
        <p className="mt-2 text-xs text-gray-400">Version du {VERSION_CONDITIONS}</p>
      </header>
      <div className="glass-card p-6 sm:p-8 space-y-8 text-sm leading-relaxed text-gray-300">{children}</div>
      <Link to="/" className="inline-block text-xs font-black uppercase tracking-widest text-gray-400 hover:text-primary-orange">
        ← Retour aux tournois
      </Link>
    </article>
  );
}

export function Section({ titre, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-black text-white">{titre}</h2>
      {children}
    </section>
  );
}

export function Liste({ elements }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5">
      {elements.map((element) => (
        <li key={element}>{element}</li>
      ))}
    </ul>
  );
}

// Comment joindre l'éditeur (adresse affichée seulement quand elle est renseignée dans legal.js)
export function Contact() {
  if (!CONTACT) return <>en écrivant à l'éditeur, {EDITEUR}</>;
  return (
    <>
      en écrivant à {EDITEUR} à l'adresse{" "}
      <a href={`mailto:${CONTACT}`} className="text-primary-orange hover:underline">
        {CONTACT}
      </a>
    </>
  );
}
