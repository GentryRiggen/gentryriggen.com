"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { JOBS } from "@/lib/wingworks/jobs/jobs";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import { ROOT_UID } from "@/lib/wingworks/build/design";
import type { CockpitId, PartGroup, PartId } from "@/lib/wingworks/parts/types";
import { useSounds } from "../audio/SoundProvider";
import type { WingworksStore } from "../useWingworksStore";
import { createBridge, touched } from "./bridge";
import BuildHud, { type BinState } from "./BuildHud";
import DragChip from "./DragChip";
import { createDragStore } from "./dragStore";
import HangarView from "./HangarView";
import MyPlanes from "./MyPlanes";
import PartsTray from "./PartsTray";
import SelectionBar from "./SelectionBar";
import UnlockCard from "./UnlockCard";
import useAnalysis, { analysisNow } from "./useAnalysis";
import useBuildDrag from "./useBuildDrag";

interface HangarProps {
  store: WingworksStore;
  /** The page is hidden: the 3D view stops drawing. */
  paused: boolean;
  reducedMotion: boolean;
  onFly: () => void;
  /** Opens the delivery board. */
  onBoard: () => void;
}

/** Room the page's panels take, so the plane is framed in the rest. */
function useInset() {
  const [size, setSize] = useState({ w: 1133, h: 744 });
  useEffect(() => {
    const read = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return useMemo(() => {
    // Portrait: the gauges lie in a row under the verdict chip, so the plane
    // takes the whole width between the side buttons, below them and above
    // the tray.
    if (size.h > size.w) return { top: 190, bottom: 210, left: 76, right: 76 };
    const narrow = size.w < 640;
    return {
      top: narrow ? 120 : 76,
      bottom: 196,
      left: narrow ? 120 : 150,
      right: 84,
    };
  }, [size.w, size.h]);
}

/**
 * The hangar screen: the 3D view, the parts tray, the selected part's bar,
 * the HUD and the My Planes shelf.
 */
export default function Hangar({
  store,
  paused,
  reducedMotion,
  onFly,
  onBoard,
}: HangarProps) {
  const [bridge] = useState(createBridge);
  const [drag] = useState(createDragStore);
  const [group, setGroup] = useState<PartGroup>("wings");
  const [picked, setPicked] = useState<string | null>(null);
  const [planesOpen, setPlanesOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const bin = useRef<HTMLDivElement>(null);
  const inset = useInset();
  const sounds = useSounds();
  const { design } = store;
  const place = useCallback(
    (part: PartId, owner: string, socket: string) => {
      const ok = store.place(part, owner, socket);
      if (ok) sounds.attach();
      return ok;
    },
    [store, sounds]
  );
  const swap = useCallback(
    (to: CockpitId) => {
      const ok = store.swapCockpit(to);
      if (ok) sounds.attach();
      return ok;
    },
    [store, sounds]
  );
  const remove = useCallback(
    (uid: string) => {
      store.remove(uid);
      sounds.remove();
    },
    [store, sounds]
  );
  const { analysis, settling } = useAnalysis(design, store.job);

  const holdingKind = useStore(drag, (s) => s.kind);
  const holdingPart = useStore(drag, (s) =>
    s.kind === "part" ? s.part : null
  );
  const overBin = useStore(drag, (s) => s.overBin);

  // The selection only lives while its part does.
  const selectedPart = design.parts.find((p) => p.uid === picked) ?? null;
  const selected = useMemo(() => {
    const s = new Set<string>();
    if (selectedPart) {
      s.add(selectedPart.uid);
      if (selectedPart.twin) s.add(selectedPart.twin);
    }
    return s;
  }, [selectedPart]);

  const { startPart, startPartKey, startMove } = useBuildDrag({
    bridge,
    drag,
    bin,
    design,
    place,
    remove,
    swap,
    onPlaced: () => setPicked(null),
    onRemoved: () => setPicked(null),
  });

  const onTap = useCallback(
    (x: number, y: number) => {
      setPicked(bridge.pickPart?.(x, y) ?? null);
    },
    [bridge]
  );

  const onGrab = useCallback(
    (e: PointerEvent) => {
      if (!selectedPart || selectedPart.parent === null) return false;
      const uid = bridge.pickPart?.(e.clientX, e.clientY);
      if (!uid || !selected.has(uid)) return false;
      startMove(selectedPart.uid, selectedPart.part, e);
      return true;
    },
    [bridge, selected, selectedPart, startMove]
  );

  const bin_: BinState = holdingKind ? (overBin ? "hot" : "ready") : "idle";
  const removeSelected = () => {
    if (selectedPart && selectedPart.parent !== null) {
      remove(selectedPart.uid);
      setPicked(null);
    }
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <HangarView
        design={design}
        mirror={store.save.settings.mirror}
        bridge={bridge}
        drag={drag}
        selected={selected}
        analysis={analysis}
        showMarkers={!holdingKind}
        inset={inset}
        frameKey={design.id}
        resetKey={resetKey}
        paused={paused || planesOpen}
        reducedMotion={reducedMotion}
        onTap={onTap}
        onGrab={onGrab}
      />
      <BuildHud
        name={design.name}
        canUndo={store.history.past.length > 0}
        canRedo={store.history.future.length > 0}
        mirror={store.save.settings.mirror}
        analysis={analysis}
        settling={settling}
        onUndo={() => {
          setPicked(null);
          store.undo();
        }}
        onRedo={() => {
          setPicked(null);
          store.redo();
        }}
        onToggleMirror={() => store.setMirror(!store.save.settings.mirror)}
        sound={store.save.settings.sound}
        onToggleSound={() => store.setSound(!store.save.settings.sound)}
        onOpenPlanes={() => setPlanesOpen(true)}
        onFly={() => {
          // A tap before this design's answer is in: work it out now, so a
          // plane with nothing to push it never leaves.
          if (analysisNow(design, store.job).verdict.canFly) onFly();
        }}
        onZoomIn={() => bridge.zoomIn?.()}
        onZoomOut={() => bridge.zoomOut?.()}
        onResetView={() => {
          setResetKey((k) => k + 1);
          bridge.resetView?.();
        }}
        bin={bin_}
        binRef={bin}
        onBin={removeSelected}
        canBin={!!selectedPart && selectedPart.parent !== null}
        raised={!!selectedPart}
        job={store.job ? (JOBS.find((j) => j.id === store.job) ?? null) : null}
        onClearJob={() => store.setJob(null)}
        totalStars={store.totalStars}
        onOpenBoard={onBoard}
      />
      <div
        className={`pointer-events-none absolute bottom-0 left-0 z-20 flex max-w-[calc(100%-10rem)] flex-col items-start portrait:w-full portrait:max-w-full gap-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {selectedPart && (
          <SelectionBar
            part={selectedPart.part}
            canRotate={PARTS[selectedPart.part].poses > 1}
            canRemove={selectedPart.parent !== null}
            onRotate={() => {
              touched(bridge);
              store.rotate(selectedPart.uid);
            }}
            onRemove={removeSelected}
            onClose={() => setPicked(null)}
          />
        )}
        <PartsTray
          group={group}
          onGroup={setGroup}
          onPartDown={(part, e) => {
            setPicked(null);
            startPart(part, e);
          }}
          onPartKey={(part) => {
            setPicked(null);
            // The other cockpit has no socket to choose: Enter swaps it in
            // at once if it fits (its tile shakes if it doesn't).
            if (PARTS[part].cockpit) return swap(part as CockpitId);
            startPartKey(part, document.activeElement);
          }}
          holding={holdingPart}
          inUse={design.parts.find((p) => p.uid === ROOT_UID)?.part}
          unlocked={store.unlocked}
        />
      </div>
      <DragChip drag={drag} />
      {store.pendingUnlocks.length > 0 && (
        <UnlockCard
          parts={store.pendingUnlocks}
          onDone={store.markUnlocksShown}
        />
      )}
      {planesOpen && (
        <MyPlanes
          planes={store.save.planes}
          current={store.save.current}
          onSelect={(id) => {
            store.selectPlane(id);
            setPicked(null);
            setPlanesOpen(false);
          }}
          onNew={() => {
            store.newPlane();
            setPicked(null);
            setPlanesOpen(false);
          }}
          onCopy={store.copyPlane}
          onRename={store.renamePlane}
          onDelete={store.deletePlane}
          onClose={() => setPlanesOpen(false)}
        />
      )}
    </div>
  );
}
