export const MATERIALS = {
  maple: { color: "#cda675", roughness: 0.71, metalness: 0 },
  mapleDark: { color: "#a77a4f", roughness: 0.76, metalness: 0 },
  spruce: { color: "#e5c992", roughness: 0.83, metalness: 0 },
  spruceGrain: { color: "#cdb17d", roughness: 0.86, metalness: 0 },
  whiteFelt: { color: "#f3e8d8", roughness: 0.96, metalness: 0 },
  redFelt: { color: "#9b3d42", roughness: 0.96, metalness: 0 },
  brass: { color: "#b58a46", roughness: 0.38, metalness: 0.68 },
  steel: { color: "#939aa0", roughness: 0.36, metalness: 0.74 },
  copper: { color: "#ac6947", roughness: 0.48, metalness: 0.58 },
  ebony: { color: "#322824", roughness: 0.5, metalness: 0 },
  ivory: { color: "#fffdf9", roughness: 0.45, metalness: 0 },
  structure: { color: "#4a3728", roughness: 0.79, metalness: 0 },
  case: { color: "#4b3329", roughness: 0.7, metalness: 0 },
} as const;

export type MaterialName = keyof typeof MATERIALS;
