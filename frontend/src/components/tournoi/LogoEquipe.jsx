import React from "react";
import { ImageSecours } from "../ImageSecours";

// Logo d'une équipe, ou un bouclier si elle n'en a pas
export function LogoEquipe({ equipe, icone = "text-xl", className }) {
  return <ImageSecours src={equipe?.logo} alt="logo" className={className} secours={<span className={icone}>🛡️</span>} />;
}
