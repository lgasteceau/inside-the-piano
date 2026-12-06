import { LocaleMetadata } from "../../components/LocalePreference";
import { PianoLab } from "../../components/PianoLab";

export default function LabLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <LocaleMetadata />
      <PianoLab />
      {children}
    </>
  );
}
