import {
  createPlaybackStore,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import { filmAt } from "./film";

/** Where the film is, in film seconds. */
export interface FilmClock {
  film: number;
  isPlaying: boolean;
  /** Set by a scrub: the run is told to jump, not to play up to it. */
  jump: boolean;
}

/** Her real night's run, its clock taken from the film's: the game's scene
 *  and its sounds follow the film through it (`tick`). */
export function createFilmStore(clock: FilmClock): PlaybackStore {
  const store = createPlaybackStore();
  let last = -1;
  store.setState({
    tick() {
      const s = store.getState();
      if (!s.track || !s.done) return;
      const m = filmAt(clock.film);
      if (s.playing !== clock.isPlaying)
        store.setState({ playing: clock.isPlaying });
      if (m.index !== last || clock.jump || m.t < s.t) {
        clock.jump = false;
        last = m.index;
        s.seek(m.t);
        return;
      }
      // The night's own speed in this shot: the sounds thin out by it.
      const rate = (m.shot.t1 - m.shot.t0) / m.shot.dur;
      const speed = rate < 4 ? 1 : rate < 20 ? 10 : 30;
      if (s.speed !== speed) store.setState({ speed });
      if (m.t !== s.t)
        store.setState({ t: m.t, realT: sampleTrack(s.track, m.t).realT });
    },
  });
  store.getState().setQuality("high");
  store.getState().start(titanic, titanic.realNight, {});
  store.getState().setCamera("cinematic");
  return store;
}
