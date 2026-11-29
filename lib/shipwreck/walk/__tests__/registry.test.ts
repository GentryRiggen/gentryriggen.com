import { interiorFor } from "../../interior";
import { BRITANNIC_INTERIOR } from "../../interior/britannic";
import { CONCORDIA_INTERIOR } from "../../interior/concordia";
import { withInterior } from "../../interior/merge";
import { TITANIC_INTERIOR } from "../../interior/titanic";
import type { ShipId } from "../../ships/types";
import {
  BRITANNIC_WALK,
  CARPATHIA_WALK,
  LUSITANIA_WALK,
  TITANIC_WALK,
  walkMapFor,
} from "..";

describe("walk registry", () => {
  it("merges the Titanic's interior once", () => {
    const map = walkMapFor("titanic");
    expect(map).toEqual(withInterior(TITANIC_WALK, TITANIC_INTERIOR));
    expect(walkMapFor("titanic")).toBe(map);
  });

  it("leaves the other ships' deck maps as they are (the Britannic's merged)", () => {
    expect(walkMapFor("lusitania")).toBe(LUSITANIA_WALK);
    expect(walkMapFor("carpathia")).toBe(CARPATHIA_WALK);
    expect(walkMapFor("britannic")).toEqual(
      withInterior(BRITANNIC_WALK, BRITANNIC_INTERIOR)
    );
  });

  it("has interiors for the Titanic, the Britannic and the Concordia (her pool hall) only", () => {
    expect(interiorFor("titanic")).toBe(TITANIC_INTERIOR);
    expect(interiorFor("concordia")).toBe(CONCORDIA_INTERIOR);
    expect(interiorFor("britannic")).toBe(BRITANNIC_INTERIOR);
    for (const id of [
      "lusitania",
      "carpathia",
      "edmund-fitzgerald",
      "poseidon",
    ] as ShipId[])
      expect(interiorFor(id)).toBeNull();
  });
});
