/**
 * HMS Hawke (1891), the Edgar-class protected cruiser that struck the
 * Olympic in the Solent on 20 September 1911 (spec R10, R11).
 *
 * Sources:
 * - Wikipedia, "HMS Hawke (1891)": launched 1891 at Chatham; 387 ft 6 in
 *   overall, beam 60 ft, draught about 23 ft 9 in; 7,350 long tons; a ram
 *   bow, smashed in the crash and replaced by a straight one.
 *   https://en.wikipedia.org/wiki/HMS_Hawke_(1891)
 * - Wikipedia, "Edgar-class cruiser": the class's two funnels, two masts
 *   and 9.2-inch guns fore and aft.
 *   https://en.wikipedia.org/wiki/Edgar-class_cruiser
 * - Titanic Inquiry Project, HMS Hawke: her particulars and grey funnels.
 *   https://www.titanicinquiry.org/ships/hawke.php
 *
 * Metres from feet (0.3048): 387.5 ft = 118.1 m, 60 ft = 18.29 m,
 * 23 ft 9 in = 7.24 m.
 */
export const HAWKE = {
  name: "HMS Hawke",
  loaM: 118.1,
  beamM: 18.29,
  draughtM: 7.24,
  displacementT: 7350,
  funnels: 2,
  masts: 2,
} as const;
