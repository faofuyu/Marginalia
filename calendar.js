(function (root) {
  function unescapeText(value) {
    return value.replace(/\\([nN,;\\])/g, (_, char) => char.toLowerCase() === "n" ? "\n" : char);
  }

  function calendarDate(property) {
    if (!property) return null;
    const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(property.value);
    if (!match) return null;
    const [, year, month, day, hour, minute, second, utc] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() + 1 !== Number(month) || date.getUTCDate() !== Number(day) ||
      (hour && (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59))) return null;
    const dayText = `${year}-${month}-${day}`;
    if (!hour) return dayText;
    const timezone = /(?:^|;)TZID=(?:"([^"]+)"|([^;]+))/i.exec(property.params);
    const zone = utc ? "UTC" : timezone ? (timezone[1] || timezone[2]) : "local calendar time";
    return `${dayText} ${hour}:${minute} (${zone})`;
  }

  function parseCalendar(text) {
    if (typeof text !== "string" || text.length > 2 * 1024 * 1024) throw new Error("Choose a calendar file smaller than 2 MB.");
    const lines = text.replace(/\r\n[ \t]|\n[ \t]|\r[ \t]/g, "").split(/\r\n|\n|\r/);
    if (!lines.some(line => line.toUpperCase() === "BEGIN:VCALENDAR") || !lines.some(line => line.toUpperCase() === "END:VCALENDAR")) {
      throw new Error("This doesn't look like a valid .ics calendar.");
    }
    const events = [];
    let skipped = 0;
    let item = null;
    let nested = 0;
    for (const line of lines) {
      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const head = line.slice(0, colon);
      const value = line.slice(colon + 1);
      const [rawName, ...params] = head.split(";");
      const name = rawName.toUpperCase();
      const marker = value.toUpperCase();
      if (!item && name === "BEGIN" && ["VEVENT", "VTODO"].includes(marker)) {
        item = { type: marker };
        nested = 0;
      } else if (item && name === "BEGIN") {
        nested++;
      } else if (item && name === "END" && nested) {
        nested--;
      } else if (item && name === "END" && marker === item.type) {
        const due = calendarDate(item.type === "VTODO" ? item.DUE || item.DTSTART : item.DTSTART);
        const title = unescapeText(item.SUMMARY?.value || "").trim();
        if (!due || !title || item.RRULE || item.RDATE || item.EXDATE || item["RECURRENCE-ID"] || item.STATUS?.value.toUpperCase() === "CANCELLED") {
          skipped++;
        } else {
          const uid = unescapeText(item.UID?.value || "").trim();
          events.push({
            title: title.slice(0, 100),
            subject: unescapeText(item.CATEGORIES?.value || "Calendar").split(",")[0].trim().slice(0, 50) || "Calendar",
            due,
            detail: unescapeText(item.DESCRIPTION?.value || "").trim().slice(0, 2000),
            platform: "Calendar import",
            sourceId: `ics:${uid || `${title}:${due}`}`.slice(0, 500)
          });
        }
        item = null;
      } else if (item && !nested && !item[name]) {
        item[name] = { params: params.join(";"), value };
      }
    }
    if (item) skipped++;
    return { events, skipped };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { parseCalendar };
  else root.MarginaliaCalendar = { parseCalendar };
})(typeof globalThis === "undefined" ? this : globalThis);
