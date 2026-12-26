import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/flamelings/changelog";
import { FLAMELINGS_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={FLAMELINGS_MENU} changelog={CHANGELOG} />;
}
