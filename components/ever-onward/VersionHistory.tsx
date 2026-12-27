import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/ever-onward/changelog";
import { EVER_ONWARD_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={EVER_ONWARD_MENU} changelog={CHANGELOG} />;
}
