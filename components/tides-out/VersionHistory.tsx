import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/tides-out/changelog";
import { TIDES_OUT_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={TIDES_OUT_MENU} changelog={CHANGELOG} />;
}
