import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/bug-safari/changelog";
import { BUG_SAFARI_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={BUG_SAFARI_MENU} changelog={CHANGELOG} />;
}
