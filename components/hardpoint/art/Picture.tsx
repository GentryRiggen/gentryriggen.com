import Image from "next/image";

interface PictureProps {
  src: string;
  width: number;
  height: number;
  className?: string;
  /** Load at once: it is on the first screen you see. */
  isPriority?: boolean;
  /** The file isn't there (a paint not rendered yet). */
  onError?: () => void;
  /** Load only if shown: one of a tall and wide pair. */
  isLazy?: boolean;
}

/** One rendered picture (0.28.0). Decorative: taps go to what holds it. */
export default function Picture({
  src,
  width,
  height,
  className = "",
  isPriority = false,
  onError,
  isLazy = false,
}: PictureProps) {
  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      unoptimized
      width={width}
      height={height}
      priority={isPriority}
      loading={isPriority ? undefined : isLazy ? "lazy" : "eager"}
      draggable={false}
      onError={onError}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
