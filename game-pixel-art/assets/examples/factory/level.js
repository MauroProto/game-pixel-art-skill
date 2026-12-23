/* Level data shared by simulation and art. */
export const TIME = 80,
  RUN = 7,
  JUMP = 14.6,
  BELT = 4.5,
  DEPTH = -0.7;
export const FLOORS = [
  [-7, 10, 0],
  [22, 27, 0],
  [30, 36, 6],
  [52, 56, 6],
  [56, 59, 3],
  [80, 84, 3],
  [90, 94, 13],
  [118, 131, 13],
];
export const BELTS = [
  [10, 14.5, 0],
  [17.3, 22, 0],
  [36, 43, 6],
  [45.8, 52, 6],
  [94, 101.5, 13],
  [104.3, 111, 13],
  [113.8, 118, 13],
];
export const PRESSES = [
  [19.6, 0, 0],
  [39.6, 6, 0.3],
  [48.8, 6, 1.4],
  [98, 13, 0],
  [107.6, 13, 1.1],
  [115.8, 13, 0.6],
]; // x, floor, phase offset
export const LIFTS = [
  [28.5, 0, 6, 1],
  [85.5, 3, 8, 1],
  [88.5, 8, 13, -1],
]; // x, bottom, top, direction
export const CARRIERS = { x0: 57, x1: 82, y: 3, n: 4 },
  POSTS = [
    [-3, 0],
    [24, 0],
    [33, 6],
    [54, 6],
    [82, 3],
    [92, 13],
  ],
  EXIT = 126,
  CYCLE = 2.6;
export const snare = (x0, x1, top, extra) => ({
  x: (x0 + x1) / 2,
  w: x1 - x0,
  y: top - 0.4,
  h: 0.8,
  ...extra,
});
