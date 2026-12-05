import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PianoDiagram } from "./PianoDiagram";

it("rend un schéma interactif et identifiable côté serveur sans contexte WebGL", () => {
  const diagram = renderToStaticMarkup(<PianoDiagram instrument="grand" preset="profile" zoom={1} />);
  expect(diagram).toContain('aria-label="Schéma interactif · Piano à queue"');
  expect(diagram).toContain('role="button" tabindex="0" aria-label="Marteau"');
  expect(diagram).toContain('aria-label="Bâton d’échappement"');
  expect(diagram).not.toContain("<canvas");
});
