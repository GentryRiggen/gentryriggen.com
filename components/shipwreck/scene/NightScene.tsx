"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { PhotoPort } from "@/components/shipwreck/photo/capture";
import PhotoCapture from "@/components/shipwreck/photo/PhotoCapture";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Color, type Object3D, type WebGLRenderer } from "three";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import {
  stageSpec,
  type PlaybackStore,
  type QualityTier,
} from "@/lib/shipwreck/playback";
import { siteFor, treasureFor } from "@/lib/shipwreck/dive";
import { krakenShipOf } from "@/lib/shipwreck/kraken/ships";
import { storyIdOf, type ShipId } from "@/lib/shipwreck/ships/types";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { showsPeople } from "@/lib/shipwreck/people/boatPeople";
import { TEST_HOOKS_ENABLED } from "@/lib/shipwreck/testHooks";
import CameraRig from "./CameraRig";
import { SCENE_LENS } from "./cameraMath";
import Coast, { GiglioBuild } from "./Coast";
import DiveRunner from "./DiveRunner";
import HideWhileDiving from "./HideWhileDiving";
import Debris from "./dive/Debris";
import FindMarkers from "./dive/FindMarkers";
import LightCone from "./dive/LightCone";
import MarineSnow from "./dive/MarineSnow";
import Nets from "./dive/Nets";
import Rusticles from "./dive/Rusticles";
import SeaLife from "./dive/SeaLife";
import Sights from "./dive/Sights";
import Treasure from "./dive/Treasure";
import Convoy from "./Convoy";
import DamageFx from "./DamageFx";
import DollarYachtScene from "./DollarYachtScene";
import Effects from "./Effects";
import BoatPeople from "./BoatPeople";
import StoryPeople, { hasStoryPeople } from "./StoryPeople";
import FloatingWreckage from "./FloatingWreckage";
import FloatRunner from "./FloatRunner";
import Environment from "./Environment";
import FireAtPier from "./FireAtPier";
import HongKongHarbour from "./HongKongHarbour";
import StockholmHarbour from "./StockholmHarbour";
import VasaWind from "./VasaWind";
import Parrot from "./revenge/Parrot";
import RevengeCrew from "./revenge/RevengeCrew";
import RevengeShip from "./revenge/RevengeShip";
import SandbarScene from "./revenge/SandbarScene";
import ArabiaShip from "./arabia/ArabiaShip";
import SnagScene from "./arabia/SnagScene";
import IceCreamShip from "./icecream/IceCreamShip";
import MeltScene from "./icecream/MeltScene";
import AirRaid from "./AirRaid";
import CoralFleet from "./CoralFleet";
import CoralSea from "./CoralSea";
import PearlHarbor from "./PearlHarbor";
import Iceberg from "./Iceberg";
import Kraken from "./kraken/Kraken";
import KrakenDefence from "./kraken/KrakenDefence";
import Pier88 from "./Pier88";
import ThaliaWharf from "./ThaliaWharf";
import TriumphScene from "./TriumphScene";
import FelicityScene from "./FelicityScene";
import LittleLeaks from "./LittleLeaks";
import PackIce from "./PackIce";
import EnduranceScene from "./EnduranceScene";
import DoriaScene from "./DoriaScene";
import PlacePins from "./PlacePins";
import Rammer from "./Rammer";
import RescueShip from "./RescueShip";
import Sea from "./Sea";
import { DAY_LIGHTS, ShipOnStage } from "./ShipRig";
import HullDamage from "./HullDamage";
import { showsHullDamage } from "./hullDamageMarks";
import GreenWater from "./GreenWater";
import Sky, { DaySky, StormSky } from "./Sky";
import StormSea from "./StormSea";
import Torpedo, { hasTorpedoTrack } from "./Torpedo";
import WalkRunner from "./WalkRunner";
import Wreckage from "./Wreckage";
import XRay from "./XRay";
import { wakeHalfMFor } from "./wakeWidth";
import CapsizedRoom from "../interior/CapsizedRoom";
import Interior from "../interior/Interior";
import { stepQuality } from "./quality";
import ToySpill from "./toys/ToySpill";
import { createSceneRuntime, type SceneRuntime } from "./runtime";
import {
  SCENE_SETTINGS,
  dayLookOf,
  isDaylit,
  isDays,
  krakenSettings,
  sceneSettingsFor,
  sunDirection,
  type SceneSettings,
} from "./settings";

/**
 * The night: the sky, the sea, the ship from the track, the effects and
 * every camera, inside one `<Canvas>`. Reads the playback store each frame;
 * the DOM UI goes on top (Task 5). See README.md.
 */

/** Device pixel ratio per tier (capped by the device's own). */
/** How long a lost WebGL context may take to come back (ms). */
const LOST_MS = 5000;

export const TIER_DPR: Record<QualityTier, number> = {
  high: 2,
  medium: 1.5,
  low: 1,
};

export interface RenderInfo {
  calls: number;
  triangles: number;
  /** The camera's position (three.js axes), for tests. */
  camera: [number, number, number];
  /** The camera's vertical field of view (degrees), for tests. */
  fov: number;
  /** Shader programs the renderer holds (a new one means a compile). */
  programs: number;
  quality: QualityTier;
  dpr: number;
  /** Whether a named object (and every parent) is visible, for tests. */
  isShown: (name: string) => boolean;
}

declare global {
  interface Window {
    __shipwreckRenderInfo?: RenderInfo;
  }
}

interface NightSceneProps {
  store: PlaybackStore;
  /** Let the frame rate move the quality tier (off to pin a tier for tests). */
  autoQuality?: boolean;
  /** The scene's shared runtime, when the DOM over it reads it too (walking). */
  runtime?: SceneRuntime;
  /** "Snap a photo" (1.58): the frame is handed here right after it is drawn. */
  photo?: PhotoPort;
  /** Covered (the start screen's "All ships", the album...): draw only when something changes, to save
   *  the battery, instead of every frame. */
  paused?: boolean;
  /** This ship's own model has been drawn (the start screen's picture of
   *  her can go): once for each model built. */
  onShipDrawn?: (ship: ShipId) => void;
  /** The people shown (the parents' choice): nobody, those in her boats, or
   *  those who come off her into the water too. */
  people?: PeopleMode;
  /** The start screen's stage: the camera keeps her filling it. */
  isShowcase?: boolean;
  /** Drawn in the scene after its camera has moved (the side-by-side page
   *  puts both versions on one camera with it). */
  children?: ReactNode;
}

export default function NightScene({
  store,
  autoQuality = true,
  runtime: given,
  photo,
  paused = false,
  onShipDrawn,
  isShowcase = false,
  people = "everyone",
  children,
}: NightSceneProps) {
  const own = useMemo(() => createSceneRuntime(), []);
  const runtime = given ?? own;
  const quality = useStore(store, (s) => s.quality);
  const reducedMotion = usePrefersReducedMotion();
  const spec = stageSpec({
    ship: useStore(store, (s) => s.ship),
    wreck: useStore(store, (s) => s.wreck),
    ram: useStore(store, (s) => s.ram),
    bowStays: useStore(store, (s) => s.bowStays),
    steeringWorks: useStore(store, (s) => s.steeringWorks),
    // The Carnival Triumph's "The fire never starts": home on time.
    fireNeverStarts: useStore(store, (s) => s.fireNeverStarts),
    // The Endurance's "The ice lets go": out into open water.
    iceLetsGo: useStore(store, (s) => s.iceLetsGo),
    leaksPlugged: useStore(store, (s) => s.leaksPlugged),
    kraken: useStore(store, (s) => s.kraken),
  });
  // Her wreck's story: the sky, sea, coast and weather are its own.
  const story = storyIdOf(spec);
  // The time button's hour (her real one unless changed), live: the sky,
  // light and water follow it; what happens (her boats, smoke, rockets)
  // stays her real day's (`real`).
  const time = useStore(store, (s) => s.time);
  const hour = sceneSettingsFor(story, time);
  // The kraken comes in a gloom of its own, unless an hour was picked.
  const settings =
    spec.kraken && time === null
      ? krakenSettings(hour, krakenShipOf(spec.id)?.scale)
      : hour;
  const real = SCENE_SETTINGS[story];
  const day = isDaylit(settings);
  // Days and nights (the Carnival Triumph): the day sky and the stars,
  // both following her clock (`runtime.days`).
  const days = isDays(settings);
  useEffect(() => {
    runtime.stormLight = settings.stormLight ?? null;
    runtime.stormDusk = settings.stormDusk ?? null;
    // The storm at night's lightning (none for reduced motion: flashes).
    runtime.lightning = settings.moonlit === true && !reducedMotion;
  }, [runtime, settings, reducedMotion]);
  const storm = settings.storm === true;
  const haze = useMemo(() => new Color(settings.fog), [settings]);
  const sunDir = useMemo(
    () =>
      settings.sun
        ? sunDirection(settings.sun, settings.headingDeg ?? 90)
        : ([0, 1, 0] as [number, number, number]),
    [settings]
  );
  // A lost WebGL context that does not come back stops the scene: thrown
  // here so the error boundary around it offers a fresh start.
  const [isLost, setLost] = useState(false);
  const lostCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => lostCleanup.current?.(), []);
  const onCreated = useCallback(({ gl }: { gl: WebGLRenderer }) => {
    lostCleanup.current?.();
    const el = gl.domElement;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onLost = (e: Event) => {
      // Ask the browser to restore it; give it a few seconds.
      e.preventDefault();
      if (timer === null) timer = setTimeout(() => setLost(true), LOST_MS);
    };
    const onRestored = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", onRestored);
    lostCleanup.current = () => {
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onRestored);
      if (timer !== null) clearTimeout(timer);
    };
  }, []);
  if (isLost) throw new Error("The WebGL context was lost and not restored");
  const dpr = Math.min(
    TIER_DPR[quality],
    typeof window === "undefined" ? 1 : window.devicePixelRatio || 1
  );

  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={dpr}
        frameloop={paused ? "demand" : "always"}
        camera={{ ...SCENE_LENS, position: [380, 60, 300] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={onCreated}
        className="touch-none"
      >
        {autoQuality && (
          <PerformanceMonitor
            bounds={() => [44, 57]}
            flipflops={4}
            // Not while her run is still computing (`stepQuality`).
            onDecline={() => stepQuality(store, 1)}
            // Touch devices (the iPad) never step up on their own: each
            // step up and back down again is a visible stutter.
            onIncline={() => {
              if (!isTouchDevice()) stepQuality(store, -1);
            }}
          />
        )}
        <Driver store={store} runtime={runtime} />
        {TEST_HOOKS_ENABLED && <RenderInfoProbe quality={quality} dpr={dpr} />}
        {photo && <PhotoCapture port={photo} />}
        <Environment
          runtime={runtime}
          ship={story}
          seaDepthM={spec.seaDepthM}
          settings={settings}
          clock={spec}
        />
        {/* The sky (none in fog on the water: the background is the
            fog's colour, `Environment`). */}
        <HideWhileDiving runtime={runtime} name="dive-hides-sky">
          {days ? (
            <>
              <DaySky
                sunDir={sunDir}
                horizon={haze}
                look={dayLookOf(settings)}
                runtime={runtime}
                clouds={settings.daysSea?.clouds}
              />
              <Sky dpr={dpr} runtime={runtime} starsOnly />
            </>
          ) : day ? (
            <DaySky
              sunDir={sunDir}
              horizon={haze}
              look={dayLookOf(settings)}
              zenith={settings.daylight?.zenith}
              clouds={settings.daylight?.clouds}
            />
          ) : storm && !settings.stars ? (
            <StormSky
              runtime={runtime}
              fog={settings.fog}
              dpr={dpr}
              farLights={story === "fitzgerald"}
              moon={settings.moonlit === true}
            />
          ) : settings.mist ? null : (
            <Sky
              dpr={dpr}
              moon={settings.moon}
              clouds={settings.clouds}
              headingDeg={settings.headingDeg}
              runtime={runtime}
            />
          )}
        </HideWhileDiving>
        {settings.coast && <Coast ship={story} />}
        {story === "concordia" && <GiglioBuild store={store} />}
        {settings.convoy && quality !== "low" && <Convoy store={store} />}
        {/* Another ship builds her own model, disposing the old. */}
        <ShipOnStage store={store} runtime={runtime} />
        {onShipDrawn && (
          <ShipDrawn runtime={runtime} ship={spec.id} onDrawn={onShipDrawn} />
        )}
        {/* A giant's holes on her side (Seas upgrades R5). */}
        {showsHullDamage(spec) && (
          <HullDamage
            key={`damage-${spec.id}-${story}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {settings.iceberg && <Iceberg store={store} runtime={runtime} />}
        {hasTorpedoTrack(spec) && <Torpedo store={store} />}
        {/* What struck her (the Hawke), at every tier: it is the story. */}
        {spec.rammer && (
          <Rammer
            key={`rammer-${spec.id}-${story}`}
            store={store}
            spec={spec}
            runtime={runtime}
            lightShare={day ? DAY_LIGHTS : 1}
          />
        )}
        {/* The fire at Pier 88: the pier and Manhattan in her story; the
            fire, smoke, hoses and fireboats for any ship with hoses. */}
        {story === "normandie" && (
          <Pier88 key={`pier-${spec.id}`} store={store} spec={spec} />
        )}
        {/* The Mississippi at New Orleans: the Thalia Street Wharf, the
            riverfront, the far bank and the bridge in her story. */}
        {story === "heritage" && (
          <ThaliaWharf key={`wharf-${spec.id}`} store={store} spec={spec} />
        )}
        {/* The Carnival Triumph's days adrift: her fire, the silly bits on
            her decks, the tugs and the tow, Mobile at night. */}
        {story === "triumph" && (
          <TriumphScene
            key={`triumph-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {/* The Felicity Ace's two weeks: her burning cars, the smoke, the
            alarms, the tugs cooling and towing her. */}
        {story === "felicity" && (
          <FelicityScene
            key={`felicity-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {/* The Weddell Sea's pack ice (the Endurance's story): floes to
            the horizon, pressure ridges and the ice heaped against her. */}
        {real.ice && (
          <PackIce
            key={`ice-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {/* The Endurance's month in the ice: the camp, the penguins, her
            ensign, her stern light and her masts coming down. */}
        {story === "endurance" && (
          <EnduranceScene
            key={`endurance-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {/* The Andrea Doria's night: the Île de France lit up from
            about 2 AM, the photographers' plane in the morning. */}
        {story === "doria" && (
          <DoriaScene
            key={`doria-${spec.id}`}
            store={store}
            runtime={runtime}
          />
        )}
        {/* Hong Kong harbour (the Queen Elizabeth's story): the green
            hills, the city lighting up at dusk, junks at anchor. */}
        {story === "elizabeth" && (
          <HongKongHarbour store={store} runtime={runtime} />
        )}
        {/* Stockholm harbour (the Vasa's story): Södermalm's bluffs, the
            town and the Tre Kronor, the islands, small boats, the people
            on the quay; the gusts on the water and the salute. */}
        {story === "vasa" && (
          <>
            <StockholmHarbour store={store} runtime={runtime} />
            <VasaWind
              key={`wind-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
            />
          </>
        )}
        {/* Topsail Inlet (the Queen Anne's Revenge's evening, or a ship in
            it): the dunes, the breakers on the bar, the Adventure. */}
        {story === "revenge" && !spec.kraken && (
          <SandbarScene
            key={`inlet-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The Missouri (the Arabia's evening, or a ship in it): the woods,
            and the hidden tree. */}
        {story === "arabia" && (
          <SnagScene
            key={`missouri-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* Her paddle wheels and what the tree does to her, in any story. */}
        {spec.id === "arabia" && (
          <ArabiaShip
            key={`arabia-${story}`}
            store={store}
            runtime={runtime}
            spec={spec}
            story={story}
            day={day}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The hot day (the Ice Cream Ship's, or a ship in it): puddles,
            little cones, the umbrella, the chocolate. */}
        {story === "icecream" && (
          <MeltScene
            key={`melt-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* Her scoops, her cherry, her penguins and her sprinkles, in any
            story. */}
        {spec.id === "icecream" && (
          <IceCreamShip
            key={`icecream-${story}`}
            store={store}
            runtime={runtime}
            spec={spec}
            story={story}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The kraken, out in deep water (a tale of ours), and what she has
            against it. */}
        {spec.kraken && (
          <Kraken
            key={`kraken-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {spec.kraken && (
          <KrakenDefence
            key={`defence-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* Her flag, her guns and her falling mast, in any story. */}
        {spec.id === "revenge" && (
          <RevengeShip
            key={`revenge-${story}`}
            store={store}
            runtime={runtime}
            spec={spec}
            story={story}
            day={day}
            isLow={quality === "low"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The $1 Yacht's quarry (or another ship in it, the lake grown to
            fit her): the ledge, cliffs and woods, the crane that puts her
            in, her people and the motorboat. */}
        {story === "winterhaven" && (
          <DollarYachtScene
            key={`quarry-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The Tokio Express's containers breaking loose and her sea of
            toys, in any story she leans far enough in. */}
        {spec.id === "tokio" && (
          <ToySpill
            key={`toys-${story}-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            reducedMotion={reducedMotion}
          />
        )}
        {spec.hoses && story !== "felicity" && (
          <FireAtPier
            key={`fire-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            headingDeg={real.headingDeg ?? 90}
            story={story}
          />
        )}
        {/* The air raid at Pearl Harbor: the harbour and the Vestal in her
            story; the planes, bombs, blast and smoke for any ship in it. */}
        {story === "arizona" && (
          <PearlHarbor
            key={`harbour-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {/* The Coral Sea (the Lexington's story, or a ship in it): the
            planes, bombs, blasts and fire, her escorts, abandon ship's
            boats and rafts, the Phelps, and the torpedoes' wakes. */}
        {spec.airstrike && (
          <HideWhileDiving runtime={runtime} name="dive-hides-coral">
            <CoralSea
              key={`coral-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
            />
            <CoralFleet
              key={`fleet-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
            />
            <Torpedo store={store} airstrike runtime={runtime} />
          </HideWhileDiving>
        )}
        {spec.bomb && (
          <AirRaid
            key={`raid-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
          />
        )}
        {storm && (
          <>
            <GreenWater store={store} runtime={runtime} spec={spec} />
            <Wreckage store={store} seaDepthM={spec.seaDepthM} />
          </>
        )}
        <Effects
          store={store}
          runtime={runtime}
          spec={spec}
          settings={real}
          dark={!day && isDaylit(real)}
        />
        {/* The people getting away in her lifeboats (after the effects,
            which move the boats): one draw. */}
        <BoatPeople
          key={`people-${spec.id}-${story}`}
          store={store}
          runtime={runtime}
          spec={spec}
          mode={people}
          ice={real.ice === true}
          day={day}
          reducedMotion={reducedMotion}
        />
        {/* And the big ship that comes for them all (1.84). */}
        <RescueShip
          key={`rescue-${spec.id}-${story}`}
          store={store}
          runtime={runtime}
          story={story}
          lightShare={day ? DAY_LIGHTS : 1}
        />
        {spec.id === "revenge" && showsPeople(spec.id, story) && (
          <Parrot
            key={`parrot-${story}`}
            store={store}
            runtime={runtime}
            hasCaptain={people !== "off"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* Blackbeard and his crew on her decks. */}
        {spec.id === "revenge" && showsPeople(spec.id, story) && (
          <RevengeCrew
            key={`pirates-${story}`}
            store={store}
            runtime={runtime}
            isOn={people !== "off"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* And in the stories where everyone lived: the Endurance's crew on
            the ice, Tent City, the Olympic's passengers at the rail. */}
        {showsPeople(spec.id, story) && hasStoryPeople(spec) && (
          <StoryPeople
            key={`story-people-${spec.id}-${story}`}
            store={store}
            runtime={runtime}
            spec={spec}
            isOn={people !== "off"}
            reducedMotion={reducedMotion}
          />
        )}
        {/* The damage made visible (holes, hits, air, wake, the whirl):
            one draw of points, and the wreckage left floating: one more.
            A small boat has her own (sized for her): `LittleLeaks`. */}
        {spec.smallCraft ? (
          <LittleLeaks
            key={`little-leaks-${spec.id}`}
            store={store}
            runtime={runtime}
            spec={spec}
            day={day}
          />
        ) : (
          <>
            <DamageFx
              key={`damage-fx-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
              day={day}
              reducedMotion={reducedMotion}
            />
            <FloatingWreckage
              key={`floating-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
              day={day}
              reducedMotion={reducedMotion}
            />
            {/* The big pieces of it the player can climb onto (1.79). */}
            <FloatRunner
              key={`float-${spec.id}`}
              store={store}
              runtime={runtime}
              spec={spec}
              people={people}
              day={day}
              reducedMotion={reducedMotion}
            />
          </>
        )}
        <XRay store={store} runtime={runtime} spec={spec} />
        <Interior
          key={`interior-${spec.id}`}
          store={store}
          runtime={runtime}
          spec={spec}
          sky={settings.fog}
          daylight={day}
        />
        <CapsizedRoom runtime={runtime} spec={spec} />
        <HideWhileDiving runtime={runtime} name="dive-hides-sea" nearSurface>
          <SeaFromStore
            store={store}
            runtime={runtime}
            settings={settings}
            wakeHalfM={wakeHalfMFor(
              spec.beam,
              settings.daylight?.lake !== undefined
            )}
          />
        </HideWhileDiving>
        <WalkRunner key={spec.id} store={store} runtime={runtime} spec={spec} />
        <DiveRunner
          key={`dive-${spec.id}`}
          store={store}
          runtime={runtime}
          spec={spec}
        />
        {/* The dive's own pieces: mounted with the scene and hidden
            outside a dive (each shows itself while `runtime.dive` is
            set), so their programs are compiled before the first dive
            and entering one compiles nothing new. */}
        <MarineSnow runtime={runtime} reducedMotion={reducedMotion} />
        <LightCone runtime={runtime} />
        <Rusticles key={`rusticles-${spec.id}`} runtime={runtime} spec={spec} />
        <Debris key={`debris-${spec.id}`} runtime={runtime} spec={spec} />
        <SeaLife
          key={`life-${spec.id}`}
          runtime={runtime}
          spec={spec}
          reducedMotion={reducedMotion}
        />
        <Nets key={`nets-${spec.id}`} runtime={runtime} spec={spec} />
        {siteFor(story, spec.seaDepthM).sights && <Sights runtime={runtime} />}
        <FindMarkers
          key={`finds-${spec.id}`}
          runtime={runtime}
          spec={spec}
          reducedMotion={reducedMotion}
        />
        {treasureFor(spec.id) && (
          <Treasure runtime={runtime} reducedMotion={reducedMotion} />
        )}
        <CameraRig
          store={store}
          runtime={runtime}
          spec={spec}
          isShowcase={isShowcase}
        />
        {children}
        {/* Fixed MSAA: changing it rebuilds the composer (a hitch on a tier step). */}
        <EffectComposer multisampling={4}>
          <Bloom
            // By day the sunlit paint must not glow: only the sun, its
            // glitter on the sea and the flashes bloom. In the storm her
            // lights and the far lights bloom, as at night.
            luminanceThreshold={day || days ? 1.6 : 1}
            luminanceSmoothing={0.25}
            intensity={day ? 0.9 : days ? 1.1 : storm ? 1 : 1.25}
            mipmapBlur
            resolutionScale={quality === "high" ? 0.5 : 0.35}
          />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      <PlacePins store={store} runtime={runtime} />
    </div>
  );
}

/** Tells when the model of `ship` has been drawn: the second frame after
 *  it is on the stage (the first is drawn after this frame's callbacks). */
function ShipDrawn({
  runtime,
  ship,
  onDrawn,
}: {
  runtime: SceneRuntime;
  ship: ShipId;
  onDrawn: (ship: ShipId) => void;
}) {
  const seen = useRef<{ model: SceneRuntime["whole"]; told: boolean }>({
    model: null,
    told: false,
  });
  useFrame(() => {
    const model = runtime.whole;
    const s = seen.current;
    if (!model || model.recipe?.spec.id !== ship) return;
    if (s.model !== model) {
      s.model = model;
      s.told = false;
      return;
    }
    if (s.told) return;
    s.told = true;
    onDrawn(ship);
  });
  return null;
}

function isTouchDevice(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

function SeaFromStore({
  store,
  runtime,
  settings,
  wakeHalfM,
}: {
  store: PlaybackStore;
  runtime: SceneRuntime;
  settings: SceneSettings;
  /** Her wake's half-width at the stern (m). */
  wakeHalfM: number;
}) {
  const quality = useStore(store, (s) => s.quality);
  const xray = useStore(store, (s) => s.xray);
  const ship = useStore(store, (s) => s.ship);
  const wreck = useStore(store, (s) => s.wreck);
  // The storm's sea is her track's waves (no mirror: trap 3).
  if (settings.storm)
    return (
      <StormSea
        runtime={runtime}
        quality={quality}
        xray={xray}
        settings={settings}
        spec={stageSpec({ ship, wreck })}
      />
    );
  return (
    <Sea
      runtime={runtime}
      quality={quality}
      xray={xray}
      settings={settings}
      wakeHalfM={wakeHalfM}
      spec={stageSpec({ ship, wreck })}
    />
  );
}

/**
 * Advances the runner (≤ 6 ms a frame) and the shown time; hands the
 * water-light button's step to the scene.
 */
function Driver({
  store,
  runtime,
}: {
  store: PlaybackStore;
  runtime: SceneRuntime;
}) {
  useFrame((_, dt) => {
    const s = store.getState();
    runtime.underLight = s.underLight;
    if (!s.done) s.pump();
    s.tick(Math.min(dt, 0.1), performance.now() / 1000);
  }, -3);
  return null;
}

/** Whether the named object and every parent of it are visible. */
function shownIn(root: Object3D, name: string): boolean {
  const o = root.getObjectByName(name);
  if (!o) return false;
  let visible = true;
  o.traverseAncestors((a) => {
    if (!a.visible) visible = false;
  });
  return visible && o.visible;
}

/**
 * Draw calls and triangles of the last whole frame (every pass: the sea's
 * reflection, bloom), on `window.__shipwreckRenderInfo` (dev and e2e).
 */
function RenderInfoProbe({
  quality,
  dpr,
}: {
  quality: QualityTier;
  dpr: number;
}) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  // Looked up only when a test asks, never per frame.
  const isShown = useCallback((name: string) => shownIn(scene, name), [scene]);
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
      delete window.__shipwreckRenderInfo;
    };
  }, [gl]);
  useFrame(() => {
    window.__shipwreckRenderInfo = {
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      camera: [camera.position.x, camera.position.y, camera.position.z],
      fov: (camera as { fov?: number }).fov ?? 0,
      programs: gl.info.programs?.length ?? 0,
      quality,
      dpr,
      isShown,
    };
    gl.info.reset();
  }, -10);
  return null;
}
