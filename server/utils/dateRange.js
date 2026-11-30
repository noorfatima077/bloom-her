const DAY = 24 * 60 * 60 * 1000;
const RANGES = ['today', 'week', 'month'];

// tzOffset follows JavaScript's getTimezoneOffset(): minutes of "UTC minus local time".
// Pakistan (UTC+5) sends -300.
const getRange = (range, tzOffset = 0, now = new Date()) => {
  const offsetMs = tzOffset * 60 * 1000;
  const local = new Date(now.getTime() - offsetMs); // UTC getters now read as the user's wall clock
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  const todayLocal = Date.UTC(y, m, d);

  let startLocal = todayLocal;
  let endLocal = todayLocal + DAY;

  if (range === 'week') {
    const sinceMonday = (local.getUTCDay() + 6) % 7;
    startLocal = todayLocal - sinceMonday * DAY;
    endLocal = startLocal + 7 * DAY;
  } else if (range === 'month') {
    startLocal = Date.UTC(y, m, 1);
    endLocal = Date.UTC(y, m + 1, 1);
  }

  // The chart ends today. For "today" it shows the last 7 days so it is not a single bar.
  const chartStartLocal = range === 'today' ? todayLocal - 6 * DAY : startLocal;
  const days = [];
  for (let t = chartStartLocal; t <= todayLocal; t += DAY) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }

  return {
    start: new Date(startLocal + offsetMs),
    end: new Date(endLocal + offsetMs),
    chartStart: new Date(chartStartLocal + offsetMs),
    chartEnd: new Date(todayLocal + DAY + offsetMs),
    days,
  };
};
const getLastMonth = (tzOffset = 0, now = new Date()) => {
  const offsetMs = tzOffset * 60 * 1000;
  const local = new Date(now.getTime() - offsetMs);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  return {
    start: new Date(Date.UTC(y, m - 1, 1) + offsetMs),
    end: new Date(Date.UTC(y, m, 1) + offsetMs),
  };
};

// MongoDB wants an offset like "+05:00"
const toOffsetString = (tzOffset) => {
  const minutes = -tzOffset;
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
};

module.exports = { RANGES, getRange, getLastMonth, toOffsetString };