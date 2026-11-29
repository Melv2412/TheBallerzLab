import React, { useMemo, useRef, useState } from "react";
import { libellePostes } from "../../postes";
import { ImageSecours } from "../ImageSecours";
import { initiales } from "../tournoi/carte";
import { moyenne, palmares, pluriel } from "./donneesCarte";

const PRINCIPALES = [
  { cle: "points", label: "pts / match" },
  { cle: "rebonds", label: "reb / match" },
  { cle: "passes", label: "pd / match" },
  { cle: "evaluation", label: "éval / match", accent: true },
];

const FACE = "absolute inset-0 rounded-2xl overflow-hidden border border-white/15 shadow-[0_40px_80px_rgba(0,0,0,.6)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden] motion-reduce:transition-opacity motion-reduce:duration-200";

// Reflet qui suit la souris, posé sur chaque face
function Reflet() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-10 pointer-events-none bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,.12)_45%,transparent_60%)] bg-[length:250%_100%] [background-position:var(--sx,100%)_0]"
    />
  );
}

function FacePhoto({ profil, numero, envoi }) {
  const { titres, mvp } = palmares(profil.carriere_par_format);
  const postes = libellePostes(profil.postes);
  return (
    <>
      <ImageSecours
        src={profil.photo}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        secours={
          <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(90%_70%_at_50%_35%,#26262c,#111114_75%)] text-[96px] font-black italic text-primary-orange pr-2" aria-hidden="true">
            {initiales(`${profil.prenom} ${profil.nom}`)}
          </div>
        }
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/95" />
      {numero != null && (
        <span className="absolute top-3 right-4 text-7xl font-black italic text-white/90 tabular-nums [text-shadow:0_8px_30px_rgba(0,0,0,.6)]">
          {numero}
        </span>
      )}
      <div className="absolute left-5 right-5 bottom-4">
        <p className="text-3xl font-black italic uppercase leading-none tracking-tight">
          {profil.prenom} <span className="text-primary-orange">{profil.nom}</span>
        </p>
        {postes && <p className="mt-1 text-sm text-gray-300">{postes}</p>}
        {(titres > 0 || mvp > 0) && (
          <p className="mt-2 flex gap-3 text-xs font-bold text-yellow-400">
            {titres > 0 && <span>{pluriel(titres, "titre")}</span>}
            {mvp > 0 && <span>{mvp} MVP</span>}
          </p>
        )}
      </div>
      {envoi && <div className="absolute inset-0 z-20 bg-black/60 flex items-center justify-center text-xs animate-pulse">Envoi…</div>}
      <Reflet />
    </>
  );
}

function FaceStats({ profil, numero, formats, bloc, onFormat }) {
  return (
    <div className="absolute inset-0 flex flex-col gap-2.5 p-4 bg-gradient-to-br from-[#1d1d22] to-[#111114] [&>*]:shrink-0">
      {numero != null && (
        <span aria-hidden="true" className="absolute -right-2 -bottom-10 text-[200px] leading-none font-black italic text-white/[.04] pointer-events-none">
          {numero}
        </span>
      )}
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Carrière</p>
          <p className="text-xl font-black italic uppercase leading-tight truncate">
            {profil.prenom} {profil.nom}
          </p>
        </div>
        {numero != null && <span className="text-2xl font-black italic text-primary-orange tabular-nums">#{numero}</span>}
      </div>

      {formats.length > 1 ? (
        <div role="group" aria-label="Format" className="inline-flex self-start p-1 gap-1 rounded-lg bg-black/40 border border-white/10">
          {formats.map(({ format }) => (
            <button
              key={format}
              type="button"
              aria-pressed={format === bloc.format}
              onClick={(e) => {
                e.stopPropagation();
                onFormat(format);
              }}
              className={`min-h-[32px] px-3 rounded-md text-sm font-bold transition-colors ${
                format === bloc.format ? "bg-white/15 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              {format}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs font-bold text-gray-400">{bloc.format}</p>
      )}

      <div className="grid grid-cols-2 gap-px rounded-xl overflow-hidden border border-white/10 bg-white/10">
        {PRINCIPALES.map(({ cle, label, accent }) => (
          <div key={cle} className="bg-[#111114]/90 px-3 py-2">
            <p className={`text-3xl font-black italic leading-none tabular-nums ${accent ? "text-primary-orange" : ""}`}>{moyenne(bloc.moyennes[cle])}</p>
            <p className="text-xs text-gray-400">{label}</p>
          </div>
        ))}
      </div>
      <p className="-mt-1 text-xs text-gray-400">
        Moyennes sur {pluriel(bloc.matchs, "match")} joué{bloc.matchs > 1 ? "s" : ""}
        {bloc.format === "3x3" && " · paniers à 1 et 2 points"}
      </p>
      <p className="flex justify-between gap-2 text-sm text-gray-300">
        <span>
          Contres <b className="text-white tabular-nums">{moyenne(bloc.moyennes.contres)}</b>
        </span>
        <span>
          Fautes <b className="text-white tabular-nums">{moyenne(bloc.moyennes.fautes)}</b>
        </span>
      </p>

      <div className="mt-auto grid grid-cols-3 text-center border-t border-white/10 pt-2">
        {[
          [bloc.tournois, bloc.tournois > 1 ? "tournois" : "tournoi"],
          [bloc.titres, bloc.titres > 1 ? "titres" : "titre"],
          [bloc.mvp, "MVP"],
        ].map(([valeur, label]) => (
          <div key={label}>
            <p className="text-2xl font-black italic leading-none tabular-nums">{valeur}</p>
            <p className="text-xs text-gray-400">{label}</p>
          </div>
        ))}
      </div>
      <Reflet />
    </div>
  );
}

// Carte de joueur à retourner : photo devant, stats de carrière derrière (5x5 et 3x3 séparés).
// Le bouton sert au clavier et aux lecteurs d'écran ; la face cachée sort de l'ordre de tabulation.
export function CarteJoueur({ profil, envoi = false, actions = null }) {
  const formats = profil.carriere_par_format || [];
  const [dos, setDos] = useState(false);
  const [choix, setChoix] = useState(null);
  const support = useRef(null);
  const numero = profil.numero_carte ?? null; // choisi par le joueur, sinon celui de son premier tournoi
  const bloc = formats.find((f) => f.format === choix) || formats[0];
  const retournable = Boolean(bloc);

  const incliner = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(hover: hover)").matches &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const suivre = (e) => {
    const el = support.current;
    if (!incliner || !el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateX(${-y * 12}deg) rotateY(${x * 12}deg)`;
    el.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
  };
  const lacher = () => {
    const el = support.current;
    if (!el) return;
    el.style.transform = "";
    el.style.setProperty("--sx", "100%");
  };
  const retourner = () => retournable && setDos((d) => !d);

  return (
    <div className="w-full max-w-[300px] shrink-0">
      <div className="[perspective:1100px]">
        <div
          ref={support}
          id={`carte-${profil.id}`}
          onClick={retourner}
          onPointerMove={suivre}
          onPointerLeave={lacher}
          className={`relative aspect-[3/4] [transform-style:preserve-3d] transition-transform duration-300 ${retournable ? "cursor-pointer" : ""}`}
        >
          <div
            className={`absolute inset-0 [transform-style:preserve-3d] transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${
              dos ? "[transform:rotateY(180deg)] motion-reduce:[transform:none]" : ""
            }`}
          >
            <section
              aria-label={`Carte de ${profil.prenom} ${profil.nom}`}
              aria-hidden={dos}
              inert={dos ? "" : undefined}
              className={`${FACE} bg-[#111] ${dos ? "motion-reduce:opacity-0" : ""}`}
            >
              <FacePhoto profil={profil} numero={numero} envoi={envoi} />
            </section>
            {retournable && (
              <section
                aria-label={`Stats de carrière de ${profil.prenom} ${profil.nom}`}
                aria-hidden={!dos}
                inert={dos ? undefined : ""}
                className={`${FACE} [transform:rotateY(180deg)] motion-reduce:[transform:none] ${dos ? "" : "motion-reduce:opacity-0"}`}
              >
                <FaceStats profil={profil} numero={numero} formats={formats} bloc={bloc} onFormat={setChoix} />
              </section>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-center items-center gap-x-4 gap-y-2">
        {retournable && (
          <button
            type="button"
            onClick={retourner}
            aria-pressed={dos}
            aria-controls={`carte-${profil.id}`}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-white/20 text-xs font-black uppercase tracking-widest hover:border-primary-orange hover:text-primary-orange transition-colors"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-none stroke-current [stroke-width:1.75] [stroke-linecap:round] [stroke-linejoin:round]">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            {dos ? "Voir la photo" : "Voir les stats carrière"}
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}
