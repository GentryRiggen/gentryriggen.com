/*
 * All of it is laid out for the iPad most children have, in rem. A phone on its
 * side has the shape but not the room, and the biggest iPad has room to spare,
 * so there the rem itself is smaller or bigger. (A rem in a media query is
 * always the browser's own, so these never chase themselves.)
 */
const SIZES = `
@media (min-width: 40rem) and (max-height: 31rem) { :root { font-size: 72%; } }
@media (min-width: 75rem) and (min-height: 56rem) { :root { font-size: 120%; } }
@media (min-width: 60rem) and (orientation: portrait) { :root { font-size: 128%; } }
`;

/** How big everything is, for as long as the game is on the page. */
export default function RootSize() {
  return <style>{SIZES}</style>;
}
