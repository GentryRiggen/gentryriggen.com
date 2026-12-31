import { QuietButton } from "../ink/Buttons";
import Drawing from "../ink/Drawing";
import { useStray } from "../useStray";

/** On board, from a child's home. */
export default function BoatButton({
  onOpen,
  className = "",
}: {
  onOpen: () => void;
  className?: string;
}) {
  const isStray = useStray();
  return (
    <QuietButton
      onClick={() => {
        if (!isStray()) onOpen();
      }}
      className={`shrink-0 ${className}`}
    >
      <Drawing of="boat" pen={5} className="w-8 shrink-0 sm:w-9" />
      My boat
    </QuietButton>
  );
}
