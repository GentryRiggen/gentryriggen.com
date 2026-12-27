import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/plane-builder/changelog";
import { PLANE_BUILDER_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={PLANE_BUILDER_MENU} changelog={CHANGELOG} />;
}
