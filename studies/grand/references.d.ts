declare module "study:current" {
  export function Reference(props: {
    model: import("../../src/components/anatomy/anatomy-render").ModelState;
  }): import("react").ReactElement;
}
declare module "study:first" {
  export { Reference } from "study:current";
}
declare module "*.woff2";
