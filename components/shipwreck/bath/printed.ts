import {
  createTitanicModel,
  type TitanicModel,
} from "@/components/shipwreck/model/shipModel";
import { resolveLivery, type ShipSpec } from "@/lib/shipwreck/ships/types";
import type { ShipStyle } from "@/lib/shipwreck/style";
import { printShip, type PrintUniforms, type WaterUniforms } from "./look";

/** Her model, printed in plastic: whole, or in two halves at `breakX`. */
export function buildPrinted(
  spec: ShipSpec,
  breakX: number | null,
  livery: string | undefined,
  style: ShipStyle | undefined,
  print: PrintUniforms,
  water: WaterUniforms
): TitanicModel {
  // The middle tier: her fine rails and wires would never print anyway.
  const model = createTitanicModel(spec, { quality: "medium", breakX });
  const paint = resolveLivery(spec, livery ?? null);
  if (paint !== null) model.handles.setLivery(paint);
  if (style) model.handles.setStyle(style);
  model.handles.setPower(0);
  printShip(model.handles.root, print, water);
  return model;
}
