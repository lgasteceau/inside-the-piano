import { PianoLab } from "../../components/PianoLab";

export default function LabLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <><PianoLab />{children}</>;
}
