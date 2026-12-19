// Checks for Aadhaar, PAN, IFSC and bank account numbers, so mistakes are caught on the form before saving.
// The server runs the same checks (backend/src/lib/identity.ts); keep the two in step.

// Verhoeff checksum, the one Aadhaar numbers use.
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

function verhoeffValid(digits: string): boolean {
  let c = 0;
  const rev = [...digits].reverse();
  for (let i = 0; i < rev.length; i++) c = D[c]![P[i % 8]![Number(rev[i])]!]!;
  return c === 0;
}

const digitsOnly = (v: string) => v.replace(/[\s-]/g, "");

export function cleanAadhaar(v: string): string | null {
  const s = digitsOnly(v);
  return /^[2-9]\d{11}$/.test(s) && verhoeffValid(s) ? s : null;
}

export function cleanPan(v: string): string | null {
  const s = v.replace(/\s/g, "").toUpperCase();
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(s) ? s : null;
}

export function cleanIfsc(v: string): string | null {
  const s = v.replace(/\s/g, "").toUpperCase();
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(s) ? s : null;
}

export function cleanAccountNumber(v: string): string | null {
  const s = digitsOnly(v);
  return /^\d{9,18}$/.test(s) ? s : null;
}

// Aadhaar is read in groups of four: 2345 6789 0123.
export function groupAadhaar(v: string): string {
  return v
    .replace(/\D/g, "")
    .slice(0, 12)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}
