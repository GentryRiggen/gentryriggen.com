import type { ReactNode } from "react";
import type { ServiceFile } from "@/lib/hardpoint/file/file";
import ScreenHeader from "../menu/ScreenHeader";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import FileView, { type FileOwner } from "./FileView";

interface FileScreenProps {
  title: string;
  owner: FileOwner;
  file: ServiceFile;
  isYours?: boolean;
  onBack: () => void;
  /** Anything on the right of the header. */
  children?: ReactNode;
}

/** A service file as a screen of its own (0.101.0). */
export default function FileScreen({
  title,
  owner,
  file,
  isYours,
  onBack,
  children,
}: FileScreenProps) {
  return (
    <main
      data-testid="hp-file-screen"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:max-w-xl md:max-w-5xl md:gap-5">
        <ScreenHeader title={title} onBack={onBack}>
          {children}
        </ScreenHeader>
        <div className="-mt-1 min-h-0 flex-1 overflow-y-auto pb-4">
          <FileView owner={owner} file={file} isYours={isYours} />
        </div>
      </div>
    </main>
  );
}
