// Money arrives from the API as integer paise. Convert only for display and for form input.

// Indian digit grouping without relying on Intl: 432000 rupees -> "₹4,32,000".
export function formatInr(paise: number): string {
  const negative = paise < 0;
  const abs = Math.abs(paise);
  const rupees = String(Math.floor(abs / 100));
  const rest = abs % 100;
  const grouped =
    rupees.length > 3 ? rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + rupees.slice(-3) : rupees;
  return `${negative ? "-" : ""}₹${grouped}${rest ? "." + String(rest).padStart(2, "0") : ""}`;
}

// "18000", "18,000" or "18000.50" -> paise, or null if it is not a valid amount.
export function rupeesInputToPaise(input: string): number | null {
  const cleaned = input.replace(/[,\s₹]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

export function paiseToRupeesInput(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

// "9822011234" -> "98220 11234"
export function formatMobile(mobile: string): string {
  return mobile.length === 10 ? `${mobile.slice(0, 5)} ${mobile.slice(5)}` : mobile;
}
