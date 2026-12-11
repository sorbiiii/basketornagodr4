const TZ = "Europe/Rome";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatMatchDate(iso: string) {
  return cap(
    new Intl.DateTimeFormat("it-IT", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: TZ,
    }).format(new Date(iso)),
  );
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(iso));
}

export function formatNewsDate(isoDay: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(`${isoDay}T12:00:00+01:00`));
}
