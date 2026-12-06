import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { LocalePreference } from "./LocalePreference";
import { PianoDiagram } from "./PianoDiagram";

vi.mock("next/navigation", () => ({ usePathname: () => "/fr" }));

it("rend un schéma interactif et identifiable côté serveur sans contexte WebGL", () => {
  const diagram = renderToStaticMarkup(
    <LocalePreference initialLocale="fr">
      <PianoDiagram instrument="grand" preset="profile" zoom={1} />
    </LocalePreference>,
  );
  expect(diagram).toContain('aria-label="Schéma interactif · Piano à queue"');
  expect(diagram).toContain('role="button" tabindex="0" aria-label="Marteau"');
  expect(diagram).toContain('aria-label="Bâton d’échappement"');
  expect(diagram).not.toContain("<canvas");
});
