import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/shipwreck/changelog";
import { SHIPWRECK_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={SHIPWRECK_MENU} changelog={CHANGELOG} />;
}
