// Reuse the reference's isolated Chrome launch and viewport assertions.
process.env.GRAND_PORT ||= "5612";
const tools = await import("../grand/browser.mjs");
export const {
  home,
  desktop,
  tablet,
  mobile,
  destination,
  save,
  launch,
  settle,
  open,
  renderer,
  identical,
} = tools;

// Include the lens roll for all proofs of a camera match.
export async function camera(page) {
  return {
    ...(await tools.camera(page)),
    orientation: await page.evaluate(() => window.study.read().orientation),
  };
}
