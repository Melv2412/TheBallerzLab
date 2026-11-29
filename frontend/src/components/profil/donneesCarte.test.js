import { describe, expect, it } from "vitest";
import { moyenne, numeroActuel, palmares, pluriel } from "./donneesCarte";

describe("carte joueur", () => {
  it("prend le numéro du tournoi le plus récent", () => {
    expect(numeroActuel([{ numero: 23 }, { numero: 9 }])).toBe(23);
    expect(numeroActuel([])).toBeNull();
  });

  it("additionne titres et MVP de tous les formats", () => {
    expect(palmares([{ titres: 1, mvp: 3 }, { titres: 0, mvp: 1 }])).toEqual({ titres: 1, mvp: 4 });
    expect(palmares()).toEqual({ titres: 0, mvp: 0 });
  });

  it("écrit les moyennes et les pluriels en français", () => {
    expect(moyenne(26.2)).toBe("26,2");
    expect(moyenne(0)).toBe("0,0");
    expect(pluriel(1, "titre")).toBe("1 titre");
    expect(pluriel(2, "tournoi")).toBe("2 tournois");
  });
});
