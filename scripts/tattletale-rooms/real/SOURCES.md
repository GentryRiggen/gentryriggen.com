# Where Gran's real room comes from

Everything scanned is from [Poly Haven](https://polyhaven.com), under
[CC0](https://polyhaven.com/license) (public domain: no credit is asked for).
`sources.json` is the list the scripts read; this is the same list to look at.

## Models that stay where they are

- [sofa_03](https://polyhaven.com/a/sofa_03)
- [ArmChair_01](https://polyhaven.com/a/ArmChair_01)
- [vintage_grandfather_clock_01](https://polyhaven.com/a/vintage_grandfather_clock_01)
- [tea_set_01](https://polyhaven.com/a/tea_set_01)
- [vintage_oil_lamp](https://polyhaven.com/a/vintage_oil_lamp)
- [round_wooden_table_02](https://polyhaven.com/a/round_wooden_table_02)
- [Rockingchair_01](https://polyhaven.com/a/Rockingchair_01)
- [side_table_tall_01](https://polyhaven.com/a/side_table_tall_01)
- [GothicCommode_01](https://polyhaven.com/a/GothicCommode_01)
- [small_wooden_table_01](https://polyhaven.com/a/small_wooden_table_01)
- [carved_wooden_elephant](https://polyhaven.com/a/carved_wooden_elephant)
- [brass_candleholders](https://polyhaven.com/a/brass_candleholders)
- [alarm_clock_01](https://polyhaven.com/a/alarm_clock_01)
- [fancy_picture_frame_01](https://polyhaven.com/a/fancy_picture_frame_01)
- [fancy_picture_frame_02](https://polyhaven.com/a/fancy_picture_frame_02)
- [hanging_picture_frame_03](https://polyhaven.com/a/hanging_picture_frame_03)
- [ornate_mirror_01](https://polyhaven.com/a/ornate_mirror_01)
- [lantern_chandelier_01](https://polyhaven.com/a/lantern_chandelier_01)
- [concrete_cat_statue](https://polyhaven.com/a/concrete_cat_statue)
- [spinning_wheel_01](https://polyhaven.com/a/spinning_wheel_01)
- [brass_goblets](https://polyhaven.com/a/brass_goblets)
- [brass_pot_01](https://polyhaven.com/a/brass_pot_01)
- [standing_picture_frame_01](https://polyhaven.com/a/standing_picture_frame_01)
- [round_spectacles](https://polyhaven.com/a/round_spectacles)

## Models that somebody can be (`kinds.py`)

- [painted_wooden_chair_02](https://polyhaven.com/a/painted_wooden_chair_02)
- [tea_set_01](https://polyhaven.com/a/tea_set_01)
- [mantel_clock_01](https://polyhaven.com/a/mantel_clock_01)
- [antique_ceramic_vase_01](https://polyhaven.com/a/antique_ceramic_vase_01)
- [throw_pillows_01](https://polyhaven.com/a/throw_pillows_01)
- [rubber_boots](https://polyhaven.com/a/rubber_boots)
- [wooden_stool_01](https://polyhaven.com/a/wooden_stool_01)
- [horse_statue_01](https://polyhaven.com/a/horse_statue_01)
- [potted_plant_02](https://polyhaven.com/a/potted_plant_02)
- [rubber_duck_toy](https://polyhaven.com/a/rubber_duck_toy)
- [watering_can_metal_01](https://polyhaven.com/a/watering_can_metal_01)
- [wooden_broom](https://polyhaven.com/a/wooden_broom)
- [fishermans_hat](https://polyhaven.com/a/fishermans_hat)
- [wicker_basket_02](https://polyhaven.com/a/wicker_basket_02)

The other things to be are made in `kinds.py`. The globe wears a map by
`map.mjs`, from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
(public domain), by way of the `world-atlas` package.

## Materials

- floor: [old_wooden_floor_02](https://polyhaven.com/a/old_wooden_floor_02)
- walnut: [european_walnut_veneer_04](https://polyhaven.com/a/european_walnut_veneer_04)
- brick: [castle_brick_02_red](https://polyhaven.com/a/castle_brick_02_red)
- plaster: [beige_wall_001](https://polyhaven.com/a/beige_wall_001)
- carpet: [dirty_carpet](https://polyhaven.com/a/dirty_carpet)
- velvet: [velour_velvet](https://polyhaven.com/a/velour_velvet)
- linen: [rough_linen](https://polyhaven.com/a/rough_linen)

## Made here, by `art.mjs`

The rug (knot by knot), the willow wallpaper, the book spines, the garden in the
window, and Gran's crocheted blanket with its wools. Everything else in the room
(walls, mouldings, fireplace, bookcases, lamps, curtains) is built in Blender by
`kit.py` and `room.py`.

## Making it again

Needs Blender 5.2 and a working folder outside the repo.

```bash
export ROOM_WORK=~/somewhere/outside
cd scripts/tattletale-rooms/real
node fetch.mjs                       # downloads, a few hundred MB
node art.mjs && node atlas.mjs       # pictures
blender -b -P build.py -- preview all 1000 64    # a look, seconds a picture
blender -b -P kinds.py -- make && blender -b -P kinds.py -- sheet   # the things to be
blender -b -P kinds.py -- icons                  # and a small picture of each
blender -b -P build.py -- bake final             # draft, mid or final
blender -b -P rules.py                           # the room as the rules know it
node pack.mjs                        # into public/tattletale/rooms/real
node proof.mjs                       # with the dev server up: nobody can be told apart
```

`pack.mjs` needs `ktx2-encoder`, `@gltf-transform/core`, `/extensions`,
`/functions` and `meshoptimizer` installed in `$ROOM_WORK/nodework`; they are not
the site's dependencies. `public/tattletale/rooms/real/basis` is three.js's own
copy of the Basis transcoder (Apache 2.0).
