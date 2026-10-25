/** A date as the value of an `<input type="datetime-local">`, in the browser's time zone. */
export function toDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The value of an `<input type="datetime-local">` as an ISO 8601 instant, or null when it is not a date. */
export function fromDateTimeLocal(value: string): string | null {
  const date = new Date(value);

  return value === "" || Number.isNaN(date.getTime()) ? null : date.toISOString();
}
