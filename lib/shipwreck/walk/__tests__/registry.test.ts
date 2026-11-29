import { interiorFor } from "../../interior";
import { BRITANNIC_INTERIOR } from "../../interior/britannic";
import { CARPATHIA_INTERIOR } from "../../interior/carpathia";
import { CONCORDIA_INTERIOR } from "../../interior/concordia";
import { FITZGERALD_INTERIOR } from "../../interior/fitzgerald";
import { LUSITANIA_INTERIOR } from "../../interior/lusitania";
import { POSEIDON_INTERIOR } from "../../interior/poseidon";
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

  it("leaves the other ships' deck maps as they are (the Britannic's and the Lusitania's merged)", () => {
    expect(walkMapFor("carpathia")).toEqual(
      withInterior(CARPATHIA_WALK, CARPATHIA_INTERIOR)
    );
    expect(walkMapFor("britannic")).toEqual(
      withInterior(BRITANNIC_WALK, BRITANNIC_INTERIOR)
    );
    expect(walkMapFor("lusitania")).toEqual(
      withInterior(LUSITANIA_WALK, LUSITANIA_INTERIOR)
    );
  });

  it("has interiors for the Titanic, the Britannic, the Lusitania, the Carpathia, the Concordia (her pool hall), the Fitzgerald and the Poseidon (her ballroom) only", () => {
    expect(interiorFor("titanic")).toBe(TITANIC_INTERIOR);
    expect(interiorFor("concordia")).toBe(CONCORDIA_INTERIOR);
    expect(interiorFor("britannic")).toBe(BRITANNIC_INTERIOR);
    expect(interiorFor("lusitania")).toBe(LUSITANIA_INTERIOR);
    expect(interiorFor("carpathia")).toBe(CARPATHIA_INTERIOR);
    expect(interiorFor("fitzgerald")).toBe(FITZGERALD_INTERIOR);
    expect(interiorFor("poseidon")).toBe(POSEIDON_INTERIOR);
    expect(interiorFor("noWalk" as ShipId)).toBeNull();
  });
});
