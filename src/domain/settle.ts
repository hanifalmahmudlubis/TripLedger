import type { Transfer } from "./balance";

type Net = { id: string; net: number };

/** Sampai jumlah ini hasilnya pasti paling sedikit; di atasnya memakai pendekatan rakus. */
export const EXACT_LIMIT = 14;

/** Pengutang terbesar membayar penerima terbesar sampai habis. Paling banyak n - 1 transfer. */
export function settleGroup(group: Net[]): Transfer[] {
  const byAmount = (a: Net, b: Net) => b.net - a.net;
  const creditors = group.filter((p) => p.net > 0).map((p) => ({ ...p })).sort(byAmount);
  const debtors = group.filter((p) => p.net < 0).map((p) => ({ id: p.id, net: -p.net })).sort(byAmount);
  const transfers: Transfer[] = [];
  for (let c = 0, d = 0; c < creditors.length && d < debtors.length; ) {
    const creditor = creditors[c]!;
    const debtor = debtors[d]!;
    const amount = Math.min(creditor.net, debtor.net);
    transfers.push({ from: debtor.id, to: creditor.id, amount });
    creditor.net -= amount;
    debtor.net -= amount;
    if (creditor.net === 0) c++;
    if (debtor.net === 0) d++;
  }
  return transfers;
}

/** Memecah saldo menjadi sebanyak mungkin kelompok yang berjumlah nol (pemrograman dinamis atas himpunan bagian). */
function zeroSumGroups(people: Net[]): Net[][] {
  const size = 1 << people.length;
  const sums = new Float64Array(size);
  const groups = new Uint8Array(size);
  const previous = new Int8Array(size).fill(-1);
  for (let mask = 1; mask < size; mask++) {
    const lowest = 31 - Math.clz32(mask & -mask);
    sums[mask] = sums[mask & (mask - 1)]! + people[lowest]!.net;
    let best = -1;
    for (let i = 0; i < people.length; i++) {
      if (!(mask & (1 << i))) continue;
      const count = groups[mask ^ (1 << i)]!;
      if (count > best) {
        best = count;
        previous[mask] = i;
      }
    }
    groups[mask] = best + (sums[mask] === 0 ? 1 : 0);
  }

  // Menelusuri balik: setiap kali jumlahnya nol, satu kelompok selesai.
  const result: Net[][] = [];
  for (let mask = size - 1; mask > 0; ) {
    if (sums[mask] === 0) result.push([]);
    const i = previous[mask]!;
    result.at(-1)!.push(people[i]!);
    mask ^= 1 << i;
  }
  return result;
}

/** Daftar transfer paling sedikit yang membuat semua saldo nol. */
export function minimizeTransfers(nets: Net[]): Transfer[] {
  if (nets.reduce((sum, p) => sum + p.net, 0) !== 0) throw new Error("Jumlah saldo harus nol.");

  // Pasangan yang saling meniadakan selalu bagian dari jawaban terbaik.
  const rest: Net[] = [];
  const transfers: Transfer[] = [];
  for (const person of nets) {
    if (person.net === 0) continue;
    const match = rest.findIndex((other) => other.net === -person.net);
    if (match >= 0) transfers.push(...settleGroup([person, rest.splice(match, 1)[0]!]));
    else rest.push(person);
  }

  const groups = rest.length <= EXACT_LIMIT ? zeroSumGroups(rest) : [rest];
  return [...transfers, ...groups.flatMap(settleGroup)].sort((a, b) => b.amount - a.amount);
}
