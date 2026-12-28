/* What can stand on a project's island.
   ox, oz: where its parts were drawn. core: the solid middle [x, z, radius], which paths go around.
   spots.w: where people work, spots.b: where they stand when they lead or wait. pile: where the parts lie. */
const D = Math.PI / 180;
const round = (r, over) => {
  const p = (deg, q) => [Math.cos(deg * D) * q, Math.sin(deg * D) * q];
  return {
    ox: 0,
    oz: 0,
    R: 7.5,
    core: [0, 0, r + 0.3],
    door: p(45, r + 1.5),
    spots: {
      w: [22, 68, -4, 94, 45, 116].map((a) => p(a, r + 0.95)),
      b: [34, 62, 8, 88].map((a) => p(a, r + 2.3)),
    },
    pile: p(-22, r + 1.6),
    stack: p(-36, r + 2),
    hit: [r * 2, 8, r * 2],
    ...over,
  };
};
/* from front coordinates (x right, z toward you) to the island's own */
const front = (x, z) => [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2];
export const TYPES = {
  castle: {
    name: "Castle",
    ox: -4.3,
    oz: 10.7,
    R: 8,
    core: [-4.5, 10, 4.2],
    door: [-2.4, 14.4],
    spots: {
      w: [
        [-4.6, 13],
        [-2.9, 13.2],
        [-6.2, 13.2],
        [-0.1, 10.5],
        [-1.2, 13.1],
        [-0.2, 9],
      ],
      b: [
        [-1.9, 14.4],
        [0.6, 11.6],
        [-4.3, 15],
        [0.3, 8],
      ],
    },
    pile: [-6.5, 14.4],
    stack: [-7.7, 14],
    hit: [7.7, 6.5, 5.6],
    top: 6.6,
  },
  rocket: round(2.4, {
    name: "Rocket",
    top: 10.4,
    pile: [2.4, -0.4],
    stack: [3.3, -1.6],
    hit: [4.6, 9, 4.6],
  }),
  tower: {
    name: "Lift tower",
    ox: -0.2,
    oz: 0.2,
    R: 7.6,
    core: [-0.8, -0.8, 3],
    door: [2.2, 2.9],
    spots: {
      w: [
        [1.9, -0.5],
        [-1.7, 1.8],
        [0.5, 2],
        [1.9, 1],
        [-0.6, 2.6],
        [2, -1.9],
      ],
      b: [
        [2.7, 3.9],
        [3.9, 1.5],
        [-2.6, 3.7],
        [0.2, 4.6],
      ],
    },
    pile: [3.2, -0.9],
    stack: [3.5, -2.2],
    hit: [5, 8, 5],
    top: 9.6,
  },
  cards: {
    name: "Card house",
    ox: 10.7,
    oz: -3,
    R: 7.7,
    core: [9.5, -4.6, 3.5],
    door: [9.6, 0.4],
    spots: {
      w: [
        [12, -2.1],
        [7.4, -2.7],
        [9.5, -2.7],
        [10.8, -2.5],
        [8.4, -2.3],
        [6.6, -2.1],
      ],
      b: [
        [7.7, 0.3],
        [11.6, 1.2],
        [14.2, 0.2],
        [9.6, 1.7],
      ],
    },
    pile: [13.4, -1.2],
    stack: [14.5, -2.4],
    hit: [6.5, 7.5, 3.5],
    top: 8.6,
  },
  windmill: round(2.1, { name: "Windmill", top: 9.4 }),
  lighthouse: round(2.3, { name: "Lighthouse", top: 10.6 }),
  ship: round(3.1, { name: "Pirate ship", top: 9 }),
  robot: round(2.3, { name: "Giant robot", top: 9.2 }),
  cake: round(2.7, { name: "Giant cake", top: 7.8 }),
  wheel: round(2.7, { name: "Ferris wheel", top: 10 }),
  arcade: round(2.2, { name: "Arcade machine", top: 8.4 }),
  pagoda: round(2.6, { name: "Pagoda", top: 9.8 }),
  clock: round(2.2, { name: "Clock tower", top: 11 }),
  observatory: round(2.6, { name: "Observatory", top: 8 }),
  mushroom: round(2.4, { name: "Mushroom house", top: 8 }),
  dino: round(3, { name: "Dinosaur", top: 9 }),
  balloon: round(2.2, { name: "Hot-air balloon", top: 11 }),
  carousel: round(2.8, { name: "Carousel", top: 8 }),
  train: round(3.1, { name: "Steam train", top: 6.4 }),
  pyramid: round(3, { name: "Pyramid", top: 7 }),
  /* bigger than the rest, and only for the island of chats without a project */
  mixup: round(5.3, {
    name: "Mix-up house",
    loose: true,
    R: 9.5,
    core: [...front(0, -0.4), 5.4],
    door: front(0, 6.2),
    spots: {
      w: [
        front(2.1, 4.1),
        front(-1.6, 4.3),
        front(3.9, 3.9),
        front(-3.8, 4.9),
        front(0.3, 4.8),
        front(5.5, 1.2),
      ],
      b: [front(-2.4, 5.9), front(2.5, 5.7), front(0.6, 6.4), front(5, 4.4)],
    },
    pile: front(5.6, 0.7),
    stack: front(5.9, 2.6),
    hit: [10, 15, 10],
    top: 16.6,
  }),
};
