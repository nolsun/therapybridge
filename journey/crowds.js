// Each tuple places one person from the atlas at their standing position
// after the group parts. Coordinates are relative to the landing centre.
export const landingCrowds = {
  // Landing 1 keeps its left half free for the option symbols (option-symbols.js).
  today: [[0, 58, -6], [8, 80, 13], [10, 102, -4]],
  'reason-detail': [[7, -104, -4], [11, -64, -23], [2, 99, 8]],
  // Landing 2 keeps the bookcase side clear (option-symbols.js): everyone waits on the far side.
  knowing: [[2, -97, 10], [11, -113, -5], [14, -142, 8]],
  history: [[3, -85, -15], [12, -108, 1], [1, 82, 14], [9, 104, -6]],
  experience: [[6, -101, 7], [14, -69, -20], [10, 105, -3]],
  listening: [[2, -106, 0], [11, -58, 18], [4, 101, 3]],
  approach: [[6, -92, -12], [13, -54, -22], [3, -62, 25], [9, 107, -5], [0, 84, 16]],
  continuity: [[1, -78, 14], [10, -97, -11], [5, 106, 3], [12, 74, 22]],
  'comfort-detail': [[4, -72, -16], [7, -85, 15], [14, 106, 0]],
  anchors: [[8, -109, 2], [15, -72, -19], [2, -48, 25], [13, 79, 18], [6, 107, -4]],
  curiosity: [[11, -87, -13], [0, -64, 22], [3, 103, 0], [9, 77, 21]],
  'question-detail': [[7, -106, -3], [10, 77, 16], [1, 105, -4]],
  needs: [[14, -83, -13], [6, -64, 17], [12, 110, -4]],
  city: [[2, -112, 0], [8, -69, -22], [11, 83, 18], [0, 111, -2]],
  budget: [[1, -93, -11], [3, -59, 24], [15, 103, 3], [7, 78, 19]],
  amount: [[5, -107, 1], [13, -72, -17], [10, 105, -4]],
  preferences: [[2, -80, -14], [14, -105, 7], [6, 107, -3], [9, 78, 19]]
};

// Chatting groups drawn as one picture each (assets/symbols/group-*.png), width/height.
// Drawn so the people average the visitor's height: the tallest person is 88 units.
export const crowdGroupArt = {'group-2a': 112 / 135, 'group-2b': 120 / 134, 'group-3': 143 / 134, 'group-4': 151 / 121,
  'group-2a-books': 112 / 135, 'group-3-balloons': 147 / 143, 'group-2a-rainbow': 112 / 136, 'cafe-couple': 147 / 133,
  // therapybridge/doctors (Canva, cropped to the people)
  'doctors-group-3': 174 / 184};
// picture height in units where it differs from 88 (balloons above the heads make it taller);
// measured so the people match the plain versions
// (measure-people.py: people's average height = the visitor's 81.7 units)
// cafe-couple: seated, head to floor 70 units (matched to the balloon stand's scale)
export const crowdGroupHeight = {'group-2a': 85.2, 'group-2a-books': 85.2, 'group-2a-rainbow': 85.2, 'group-2b': 84.5, 'group-3': 86.9, 'group-3-balloons': 98.5, 'cafe-couple': 70};
// group-4 (too wide for a landing) and group-2b (read as out of place) are not used.
export const crowdGroupOrder = ['group-3', 'group-2a'];   // neighbouring landings differ

// What stands on each landing. Coordinates use the landing's "outer" frame: negative x is
// the side away from the stairs, mirrored on landings right of the path. The group stands
// in the corner between the two stairs, clear of the visitor's path; the plant on the outer
// side. art picks a group picture (otherwise they take turns in crowdGroupOrder).
const baseLayouts = {
  default: {plant: [-62, 10], group: [72, 4]},
  today: {plant: [-84, 12], group: [72, 4], art: 'group-3'},     // wall and desk on the outer side
  knowing: {plant: [-50, 24], group: [72, 4], art: 'group-2a-rainbow'},    // bookcase on the outer back edge; they hold books
  barriers: {plant: null, group: [72, 4], art: 'group-3-balloons',       // balloon stand fills the outer side; they hold balloons
    // a dog (~70 cm)
    extras: [{art: 'dog', at: [46, 30], h: 34, aspect: 115 / 132, foot: 53 / 115}]},
  referral: {plant: null, group: [72, 4], art: 'cafe-couple'},
  period: {plant: null, group: [72, 4]},                                 // doctors: the TUS desk (option-symbols.js) stands on the outer side          // café: counter outer back, the visitor's table in the middle
};

// therapybridge/doctors (<html data-variant="doctors">): the same landings with doctors in the groups.
const doctorsLayouts = {
  period: {group: null},                                                 // stop 1: only the visitor, the desk and the coat stand (user's choice)
  // a right-hand landing here: the wall leans on the back-right edge, the group stands in the free front corner
  today: {art: 'doctors-group-3', group: [-52, 10], plant: null},
};
const isDoctors = globalThis.document?.documentElement.dataset.variant === 'doctors';
export const landingLayouts = Object.fromEntries(Object.entries(baseLayouts).map(([id, layout]) =>
  [id, isDoctors && doctorsLayouts[id] ? {...layout, ...doctorsLayouts[id]} : layout]));

// Figures that look toward the left in the unmirrored atlas.
// The redrawn set (assets/new-people) all face right, like the walker.
export const leftFacingPeople = new Set([]);
