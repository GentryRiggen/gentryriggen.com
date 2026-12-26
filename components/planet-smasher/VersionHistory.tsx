import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/planet-smasher/changelog";
import { PLANET_SMASHER_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={PLANET_SMASHER_MENU} changelog={CHANGELOG} />;
}
