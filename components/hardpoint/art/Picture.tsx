import Image from "next/image";

interface PictureProps {
  src: string;
  width: number;
  height: number;
  className?: string;
  /** Load at once: it is on the first screen you see. */
  isPriority?: boolean;
}

/** One rendered picture (0.26.0). Decorative: taps go to what holds it. */
export default function Picture({
  src,
  width,
  height,
  className = "",
  isPriority = false,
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
      loading={isPriority ? undefined : "eager"}
      draggable={false}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
