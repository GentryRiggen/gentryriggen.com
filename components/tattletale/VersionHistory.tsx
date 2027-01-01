import GameVersions from "@/components/game-kit/menu/GameVersions";
import { CHANGELOG } from "@/lib/tattletale/changelog";
import { TATTLETALE_MENU } from "./menuLook";

export default function VersionHistory() {
  return <GameVersions look={TATTLETALE_MENU} changelog={CHANGELOG} />;
}
