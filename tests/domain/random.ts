/** Pembangkit acak berbenih supaya kegagalan bisa diulang. */
export function rng(seed: number) {
  let s = seed;
  return (min: number, max: number) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return min + Math.floor((s / 4294967296) * (max - min + 1));
  };
}
