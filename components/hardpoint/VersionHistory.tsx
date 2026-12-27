import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/hardpoint/changelog";
import { HARDPOINT_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={HARDPOINT_MENU} changelog={CHANGELOG} />;
}
