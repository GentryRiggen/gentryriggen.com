import Icon, { type IconName } from "./Icon";

interface RoundFaceProps {
  icon: IconName;
  /** One short word under the picture; leave it out for the picture alone. */
  word?: string;
}

/** What a 64 px round button shows: its picture and the word for it (1.73). */
export default function RoundFace({ icon, word }: RoundFaceProps) {
  if (!word) return <Icon name={icon} className="size-8" />;
  return (
    <span className="flex flex-col items-center gap-0.5">
      <Icon name={icon} className="size-7" />
      <span aria-hidden="true" className="text-xs font-semibold leading-none">
        {word}
      </span>
    </span>
  );
}
