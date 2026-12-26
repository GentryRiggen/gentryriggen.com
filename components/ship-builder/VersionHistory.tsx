import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/ship-builder/changelog";
import { SHIP_BUILDER_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={SHIP_BUILDER_MENU} changelog={CHANGELOG} />;
}
