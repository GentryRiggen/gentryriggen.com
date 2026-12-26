import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/wingworks/changelog";
import { WINGWORKS_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={WINGWORKS_MENU} changelog={CHANGELOG} />;
}
