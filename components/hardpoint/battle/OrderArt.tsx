import type { OrderId } from "@/lib/hardpoint/battle/types";
import { orderArt } from "../art/art";
import Picture from "../art/Picture";
import { useSideFaction } from "./PaintContext";

interface OrderArtProps {
  order: OrderId;
  className?: string;
}

/** An order's card art: rendered, square, on black. */
export default function OrderArt({ order, className = "" }: OrderArtProps) {
  const side = useSideFaction();
  return (
    <Picture
      src={orderArt(order, side)}
      width={480}
      height={480}
      className={`object-cover ${className}`}
    />
  );
}
