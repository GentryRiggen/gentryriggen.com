// Who and what is painted (0.71.0), in words for the image model. Every
// picture of someone is painted from their reference sheet (refs/), so
// the same person or machine holds across moods, stages and cards.

export const STYLE = `Style: painted digital illustration like premium collectible card game art (Gwent, The Elder Scrolls: Legends): confident painterly brushwork, dramatic soft light, rich believable detail, adult and grounded. Design language from the film Oblivion (2013) and Titanfall 2: sleek clean high technology, off-white ceramic armour panels with dense panel lines, small hatches and thin decals over a dark gunmetal and graphite frame, brushed steel actuators, black carbon under-plates, smoked glass, slightly worn edges; thin glowing lines of accent light used boldly but sparingly. Not military: no camouflage, no stencilled army text, no rust, no guns pointed at the viewer, no gore. No text, no letters, no logos, no border, no card frame, no watermark.`;

/** Each side's light, and the ground its pictures stand on. */
export const SIDES = {
  brass: {
    hex: "#f2c14e",
    light: "warm gold (#f2c14e)",
    ground:
      "a terraced farmland valley at golden hour, a slender white relay spire in the distance, long view, soft haze",
  },
  rattlers: {
    hex: "#ff4d3d",
    light: "signal coral-red (#ff4d3d)",
    ground:
      "windswept ocean cliffs above a long pale beach, surf and spray, bright afternoon sky",
  },
  quiet: {
    hex: "#9b7bff",
    light: "cold violet (#9b7bff)",
    ground:
      "a misty still lake in a pine forest at dawn, a drowned white tower standing in the water",
  },
  overwatch: {
    hex: "#3fd8ff",
    light: "bright cyan (#3fd8ff)",
    ground:
      "a snow ridge high above a sea of clouds, a glass observatory dome on the ridge, clear cold light",
  },
};

/**
 * The commanders. Nobody's face is ever seen: helmets, visors and hoods
 * stay on. Women read as women by build and hair, men by a broad-shouldered
 * build; Rattle is neither.
 */
export const COMMANDERS = {
  brix: {
    side: "rattlers",
    person:
      "Sergeant Brix, a big broad-shouldered man in his fifties, a scrapyard lay preacher. A rounded salvaged helmet with two round brass-rimmed goggle lenses glowing coral-red and a short respirator snout; a long coral-red preacher's stole hangs round his neck over a heavy patched canvas work coat with welded armour plates on the shoulders; a tool belt with a welding torch; thick work gloves.",
    walker:
      "Junkyard Saint: a stocky barrel-chested Walker of mismatched salvaged plates, a round goggle-eyed head like its pilot's helmet, short exhaust stacks on its back, and a salvage crane arm on one shoulder with a big round magnet hanging from it.",
  },
  okoro: {
    side: "quiet",
    person:
      "Captain Okoro, a tall lean broad-shouldered man, a spy who deals in smoke and mirrors. A smooth egg-shaped helmet whose whole front is one mirror-chrome visor with a faint violet line across it; a long grey hooded cloak of layered soft fabric over a slim dark armoured suit; weighted cloth strips hang from his belt; gloved hands.",
    walker:
      "Nobody Home: a tall slender Walker draped in long strips of weighted grey cloth and a deep cowl behind its head, a smooth mirror-faced egg-shaped head like its pilot's helmet, thin violet light seams.",
  },
  rook: {
    side: "brass",
    person:
      "Major Rook, a woman in her forties with a woman's figure, the Legion's precise clerk-officer, who walks with a slim black cane. A helmet crowned with small square crenellations like a castle tower, a narrow glowing gold visor slit; her dark hair in a neat bun at the nape below the helmet; a long tailored ivory and charcoal coat buttoned to the throat, a ledger satchel on a strap.",
    walker:
      "The Keep: a broad heavy-set Walker like a walking castle, a crenellated tower-shaped head like its pilot's helmet, a small fortified tower on each shoulder and a slab of wall plate across its back, gold light seams.",
  },
  harrow: {
    side: "overwatch",
    person:
      "Colonel Harrow, a lean weathered woman in her fifties with a woman's figure, a tracker. A close-fitting helmet with two tall swept-back antenna fins like a hound's ears and one large round cyan telescopic lens over her right eye; a long silver-grey braid falling from under the helmet; a long hooded field coat in pale grey over a fitted armoured vest; binoculars on her chest.",
    walker:
      "Long Look: a lean long-legged hunting Walker with a hound-eared head and one big round cyan lens like its pilot's helmet, carrying a rail gun longer than the Walker is wide on its shoulder.",
  },
  varga: {
    side: "overwatch",
    person:
      "General Varga, a broad-chested powerful man in his sixties, a general who fights with drones. A helmet with a tall swept white crest fin and a wide cyan visor; a heavy white armoured greatcoat with a high collar; two small sleek white drones with cyan lights hover by his shoulder.",
    walker:
      "The Flock: a powerful upright Walker with a tall-crested head like its pilot's helmet and a rack on its back launching three small white drones with lit rotors.",
  },
  kessra: {
    side: "brass",
    person:
      "Warlord Kessra, a tall athletic woman in her forties with a woman's figure, a mountain warlord. A sleek closed white ceramic helmet with a narrow vertical T-shaped visor slit glowing coral-red; rising from the helmet's crown a tall fan of five swept-back white blade fins like a fortress crown; a long dark braided ponytail falls from the back of the helmet; a fitted pale ceramic armoured cuirass over a charcoal suit, a dark grey high-collared long coat with heavy folds and a deep red inner lining, a harness with brushed metal buckles, armoured gauntlets.",
    walker:
      "Last Fortress: a tall imposing Walker, its head crowned like its pilot's helmet with a fan of white blade fins, and on its back a great fan of long white war blades spread from a turning hub like a crown of swords, gold light seams.",
  },
  vane: {
    side: "brass",
    person:
      "Marshal Vane, a tall lean upright old man in his seventies, old money and old army. A sleek helmet shaped like a high peaked officer's cap with a gold visor band hiding his face; a long ivory greatcoat with a heavy charcoal fur-lined mantle over the shoulders, gold buttons and thin gold piping, leather gloves holding a slim silver-topped walking stick.",
    walker:
      "Grand Finale: a tall stately Walker with a peaked-cap head like its pilot's helmet, a heavy mantle of layered plates over its shoulders and a long torn half-cape of dark fabric hanging behind, gold light seams.",
  },
  rattle: {
    side: "rattlers",
    person:
      "Boss Rattle, an androgynous wiry person in their twenties, loud leader of a scavenger crew (neither clearly a man nor a woman). A helmet with a tall mohawk crest of coral-red light fibres and a black grille faceplate; a cropped patchwork jacket of salvaged armour pieces with short metal studs on the shoulders, a chain slung across the body, fingerless gloves.",
    walker:
      "Klaxon: a lean aggressive Walker with a mohawk-crested head like its pilot's helmet, two curved horns, studded shoulders and a heavy chain across its back, coral-red light seams.",
  },
  wren: {
    side: "quiet",
    person:
      "Wren, a woman in her late twenties with a woman's figure, who uses a sleek modern powered wheelchair (always shown seated in it). A deep soft hood over a smooth dark visor with two small violet lights for eyes; long red-brown hair falling from under the hood over her shoulder; a radio headset with a thin antenna; a layered soft grey cloak over a dark suit; a handheld radio in her lap.",
    walker:
      "Pin Drop: a slim quiet Walker with a hooded head and two small violet eye lights like its pilot's visor, and four long ribbed wings folded on its back, torn at the edges, a small eye-light on each.",
  },
  pell: {
    side: "overwatch",
    person:
      "Director Pell, a neat precise woman in her forties with a woman's figure, who runs every camera. A square white helmet whose face is a cluster of seven round camera lenses glowing cyan, a short pale blonde bob below it; a crisp white high-collared long coat, a tablet held in one hand.",
    walker:
      "Good Behaviour: a pale grey upright Walker with a square many-lensed camera head like its pilot's helmet, and a tall mast on its back carrying a dish, a yagi antenna and whip aerials.",
  },
  ratchet: {
    side: "rattlers",
    person:
      "Corporal Ratchet, a wiry young woman in her early twenties with a woman's figure, a street racer who strips Walkers for speed. A low streamlined racing helmet with a single wide wraparound visor glowing coral-red and two short swept-back fins; a short choppy bleached-white ponytail sticking out of the back; a cropped coral-red and white racing jacket covered in patched sponsor-style shapes with no letters, armoured knee pads, fingerless driving gloves, a ring of keys on her belt.",
    walker:
      "Burnout: a lean low-slung sprinting Walker built for speed, a streamlined racing-helmet head with a wraparound visor like its pilot's, long reverse-jointed legs, two big exhaust pipes curving up from its hips, coral-red light seams and racing stripes worn half off.",
  },
  teller: {
    side: "quiet",
    person:
      "Teller, a tall broad-shouldered ruggedly handsome man in his late forties with an athlete's build, a narrow waist and strong arms, a late-night pirate radio host who jams every band. A rounded helmet like a pair of big padded studio headphones joined over a smooth dark visor with one thin violet line; the visor covers his whole face, only short salt-and-pepper hair showing at the neck; a fitted dark charcoal suit under an open padded grey jacket that sits well on his shoulders, a microphone on a short boom at his chin, coils of cable over one shoulder, a battered portable radio receiver on a strap.",
    walker:
      "Dead Air: a heavy hunched Walker with a broad headphone-shaped head and a smooth dark visor like its pilot's helmet, a forest of thin whip aerials and two dish antennas on its back, cables hanging in loops, faint violet light seams.",
  },
  odell: {
    side: "brass",
    person:
      "Sergeant-Major Odell, a tall powerfully built man in his fifties, a broad chest, an athlete's shoulders and a narrow waist, a handsome silver fox and the drill instructor who trained a generation. A polished helmet shaped like a campaign hat with a wide flat brim and a narrow glowing gold visor under it; the helmet has a full smooth face plate under the visor so none of his face shows, only short silver hair at the neck; a crisp tailored ivory tunic with gold piping cut close to his frame and a row of small medals, a short swagger stick under one arm, a brass whistle on a chain.",
    walker:
      "Parade Rest: a squat immensely solid Walker with a wide-brimmed campaign-hat head and a gold visor slit like its pilot's helmet, a great long-barrelled howitzer on its back and ammunition drums on its hips, gold light seams, polished to a shine.",
  },
  imre: {
    side: "overwatch",
    person:
      "Lieutenant Imre, a tall lean athletic young man in his early twenties with broad shoulders and a swimmer's build, a drone pilot who flies a swarm. A smooth white helmet with a wide cyan visor and a ring of tiny cyan pinhole lights around it like a crown of stars; dark curly hair escaping at the neck; a fitted white padded flight jacket with the sleeves pushed up over strong forearms, a controller with two thumbsticks clipped to his chest, a small drone perched on his shoulder like a bird.",
    walker:
      "Hive: a tall slim Walker with a round white head ringed with small cyan lights like its pilot's helmet, its back and shoulders a honeycomb of open hexagonal drone bays with dozens of tiny white drones settling into them, cyan light seams.",
  },
  gristle: {
    side: "rattlers",
    person:
      "Ma Gristle, a striking strong woman in her late forties with a woman's figure, curvy and athletic with powerful shoulders, the boss of a quarry demolition crew. A dented heavy blast helmet with a thick smoked visor glowing coral-red and a little lamp on the brow; long thick dark braids streaked with silver hanging from under it; a fitted quilted blast vest over a close knitted top, a bandolier of red charges across her chest, a detonator box on a strap at her hip, a half-finished knitted scarf trailing from a pocket.",
    walker:
      "Short Fuse: a broad squat quarry Walker with a dented blast-helmet head and a lamp on its brow like its pilot's helmet, a huge rock-breaker arm on one side, racks of red demolition charges on its back, coral-red light seams, scorched and dusty.",
  },
  hollis: {
    side: "quiet",
    person:
      "Keeper Hollis, a tall slender elegant woman in her early forties with a woman's figure and long legs, keeper of the Quiet's archive of every voice they ever overheard. A tall narrow hood over a smooth dark visor with a soft violet glow like a lamp behind paper; long straight platinum-silver hair falling from the hood over one shoulder; a long fitted dark grey coat that follows her waist, covered in small pockets with no letters, a tall slim lantern in one hand, rolls of punched tape hanging from her belt.",
    walker:
      "Lost Property: a tall gaunt Walker with a narrow hooded head and a soft violet visor like its pilot's, carrying a great tower of small drawers and shelves on its back like a walking archive, long strips of punched tape trailing in the wind, faint violet light seams.",
  },
};

/** Expressions: body language and the visor light only. */
export const MOODS = {
  smug: "smug and sure: arms folded or one hand on the hip, head tilted slightly back, shoulders relaxed, the visor light calm and steady.",
  gloat:
    "gloating in victory: chin raised, one hand held out palm up as if to say that is all you had, the visor light bright.",
  angry:
    "angry: leaning toward the viewer, one fist clenched, cloth flaring in a gust, the visor light blazing hot.",
  rattled:
    "rattled, shaken by a heavy hit: half a step back, one hand raised to the side of the helmet, a few sparks drifting from a scorched plate, the visor light flickering.",
  defeated:
    "defeated but dignified: head bowed, shoulders lowered, one hand pressed to a cracked plate, thin smoke rising, the visor light dim and grey.",
};

/** Your Walker, Old Thunder, at each stage of the rebuild. */
export const YOUR_WALKER =
  "Old Thunder: a tall slim athletic Walker, long legs with reverse-jointed digitigrade shins and hydraulic pistons at the knees, a narrow waist with an exposed graphite spine and cable runs, a compact armoured head with one wide band of dark smoked glass, broad layered shoulder plates, long arms.";

export const STAGES = {
  wreck:
    "Stage: WRECK. It lies collapsed face down and broken, its right arm torn away, white plates missing showing the dark frame, its light almost dark with a faint flicker in the core.",
  standing:
    "Stage: STANDING. It stands upright, half-built: the graphite frame and legs bare and exposed, only a few mismatched dented white plates fitted on the chest and one shoulder, its light faint.",
  armoured:
    "Stage: ARMOURED. It stands upright, fully fitted with its clean off-white armour plates exactly as in the reference, its light seams glowing.",
  armed:
    "Stage: ARMED. It stands upright, fully armoured exactly as in the reference, carrying a long slim rail cannon on its right forearm and a compact missile pod on its left shoulder, its light seams glowing.",
  warlord:
    "Stage: WARLORD. It stands tall, fully armoured exactly as in the reference with its rail cannon and missile pod, crowned with two swept-back white horn blades on its head, long blade fins on its shoulders and thin brushed gold trim on the plate edges; imposing and majestic, its light seams bright.",
};

/** You, small beside your Walker: him or her. */
export const PILOT = {
  him: "a tall, ruggedly handsome man pilot with a powerful muscular build, broad shoulders, a strong chest, big arms and a narrow waist, in a fitted white flight jacket with a grey harness, dark trousers and boots, a white helmet with a dark visor, short dark hair at the neck",
  her: "a gorgeous woman pilot with a curvy hourglass figure, full hips, a full bust and a narrow waist, in a fitted white flight jacket with a grey harness, form-fitting dark trousers and boots, a white helmet with a dark visor, a long glossy blonde ponytail falling from under it",
};

/** The card mechs: smaller machines than a Walker. */
export const UNITS = {
  bulwark: [
    "brass",
    "a heavy walking mech that is a wall on legs: one huge tower shield carried in front and not much behind it, a squat body, short powerful reverse-jointed legs, a small sensor head peeking over the shield rim, a chevron of light on the shield",
  ],
  mortar: [
    "brass",
    "two fat mortar tubes on a squat tracked hull, angled up at the sky",
  ],
  artillery: [
    "brass",
    "a siege mech: four braced spider legs dug in under two very long barrels raised high",
  ],
  cathedral: [
    "brass",
    "a walking fortress-church on six legs: a tall spire, flying buttresses, lit tall windows glowing with light",
  ],
  breacher: [
    "brass",
    "a broad-backed mech swinging a wrecking hammer whose head is the size of a door",
  ],
  loader: [
    "brass",
    "a squat ammunition carrier mech, a small crane arm holding the next big shell",
  ],
  grudge: [
    "brass",
    "Grudge Engine: a furnace on legs, a caged glowing core in its chest, dented plates, heat shimmer",
  ],
  scout: [
    "rattlers",
    "a nimble chicken-walker: a wedge cockpit on reverse knees, two small guns",
  ],
  strider: [
    "rattlers",
    "all legs: a small hot-rod body caught mid-stride on long legs, big raked exhaust stacks",
  ],
  lancer: ["rattlers", "a hunched mech under a rail lance longer than it is"],
  wrecker: [
    "rattlers",
    "a demolition walker swinging a huge wrecking ball on a crane arm",
  ],
  scavenger: [
    "rattlers",
    "a bent little picker mech: one great claw, one lamp, a back full of salvaged scrap",
  ],
  chainGun: [
    "rattlers",
    "Chain Gun: a mech carrying six spinning barrels and a drum of shells on sturdy legs",
  ],
  ripsaw: [
    "rattlers",
    "a mech holding out two circular saws as tall as a man, a furnace glowing between them",
  ],
  decoy: [
    "quiet",
    "Holo Decoy: a blade-legged crouching mech with a needle gun, made entirely of translucent shimmering light, a hologram",
  ],
  stalker: [
    "quiet",
    "a blade-legged crouching hunter mech with a long needle for a gun",
  ],
  shade: [
    "quiet",
    "a tall thin mech with long plated skirts to the ground and a swept-back head",
  ],
  wraith: [
    "quiet",
    "a hovering stealth mech: a long draped shroud of segmented plates, one cold eye under a hood-like head plate, one long slim blade arm, nothing below the shroud but a shimmer",
  ],
  sleeper: [
    "quiet",
    "a mech folded over its own long sniper gun, hooded, one eye barely open",
  ],
  knife: [
    "quiet",
    "a thin fast runner mech, all blade: bladed arms and blade legs",
  ],
  picket: [
    "overwatch",
    "a sentry post: a sensor mast on three thin legs and a very long rifle",
  ],
  spotter: ["overwatch", "a slim walker that is mostly a big radar dish"],
  dronebay: [
    "overwatch",
    "Drone Bay: a hangar on legs, its bay lit, three small drones already flying out",
  ],
  hunterKiller: [
    "overwatch",
    "Hunter-Killer: a hovering gunship with no legs, one huge round lens over one long rail gun",
  ],
  fireControl: [
    "overwatch",
    "Fire Control: a command turret mech under a great dish, a thin laser beam reaching out to a target",
  ],
  railGun: [
    "overwatch",
    "Rail Gun: two rails as long as a street on a heavy mount, and a sight the size of a man",
  ],
  militia: [
    "neutral",
    "a plain foot-soldier mech: simple plate armour and one rifle",
  ],
  brawler: ["neutral", "a brawler mech: all big shoulders and huge fists"],
  // The field kit (0.91.0).
  bastion: [
    "brass",
    "Bastion: a broad squat fortress mech behind a curved slab of plate, a short heavy cannon in a turret on its back already swung round to fire, its feet dug into the ground",
  ],
  berserker: [
    "rattlers",
    "Berserker: a scarred, dented brawling mech hunched forward mid-charge, one arm a spiked piston fist, red-hot exhaust stacks roaring flame, warning lights blazing",
  ],
  hotrod: [
    "rattlers",
    "Hotrod: a low, light raider mech with big exhaust pipes and one cannon, skidding in sideways and already firing as it lands, dust thrown up behind it",
  ],
  ambusher: [
    "quiet",
    "Ambusher: a low crouching mech pressed flat in the reeds, a short heavy shotgun barrel poking out ahead, its back hung with dark camouflage netting",
  ],
  cutthroat: [
    "quiet",
    "Cutthroat: a slender hunched mech with two long hooked blades for arms, crouched to strike, one thin slit of light for an eye",
  ],
  marksman: [
    "overwatch",
    "Marksman: a lean upright sniper mech, its long rifle shouldered and steady, a tall scope glowing on top of the barrel",
  ],
  relay: [
    "overwatch",
    "Relay: a tall slim walking mast on four thin legs, its top a cluster of antennas and one bright beacon, a thin beam of light linking it to something far off",
  ],
  medic: [
    "neutral",
    "Field Medic: a compact support mech with two long folding service arms ending in welding heads, a big cross-shaped light on its back, spare plates stacked on its hips",
  ],
};

/**
 * The orders (0.73.0): the object or the effect itself, never a mech, so
 * an order never reads as another mech to play. Dusk light, so the glow
 * carries the picture.
 */
export const ORDER_LOOK =
  "No mech, no robot, no Walker and no person is the subject; at most a tiny distant silhouette. Low dusk light, so the glowing light carries the picture: intense, saturated and emissive, with a real glow and bloom.";

export const ORDERS = {
  barrage: [
    "brass",
    "Barrage, seen from the ground: from behind a low stone terrace wall, a sky full of bright glowing shell trails arcing overhead toward a far ridge, flashes of impact along the horizon",
  ],
  holdTheLine: [
    "brass",
    "Hold the Line: three tall ceramic tower shields planted edge to edge in the earth, each with a blazing chevron of light, one wall of light joining them as incoming fire bursts harmlessly against it",
  ],
  rangingShot: [
    "brass",
    "Ranging Shot: one shell streaking down from the sky, and a huge glowing targeting ring with fine tick marks laid across the far hillside where it will land",
  ],
  overcharge: [
    "rattlers",
    "Overcharge: a fusion coil, a tall upright reactor cylinder in a cage of white ceramic ribs, its stacked coils glowing white-hot, arcs of lightning leaping off it, bolted to a salvage sled on a cliff top",
  ],
  allIn: [
    "rattlers",
    "All-In: a salvo of fat salvaged rockets all launched at once, streaking low over a beach in a tight pack, long flaring exhaust flames and smoke trails behind them",
  ],
  getaway: [
    "rattlers",
    "Getaway: a heavy tow hook on a chain swinging up and away into the sky under a salvage hover rig, a burning signal flare on the empty cliff-top pad below, dust and skid marks where something was just lifted out",
  ],
  emp: [
    "quiet",
    "EMP: a small black pulse grenade hanging in the air at the centre of a bursting sphere of light, crackling arcs, a shock ring rippling across the still lake, the lamps on the shore going dark",
  ],
  blackout: [
    "quiet",
    "Blackout: a line of tall lamp posts and sensor masts across a misty lake, their lights snuffing out one after another into darkness, only the nearest still burning",
  ],
  rigged: [
    "quiet",
    "Rigged: a close-up of three compact demolition charges with blinking lights, wired together and clamped to a white armour plate, a thin detonator wire running off into the mist",
  ],
  turncoat: [
    "quiet",
    "Turncoat: a heavy gun turret on the lakeshore, glowing puppet strings of light dropping from the fog above and hauling its barrel round to face the wrong way",
  ],
  scan: [
    "overwatch",
    "Scan: a tall slim sensor mast on the ridge sweeping a wide fan of scanning light down across the valley, a glowing grid laid over the ground where the fan passes",
  ],
  orbitalLance: [
    "overwatch",
    "Orbital Lance: a single straight blinding beam of light from the sky striking the ground, a ring of shock and thrown snow spreading from the strike",
  ],
  tripwire: [
    "overwatch",
    "Tripwire: seen from ground level, two small sensor posts planted in the snow with one thin taut line of bright light strung low between them, frost on the posts",
  ],
  rerun: [
    "overwatch",
    "Rerun: three translucent glowing holographic playing cards standing in a row and fading one behind the other, a circular arrow of light looping round them, blank card faces",
  ],
  fieldRepair: [
    "neutral",
    "Field Repair: a compact repair rig, a folding service arm on a wheeled cart, its welding head throwing a fountain of bright sparks onto one white armour plate clamped in its jig, tools and cables round it",
  ],
  flare: [
    "neutral",
    "Flare: a flare arcing high over a dark field, a blazing point of light trailing smoke, throwing a cone of light onto the ground below",
  ],
  // The field kit (0.91.0).
  entrench: [
    "brass",
    "Entrench: a fresh line of heavy ceramic plates and sandbags being dug into a stone terrace, a spade planted in the earth, chevrons of light glowing along the new wall",
  ],
  counterfire: [
    "brass",
    "Counterfire: two glowing shell trails in the sky meeting head on, one incoming and one answering, a bright burst where they cross above a far gun emplacement",
  ],
  nitro: [
    "rattlers",
    "Nitro: a fat bottle of nitrous strapped to a salvage engine, its valve cranked open, a blue-white jet of flame roaring out of the exhaust, sparks and smoke",
  ],
  smoke: [
    "quiet",
    "Smoke: a dense wall of dark smoke rolling across a still lake from a spent smoke canister on the shore, faint lights vanishing inside it",
  ],
  reload: [
    "overwatch",
    "Reload: a heavy breech of a big gun swinging shut on a fresh glowing shell, spent casings falling away in the snow, steam rising",
  ],
  resupply: [
    "neutral",
    "Resupply: a supply crate swinging down under a parachute onto a landing pad, its lid sprung open on glowing ammunition and plates, a signal flare burning beside it",
  ],
};

/**
 * How a Walker goes (0.72.0): the poses of the end scenes, each painted on
 * a green screen like the stage, from the Walker's own sheet. Smoke, sparks
 * and light are added on the device, so none is painted.
 */
export const DOOMS = {
  stagger:
    "It has just been struck through the chest and is staggering: reeling back half a step, listing to one side, one arm hanging, the other thrown out for balance, its head lolling; a scorched blackened hole in its chest plate. Still on its feet, just.",
  kneel:
    "It has been brought down onto its knees: both knees on the ground, its torso slumped forward, its head bowed, its arms hanging, one hand braced on the ground; a scorched blackened hole in its chest plate.",
  sag: "It is dying on its feet: its knees buckled and bent, its whole upper body slumped far forward and down from the waist like a puppet with its strings cut, shoulders dropped, both arms hanging limp to the ground, its head hung low below its shoulders; a scorched blackened hole in its chest plate.",
};

/**
 * Its light in the end scenes, as on the cards: intense where it is, and
 * only there. The film dims it as the core goes.
 */
export const DOOM_GLOW =
  "Its light, in its side's colour, is intense, saturated and emissive at three to five key spots only (the visor or eyes, the chest core round the wound, the shoulder emitters, a few seams), glowing hot and flickering like it is failing; the rest of the machine restrained.";

/**
 * Where your Walker came from (0.72.0): the salt film's paintings. Each is
 * a place, painted wide and tall; she is painted on her own, to stand in
 * the cavern.
 */
export const SALT = {
  stall:
    "Dusk on a vast flat wheat plain under a heavy dark storm sky lit orange at the horizon. Across the plain, far apart and small with distance, a dozen giant white war Walkers stand frozen mid-stride where they died, lightless, one listing; the wheat blows round their feet. Still, desolate, long view.",
  plain:
    "A wide wheat plain under a building storm, the light low and gold under black clouds. A lone white farmhouse with a windmill stands in the middle distance; far beyond it a dead white war Walker stands on the horizon, dark, half lost in the haze. Ripe wheat bending in the wind in the foreground.",
  morning:
    "Morning after a storm, seen from above at an angle: in the middle of a green and gold wheat field the ground has collapsed into a great ragged hole, torn turf and wheat hanging over its lip, its walls dropping into blackness, puddles and flattened wheat round it, a broken wooden farm fence along one side, pale clean sky light. No machines, vehicles, drones, robots or people anywhere in the picture.",
  rope: "A view straight down from above: a narrow vertical shaft of rough grey rock and old timber shoring dropping away into blackness, seen from the top looking down; a climbing rope hangs straight down the middle of the frame into the dark; at the top edge of the frame two human hands in worn brown leather work gloves and the cuffs of a padded white jacket grip the rope (human hands, no armour, no robot parts); a warm helmet-lamp beam shines down the shaft and catches flecks of white far below. Vertigo, depth.",
  salt: "Seen through the viewer's own eyes, with no figure, hands or helmet in frame. Deep underground in an old salt mine: a vast dark gallery hewn from white rock salt, pillars of salt left standing, the floor white and crusted; one warm helmet-lamp beam from the viewer sweeps across the floor and catches glittering salt crystals; beyond the lamp, total darkness. No machines, no vehicles, no people: only salt, old pick marks and the dark.",
  frames:
    "Deep underground in a vast hall cut from white rock salt, lit by one warm helmet lamp: long orderly rows of identical stripped white Walker frames, three storeys tall, kneeling in ranks that recede into darkness, their armour plates missing and their graphite skeletons bare, cables tied off, dust and salt on everything. Old, silent, never used. Cathedral scale.",
  cavern:
    "Deep underground in a vast dark hall cut from white rock salt, lit by a warm helmet lamp from low on the left: a white crusted salt floor, salt pillars, and far behind, long rows of stripped white Walker frames kneeling in ranks into the darkness. The middle foreground is open empty salt floor where something large will stand. Dark, silent, cathedral scale.",
};

/** Her in the salt: your Walker, kneeling, dark, waiting. */
export const HER_IN_THE_SALT =
  "It kneels on one knee, upright and composed, parked rather than crashed, hands resting on its thigh, its head level and looking ahead; its white plates dusty with salt, a few plates missing at the shoulder and shin showing the dark frame. Its lights are all off: the visor band dark, no glow anywhere. Lit only by a warm helmet lamp from low on the left, deep soft shadows.";

/**
 * The showdown (0.80.0): each pilot full-body before the fight, squared up
 * to whoever they face. How each one stands, in their own way.
 */
export const DUEL_STANCES = {
  brix: "planted wide like a man who has stood in worse, his heavy gloved fists hanging loose at his sides, the welding torch on his belt, the stole stirring in the wind",
  okoro:
    "very still, weight back on one leg, gloved hands loosely clasped in front of him, the cloak hanging in long straight folds, as if he has been there all along",
  rook: "upright and exact, both gloved hands resting together on the head of her slim black cane planted before her, the satchel at her hip, chin level",
  harrow:
    "weight set low on the front foot like a hunter about to move, one gloved hand on the binoculars at her chest, the long coat flaring behind her",
  varga:
    "broad and immovable, gloved hands clasped behind his back, chest out, the two small drones hovering at his shoulder",
  kessra:
    "tall and squared up, feet planted apart, armoured arms folded across her chest, the long coat and its red lining stirring in the wind",
  vane: "upright and imperious, one gloved hand on the silver-topped walking stick planted at his side, the other at the small of his back, the mantle heavy on his shoulders",
  rattle:
    "leaning forward on the balls of their feet, restless and cocky, one fist raised to the chest, the chain swinging, ready to go",
  wren: "seated upright in her sleek powered wheelchair, rolled forward to face her opponent, one hand on the chair's control, the radio in her lap, perfectly calm",
  pell: "upright and precise, the tablet held at her side in one hand, the other hand at her collar, weight even, watching",
  ratchet:
    "bouncing on her toes like a racer on the start line, the ring of keys spinning on one finger, shoulders loose, grinning through the visor",
  teller:
    "easy and unhurried, weight on one hip, one hand on the radio receiver at his side, the other lifting the boom microphone to his chin, as if he is about to go on air",
  odell:
    "ramrod straight at parade rest, feet apart, the swagger stick tucked under one arm, chin up, the whistle on his chest",
  imre:
    "slouched and easy, thumbs on the controller at his chest, the little drone lifting off his shoulder, head cocked as if listening to it",
  gristle:
    "planted with her weight on one hip, one gloved hand on the detonator box at her side, the other on her hip, the braids over one shoulder, unimpressed",
  hollis:
    "tall and very still, the slim lantern held low before her in both hands, the punched tape stirring at her belt, the hood bowed a little as if listening",
};

/** You, squared up to them (0.80.0): him or her. */
export const DUEL_YOU = {
  him: "He is tall and powerfully built, ruggedly handsome, with broad shoulders, a strong chest, big arms and a narrow waist. He stands squared up, feet apart, weight set, gloved fists loose at his sides, ready.",
  her: "She is tall and curvy with an hourglass figure, full hips, a narrow waist and long legs, her long glossy blonde ponytail falling from under the helmet. She stands squared up, feet apart, weight set on one hip, one gloved hand on the harness strap, ready.",
};

/**
 * Another player's pilot in a duel (0.80.0): nobody in particular, so it
 * never stands for how a real player looks. Painted in magenta, relit.
 */
export const DUEL_ANYONE =
  "an anonymous Walker pilot of no particular build, neither clearly a man nor a woman: a plain loose grey padded flight suit with no insignia, a grey harness, plain boots and gloves, a plain smooth helmet with the dark visor down. Thin light seams on the sleeves and the helmet glow pure vivid magenta (#ff00ff). Squared up, feet apart, arms folded";

/**
 * The opening (0.87.0, docs/superpowers/specs/
 * 2026-12-20-hardpoint-opening-design.md): the war, 02:14 and twenty years
 * on. Places painted wide, then tall; `you` places are painted once per
 * body with you in them, `{you}` standing for who you are in that shot.
 * The Walkers of the war are terrifying: seen from below, huge, close.
 */
export const WAR_WALKER =
  "towering three-storey white war Walkers with heavy off-white armour, a great cannon on one arm and a single hard white searchlight eye";

export const OPENING = {
  cup: "Close up inside a dim farmhouse kitchen before dawn: a dented tin cup of water on a worn wooden windowsill, rings spreading across the water's surface from a heavy footfall; through the dirty window glass behind it, out of focus, fog over wheat and the faint vast dark shape of a giant machine's leg. Tense and quiet.",
  foot: `Extreme low angle from the mud of a farmyard at dusk: one of the ${WAR_WALKER} brings a giant armoured foot the size of a truck down through a wooden fence, planks and splinters flying, a farm cart tipping over, mud spraying; its leg rises out of frame into smoke. Violent, heavy, huge.`,
  town: `Night: a small stone town on a river burning, roofs alight, sparks and black smoke rising; on the hills either side two lines of ${WAR_WALKER} trade fire across the town, orange muzzle flashes and tracer lines, shells bursting among the houses. Seen from a distance. Devastating, epic.`,
  march: `Night on a vast plain under a cold moon: dozens of ${WAR_WALKER} marching in a long staggered line across the plain from right to left, mid-stride, their eye lights burning white, searchlight beams sweeping the ground, thin running lights along their armour, the ground churned behind them. Menacing, endless, a long view.`,
  after:
    "Twenty years after the war, a golden summer afternoon: tall ripe wheat up to the waists of three dead white war Walkers frozen mid-stride across the plain, weathered and lightless, vines climbing their legs; a small village of stone cottages built right in the shadow of the nearest one, a washing line strung from its knee to a cottage roof with sheets drying, birds on its shoulders. Peaceful and eerie.",
  pumps:
    "Dusk on a bare windy ridge: an old concrete pumping station and a water tower behind sandbags under floodlights; standing guard beside it, one working white war Walker with its lights on, armoured, its cannon held at rest; below it a short queue of people with water cans. Hard, watchful, valuable ground.",
  surveys:
    "Close, from above at an angle: an old wooden map table under one hanging lamp in a dark concrete bunker; a large hand-drawn paper survey map of a plain covered in pencilled circles, every single circle crossed out in red pencil; drafting compasses, a cold tin cup of coffee, brass shell casings used as pen pots. No writing or letters anywhere.",
};

/** Edited from `march`: the moment after 02:14. */
export const MARCH_DARK =
  "Edit the attached picture. Keep everything in the attached picture identical: the same Walkers, the same poses, plain, sky and framing. Change only the light: every light on every Walker is switched off. Their eyes are black and unlit. There are NO searchlight beams anywhere in the picture: remove every beam of light completely. No running lights, no glow, no lit lamps at all. Only the cold moonlight remains, so the whole scene is darker and colder. They stand frozen mid-stride, dark, dead and lifeless, like statues.";

/** You as a child in the war, by body. */
export const KID = {
  her: "a small girl of about seven with long tangled blonde hair, in a grey wool coat far too big for her, a scarf and boots too big",
  him: "a small boy of about seven with short dark hair, in a grey wool coat far too big for him, a scarf and boots too big",
};

/** You grown, before you ever flew: a salvager who climbs dead Walkers. */
export const GROWN = {
  her: "a gorgeous athletic woman in her twenties with a curvy hourglass figure and a long glossy blonde ponytail, in a worn fitted canvas work jacket, a climbing harness, a tool belt, leather work gloves, fitted dark trousers and boots, a scuffed white climbing helmet with a lamp on it",
  him: "a ruggedly handsome athletic man in his twenties with a powerful build, broad shoulders and short dark hair, in a worn fitted canvas work jacket, a climbing harness, a tool belt, leather work gloves, dark trousers and boots, a scuffed white climbing helmet with a lamp on it",
};

/** Places with you in them: `{you}` is KID or GROWN. */
export const OPENING_YOU = {
  fog: `Seen from low in a muddy ditch at the edge of a wheat field at dawn, in thick fog: one of the ${WAR_WALKER} steps out of the smoke straight toward the viewer, monstrous, seen from far below so it fills the frame, its searchlight eye cutting a hard beam through the fog over the wheat, mud falling from its foot. In the bottom-left foreground, small, lying flat in the mud of the ditch with their back to us, looking up at it: {you}. Terrifying scale.`,
  road: `A grey winter morning on a long muddy road across a cratered plain: a column of refugees with carts, bundles and a horse walking away into the distance, shell craters full of water on both sides, broken trees; in a field to the right a dead white war Walker lies smoking on its side. In the right foreground, small, walking with the others and clutching a bundle, looking back over a shoulder at the Walker: {you}. Bleak and cold.`,
  knelt: `Night, heavy rain, a very long view from a hilltop across a wide valley. Far away and small in the frame, down in the valley, a village of a dozen dark roofs, and over it a single slim Walker, the same design as the attached reference: it has gone down on both knees with its back to the guns, upright torso bowed forward over the roofs and its arms spread wide around them like a shield, protecting them. Shells burst in orange fire only on its back and shoulders, sparks raining down its back; the roofs beneath it are dark and untouched. Flashes of artillery on the far ridge behind it. It is protecting the village, not attacking it. In the bottom-centre foreground on the wet hilltop, seen from behind, standing alone in the rain watching: {you}. The child is in the foreground, the Walker far away in the valley.`,
  wreck: `A golden afternoon in a wheat field: a huge dead white war Walker frozen mid-stride, lightless and weathered, armour plates already missing showing the dark frame beneath, ropes hanging from its shoulder. High up on its shoulder, roped in, prying a big armour plate loose with a long crowbar, seen side-on from below with the face turned away: {you}. Wind in the wheat, a long way down.`,
  lip: "Night after a storm, a wet wheat field: the ragged lip of a great collapsed hole in the ground, torn turf and wheat hanging over its edge, blackness below; a broken wooden fence. At the edge, seen three-quarters from behind, about to go down, helmet lamp on and shining down into the hole, a coil of climbing rope over one shoulder: {you}. Far behind, the dark farmhouse with one lit window.",
};

/** You from behind, small before her in the cavern: a cut-out per body. */
export const YOU_BACK =
  "Seen from directly behind, full-body, standing still with the feet slightly apart, head tilted up as if looking at something enormous above, arms loose at the sides, the helmet lamp on. Lit by a warm lamp from low on the left.";
