export const FARM_NAME = "cowcatbird farm";

/** Our own mark: this is an unofficial build, so T3's wordmark is not used. */
export function CowcatbirdMark() {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold tracking-tight">
      <span className="flex shrink-0 -space-x-1">
        {["cat", "cow", "bird"].map((animal) => (
          <img key={animal} src={`/farm/${animal}.svg`} alt="" className="size-5 object-contain" />
        ))}
      </span>
      <span className="truncate">{"cowcatbird"}</span>
    </span>
  );
}
