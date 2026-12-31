import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/floodgate/changelog";
import { FLOODGATE_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={FLOODGATE_MENU} changelog={CHANGELOG} />;
}
