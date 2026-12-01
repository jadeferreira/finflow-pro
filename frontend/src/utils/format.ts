export function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatDateUtc(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
  });
}

export function getTodayInputDate(): string {
  return new Date().toLocaleDateString("en-CA");
}

export function getCurrentMonthRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const month = String(monthIndex + 1).padStart(2, "0");
  const lastDay = String(new Date(year, monthIndex + 1, 0).getDate()).padStart(
    2,
    "0",
  );

  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${lastDay}`,
  };
}

export function getUserInitials(name?: string | null): string {
  const initials = (name ?? "FinFlow")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "FF";
}

export function isValidTransactionAmount(value: string): boolean {
  const normalized = value.trim().replace(",", ".");
  return /^\d{1,12}(\.\d{1,2})?$/.test(normalized) && Number(normalized) > 0;
}
