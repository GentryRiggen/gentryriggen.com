import { DARE_IDS } from "@/lib/floodgate/dareIds";
import {
  FIND_IDS,
  VALLEY_IDS,
  type DareId,
  type FindId,
  type ValleyId,
} from "@/lib/floodgate/types";

/** Taken in the game itself. */
const DIR = "/floodgate-art/v1";
export const valleyPicture = (id: ValleyId) => `${DIR}/${id}.webp`;
export const findPicture = (id: FindId) => `${DIR}/find-${id}.webp`;
export const darePicture = (id: DareId) => `${DIR}/dare-${id}.webp`;

/** For the offline worker. */
export const ALL_PICTURES: readonly string[] = [
  ...VALLEY_IDS.map(valleyPicture),
  ...FIND_IDS.map(findPicture),
  ...DARE_IDS.map(darePicture),
];
