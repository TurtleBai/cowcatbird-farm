import type { CSSProperties } from "react";

import { cn } from "../lib/utils";
import type { Animal } from "./animals";

/** The logo of an animal, always drawn from its own file and never changed. */
export function Logo({
  animal,
  className,
  style,
  move,
}: {
  readonly animal: Animal;
  /** How it moves, see hay.css. */
  readonly move?: "bob" | "jump" | undefined;
  readonly className?: string;
  readonly style?: CSSProperties;
}) {
  return (
    <img
      src={`/farm/${animal}.svg`}
      alt=""
      draggable={false}
      data-hay={move}
      className={cn("block w-auto max-w-none", className)}
      style={style}
    />
  );
}

const COIL = Array.from({ length: 81 }, (_, step) => {
  const turn = (step / 80) * Math.PI * 4.6;
  const reach = 7 + 66 * (step / 80);
  const x = (100 + Math.cos(turn) * reach).toFixed(1);
  const y = (100 + Math.sin(turn) * reach).toFixed(1);
  return `${step ? "L" : "M"}${x} ${y}`;
}).join("");

/** A round bale seen from the side. */
export function RoundBale({
  size,
  rolling,
  you = false,
}: {
  readonly size: number;
  readonly rolling: boolean;
  readonly you?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      aria-hidden
      className="block"
      data-hay={rolling ? "spin" : undefined}
      style={{ "--turn": `${(size * 0.075).toFixed(2)}s` } as CSSProperties}
    >
      <circle cx="100" cy="100" r="99" fill={you ? "var(--you-a)" : "var(--hay-a)"} />
      <path
        d={COIL}
        fill="none"
        stroke={you ? "var(--you-line)" : "var(--hay-line)"}
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  );
}

type Point = readonly [x: number, y: number, z: number];

/** The part of the drawing a tile shows, in its own units. */
const VIEW = { x: 7, y: 34, width: 166, height: 150 };
const UNIT = 16.5;
const project = ([x, y, z]: Point) =>
  [90 + (x - z) * 0.866 * UNIT, 128 + (x + z) * 0.5 * UNIT - y * UNIT] as const;
const line = (points: ReadonlyArray<Point>) =>
  `M${points
    .map((point) =>
      project(point)
        .map((value) => value.toFixed(1))
        .join(" "),
    )
    .join("L")}`;

/** Where a spot on the tile is, in percent of its picture. */
export function spotOnTile(point: Point): { readonly left: string; readonly top: string } {
  const [x, y] = project(point);
  return {
    left: `${((x - VIEW.x) / VIEW.width) * 100}%`,
    top: `${((y - VIEW.y) / VIEW.height) * 100}%`,
  };
}

const BALE_HEIGHT = 0.94;
/** Bales in the order they are put down: four, two crosswise, one on top. */
const BALES: ReadonlyArray<{ readonly at: Point; readonly crosswise: boolean }> = [
  { at: [-1, 0, -0.95], crosswise: false },
  { at: [1, 0, -0.95], crosswise: false },
  { at: [-1, 0, 0.35], crosswise: false },
  { at: [1, 0, 0.35], crosswise: false },
  { at: [-0.65, 1, -0.3], crosswise: true },
  { at: [0.65, 1, -0.3], crosswise: true },
  { at: [0, 2, -0.3], crosswise: false },
];
export const MOST_BALES = BALES.length;

/** Where somebody stands who is on top of `count` bales. */
export function topOfStack(count: number): Point {
  const bale = BALES[count - 1];
  return bale ? [bale.at[0], bale.at[1] + BALE_HEIGHT, bale.at[2]] : [0, 0, 0];
}

function Face({ points, fill }: { readonly points: ReadonlyArray<Point>; readonly fill: string }) {
  return (
    <path
      d={`${line(points)}Z`}
      fill={fill}
      stroke={fill}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
  );
}

function SquareBale({
  index,
  you,
  fresh,
}: {
  readonly index: number;
  readonly you: boolean;
  readonly fresh: boolean;
}) {
  const bale = BALES[index];
  if (!bale) return null;
  const [x, y, z] = bale.at;
  const w = bale.crosswise ? 0.62 : 0.97;
  const d = bale.crosswise ? 0.97 : 0.62;
  const top = y + BALE_HEIGHT;
  const name = you ? "you" : "hay";
  return (
    <g data-hay={fresh ? "drop" : undefined}>
      <Face
        fill={`var(--${name}-a)`}
        points={[
          [x - w, top, z - d],
          [x + w, top, z - d],
          [x + w, top, z + d],
          [x - w, top, z + d],
        ]}
      />
      <Face
        fill={`var(--${name}-b)`}
        points={[
          [x - w, top, z + d],
          [x + w, top, z + d],
          [x + w, y, z + d],
          [x - w, y, z + d],
        ]}
      />
      <Face
        fill={`var(--${name}-c)`}
        points={[
          [x + w, top, z + d],
          [x + w, top, z - d],
          [x + w, y, z - d],
          [x + w, y, z + d],
        ]}
      />
      {[-0.42, 0.42].map((band) => (
        <path
          key={band}
          d={line(
            bale.crosswise
              ? [
                  [x - w, top, z + band],
                  [x + w, top, z + band],
                  [x + w, y, z + band],
                ]
              : [
                  [x + band, top, z - d],
                  [x + band, top, z + d],
                  [x + band, y, z + d],
                ],
          )}
          fill="none"
          stroke={`var(--${name}-line)`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

const HALF_TILE = 2.75 * UNIT;

/** A project's tile with its bales, the last one yellow if somebody there needs you. */
export function TileArt({
  bales,
  you,
  settled,
}: {
  readonly bales: number;
  readonly you: boolean;
  /** How many of them were there from the start. Later ones drop in. */
  readonly settled: number;
}) {
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      className="block size-full overflow-visible"
      aria-hidden
    >
      {[
        { drop: 8, fill: "var(--hay-edge)" },
        { drop: 0, fill: "var(--hay-floor)" },
      ].map(({ drop, fill }) => (
        <rect
          key={drop}
          x={-HALF_TILE}
          y={-HALF_TILE}
          width={HALF_TILE * 2}
          height={HALF_TILE * 2}
          rx="17"
          transform={`matrix(.866 .5 -.866 .5 90 ${128 + drop})`}
          fill={fill}
        />
      ))}
      {BALES.slice(0, bales).map((bale, index) => (
        <SquareBale
          key={bale.at.join()}
          index={index}
          you={you && index === bales - 1}
          fresh={index >= settled}
        />
      ))}
    </svg>
  );
}
