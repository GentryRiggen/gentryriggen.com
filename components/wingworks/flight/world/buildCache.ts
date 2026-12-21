import { BufferAttribute, BufferGeometry } from "three";

/**
 * What the islands are built from (land and building vertices, the sea's
 * depth bytes, where every tree stands) is the same every time, so it is
 * worked out once per page load and kept here, per world. Each Fly (a new
 * canvas) and each visit to the hangar then only wraps those arrays in new
 * GPU objects, which it disposes when it goes.
 */
const CACHE = new WeakMap<object, Map<string, unknown>>();

/** `build()`'s result for this world and key, built the first time only. */
export function once<T>(world: object, key: string, build: () => T): T {
  let byKey = CACHE.get(world);
  if (!byKey) {
    byKey = new Map();
    CACHE.set(world, byKey);
  }
  if (byKey.has(key)) return byKey.get(key) as T;
  const made = build();
  byKey.set(key, made);
  return made;
}

/** Shapes that depend on no world (a tree, the windmill's sails). */
const SHAPES = new Map<() => BufferGeometry, BufferGeometry>();

/** A shape's geometry, built the first time only (never drawn itself). */
export function shape(make: () => BufferGeometry): BufferGeometry {
  let g = SHAPES.get(make);
  if (!g) {
    g = make();
    SHAPES.set(make, g);
  }
  return g;
}

/**
 * A new geometry on the template's own arrays: nearly free, and disposing
 * it frees only its GPU buffers, leaving the arrays for the next one.
 */
export function share(template: BufferGeometry): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, a] of Object.entries(template.attributes)) {
    if (!(a instanceof BufferAttribute))
      throw new Error(`wingworks: can't share interleaved ${name}`);
    g.setAttribute(
      name,
      new BufferAttribute(a.array, a.itemSize, a.normalized)
    );
  }
  const index = template.index;
  if (index) g.setIndex(new BufferAttribute(index.array, 1));
  for (const grp of template.groups)
    g.addGroup(grp.start, grp.count, grp.materialIndex);
  if (template.boundingSphere)
    g.boundingSphere = template.boundingSphere.clone();
  if (template.boundingBox) g.boundingBox = template.boundingBox.clone();
  return g;
}
