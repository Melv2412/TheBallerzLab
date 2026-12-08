import { describe, expect, it } from "vitest";
import { estOrganisateur, peutEditer, peutModifier } from "./permissions";

describe("peutEditer", () => {
  it("suit peutModifier tant que le tournoi est ouvert", () => {
    expect(peutEditer({ id: 1 }, 1, null)).toBe(true);
    expect(peutEditer({ id: 2 }, 1, null)).toBe(false);
  });

  it("refuse tout le monde une fois le tournoi clôturé", () => {
    expect(peutEditer({ id: 1 }, 1, "2026-11-18T10:00:00Z")).toBe(false);
    expect(peutEditer({ id: 9, is_staff: true }, null, "2026-11-18T10:00:00Z")).toBe(false);
  });
});

describe("estOrganisateur", () => {
  it("reconnaît seulement l'organisateur du tournoi, pas le staff", () => {
    expect(estOrganisateur({ id: 7 }, 7)).toBe(true);
    expect(estOrganisateur({ id: 1, is_staff: true }, 7)).toBe(false);
  });

  it("refuse un visiteur ou un tournoi sans organisateur", () => {
    expect(estOrganisateur(null, 7)).toBe(false);
    expect(estOrganisateur({ id: 1, is_staff: true }, null)).toBe(false);
  });
});

describe("peutModifier", () => {
  const orga = { id: 7, is_staff: false };
  const staff = { id: 1, is_staff: true };

  it("autorise l'organisateur du tournoi", () => {
    expect(peutModifier(orga, 7)).toBe(true);
  });

  it("refuse un autre utilisateur, même staff", () => {
    expect(peutModifier({ id: 8 }, 7)).toBe(false);
    expect(peutModifier(staff, 7)).toBe(false);
  });

  it("réserve les tournois sans organisateur au staff", () => {
    expect(peutModifier(staff, null)).toBe(true);
    expect(peutModifier(orga, null)).toBe(false);
  });

  it("refuse un visiteur non connecté ou un profil incomplet", () => {
    expect(peutModifier(null, 7)).toBe(false);
    expect(peutModifier({ username: "orga" }, 7)).toBe(false);
  });
});

describe("mode support", () => {
  const support = { id: 1, is_staff: true, is_superuser: true, mode_support: true };

  it("ouvre tous les tournois au superuser qui l'a activé", () => {
    expect(peutModifier(support, 7)).toBe(true);
    expect(estOrganisateur(support, 7)).toBe(true);
    expect(peutEditer(support, 7, null)).toBe(true);
  });

  it("laisse un tournoi clôturé en lecture seule", () => {
    expect(peutEditer(support, 7, "2026-11-18T10:00:00Z")).toBe(false);
  });

  it("ne change rien quand le mode est éteint", () => {
    expect(peutModifier({ ...support, mode_support: false }, 7)).toBe(false);
  });
});

describe("co-organisateurs", () => {
  it("peuvent modifier et éditer tant que le tournoi est ouvert", () => {
    expect(peutModifier({ id: 3 }, 7, [3, 4])).toBe(true);
    expect(peutEditer({ id: 3 }, 7, null, [3])).toBe(true);
    expect(peutEditer({ id: 3 }, 7, "2026-11-18T10:00:00Z", [3])).toBe(false);
  });

  it("ne comptent pas comme l'organisateur et n'ouvrent rien aux autres", () => {
    expect(estOrganisateur({ id: 3 }, 7)).toBe(false);
    expect(peutModifier({ id: 5 }, 7, [3])).toBe(false);
    expect(peutModifier(null, 7, [3])).toBe(false);
  });
});
