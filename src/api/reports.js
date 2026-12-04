// Reports of the admins, computed from the raw data of GET /reports/data.
//
// Every report returns { summary, tables, note }:
// - summary: [{ key, value }] shown as tiles (label: reports.sum.<key>)
// - tables: [{ key, columns: [{ key, kind }], rows: [{ <column key>: value }] }]
//   (title: reports.tables.<key>, header: reports.col.<column key>)
//   kind is one of member, date, number, percent, bar, text, tags.
// - note: optional translation key shown above the tables.
// - chart: optional { months: [{ month, events, came, assumed, state }], max,
//   firstVisit }, the monthly chart of the report of a member.
// A report with member: true also gets { member, kind } as third argument.
//
// Who came to an event: the members marked present; when nobody was marked
// present, the members who answered "yes" are assumed to have come.

const DAY = 24 * 3600;
const ZONE = "America/Montreal";

// Season of the colla and of the Cercle: from October 1st of a year to
// September 30th of the next one. Season 2026 starts on October 1st 2026.
export function seasonOf(unixSeconds) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date(unixSeconds * 1000));
  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value);
  return month >= 10 ? year : year - 1;
}

// Calendar year of a date, in Montreal time: the periods of the attendance
// reports. The dues reports keep the seasons of the Cercle.
export function yearOf(unixSeconds) {
  return Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONE,
      year: "numeric",
    }).format(new Date(unixSeconds * 1000))
  );
}

function normalize(text) {
  return (text || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function isTohu(event) {
  return (
    normalize(event.locationName).includes("tohu") ||
    normalize(event.name).includes("tohu")
  );
}

// Everything the reports share, computed once from the raw data.
export function prepare(data, now = Date.now() / 1000) {
  const events = (data.events || []).filter((e) => e.startDate <= now);
  const membersByUuid = {};
  for (const m of data.members || []) membersByUuid[m.uuid] = m;

  const byEvent = {};
  for (const p of data.participation || []) {
    (byEvent[p.eventUuid] = byEvent[p.eventUuid] || []).push(p);
  }

  // Who came to each event, and whether presence was taken.
  const came = {};
  const presenceTaken = {};
  for (const e of events) {
    const rows = byEvent[e.uuid] || [];
    const present = rows.filter((p) => p.presence === "yes");
    presenceTaken[e.uuid] = present.length > 0;
    const list =
      present.length > 0 ? present : rows.filter((p) => p.answer === "yes");
    came[e.uuid] = new Set(
      list.map((p) => p.memberUuid).filter((u) => membersByUuid[u])
    );
  }

  // Visits of each member (every type of event), sorted by date.
  const visits = {};
  for (const e of events) {
    for (const u of came[e.uuid]) (visits[u] = visits[u] || []).push(e);
  }

  // Current state of each member for each dues collection.
  const dues = {};
  for (const s of data.duesStates || []) {
    dues[s.memberUuid + "/" + s.collectionUuid] = s.status;
  }

  const seasons = [...new Set(events.map((e) => seasonOf(e.startDate)))].sort(
    (a, b) => b - a
  );
  const current = seasonOf(now);
  if (!seasons.includes(current)) seasons.unshift(current);
  const years = [...new Set(events.map((e) => yearOf(e.startDate)))].sort(
    (a, b) => b - a
  );
  if (!years.includes(yearOf(now))) years.unshift(yearOf(now));

  return {
    now,
    events,
    membersByUuid,
    byEvent,
    came,
    presenceTaken,
    visits,
    dues,
    collections: data.duesCollections || [],
    seasons,
    years,
  };
}

const inSeason = (season) => (e) => seasonOf(e.startDate) === season;
const inYear = (year) => (e) => yearOf(e.startDate) === year;
const isFormer = (m) => m.status === "deleted" || m.status === "purged";
const paysDues = (m) => m.type === "member" || m.type === "admin";
const percent = (part, total) =>
  total > 0 ? Math.round((100 * part) / total) : 0;

function memberCell(m) {
  return {
    uuid: m.uuid,
    firstName: m.firstName,
    lastName: m.lastName,
    status: m.status,
    type: m.type,
  };
}

function byName(a, b) {
  const x = a.member,
    y = b.member;
  if (!x.firstName !== !y.firstName) return x.firstName ? -1 : 1;
  return (x.firstName + " " + x.lastName).localeCompare(
    y.firstName + " " + y.lastName
  );
}

// Per member: how many of the given events they came to.
function attendanceRows(ctx, events) {
  const counts = {};
  const last = {};
  for (const e of events) {
    for (const u of ctx.came[e.uuid]) {
      counts[u] = (counts[u] || 0) + 1;
      last[u] = Math.max(last[u] || 0, e.startDate);
    }
  }
  const max = Math.max(0, ...Object.values(counts));
  return Object.keys(counts)
    .map((u) => ({
      member: memberCell(ctx.membersByUuid[u]),
      count: { value: counts[u], max },
      percent: percent(counts[u], events.length),
      lastVisit: last[u],
    }))
    .sort((a, b) => b.count.value - a.count.value || byName(a, b));
}

function eventRows(ctx, events) {
  const max = Math.max(0, ...events.map((e) => ctx.came[e.uuid].size));
  return events
    .slice()
    .reverse()
    .map((e) => ({
      date: e.startDate,
      event: e.name,
      count: { value: ctx.came[e.uuid].size, max },
      source:
        ctx.presenceTaken[e.uuid] || ctx.came[e.uuid].size === 0
          ? ""
          : "answers",
    }));
}

function eventSummary(ctx, events) {
  const sizes = events.map((e) => ctx.came[e.uuid].size);
  const total = sizes.reduce((a, b) => a + b, 0);
  return [
    { key: "events", value: events.length },
    {
      key: "average",
      value: events.length ? Math.round((10 * total) / events.length) / 10 : 0,
    },
    { key: "max", value: Math.max(0, ...sizes) },
    {
      key: "people",
      value: new Set(events.flatMap((e) => [...ctx.came[e.uuid]])).size,
    },
  ];
}

const ATTENDANCE_COLUMNS = [
  { key: "member", kind: "member" },
  { key: "count", kind: "bar" },
  { key: "percent", kind: "percent" },
  { key: "lastVisit", kind: "date" },
];
const EVENT_COLUMNS = [
  { key: "date", kind: "date" },
  { key: "event", kind: "text" },
  { key: "count", kind: "bar" },
  { key: "source", kind: "tags" },
];

// 1. Attendance of each member at the practices of the season.
function attendance(ctx, year) {
  const practices = ctx.events.filter(
    (e) => e.type === "practice" && inYear(year)(e)
  );
  return {
    summary: eventSummary(ctx, practices),
    tables: [
      {
        key: "members",
        columns: ATTENDANCE_COLUMNS,
        rows: attendanceRows(ctx, practices),
      },
    ],
  };
}

// 2. How many came to each practice, month by month.
function trend(ctx, year) {
  const practices = ctx.events.filter(
    (e) => e.type === "practice" && inYear(year)(e)
  );
  const months = {};
  for (const e of practices) {
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONE,
      year: "numeric",
      month: "2-digit",
    }).format(new Date(e.startDate * 1000));
    (months[key] = months[key] || []).push(ctx.came[e.uuid].size);
  }
  const averages = Object.keys(months)
    .sort()
    .map((key) => ({
      month: key,
      practices: months[key].length,
      average:
        Math.round(
          (10 * months[key].reduce((a, b) => a + b, 0)) / months[key].length
        ) / 10,
    }));
  const max = Math.max(0, ...averages.map((m) => m.average));
  return {
    summary: eventSummary(ctx, practices),
    tables: [
      {
        key: "months",
        columns: [
          { key: "month", kind: "month" },
          { key: "practices", kind: "number" },
          { key: "average", kind: "bar" },
        ],
        rows: averages.map((m) => ({
          ...m,
          average: { value: m.average, max },
        })),
      },
      {
        key: "practices",
        columns: EVENT_COLUMNS,
        rows: eventRows(ctx, practices),
      },
    ],
  };
}

// Month of a date in Montreal time, as "YYYY-MM".
function monthOf(unixSeconds) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
  }).format(new Date(unixSeconds * 1000));
}

const byMemberName = (a, b) =>
  (a.firstName + " " + a.lastName).localeCompare(
    b.firstName + " " + b.lastName
  );

// The members who can be chosen in the report of a member: those who came
// at least once, with a name left (not purged), sorted by name.
export function memberChoices(ctx) {
  return Object.keys(ctx.visits)
    .map((u) => ctx.membersByUuid[u])
    .filter((m) => m && m.status !== "purged" && m.firstName)
    .sort(byMemberName);
}

// Kinds of events of the report of a member.
export const MEMBER_YEAR_KINDS = ["all", "practice", "presentation", "tohu"];

// 2b. One member, month by month: how many events they came to, out of how
// many events there were. Only the events since their first visit are
// counted, so a newcomer does not look absent. The rehearsals of the
// musicians are counted only for a musician.
function memberYear(ctx, year, options = {}) {
  const m = options.member && ctx.membersByUuid[options.member];
  if (!m)
    return { note: "reports.notes.chooseMember", summary: [], tables: [] };
  const kind = options.kind || "all";
  const visits = ctx.visits[m.uuid] || [];
  if (visits.length === 0)
    return { note: "reports.notes.neverCame", summary: [], tables: [] };
  const first = Math.min(...visits.map((e) => e.startDate));
  const firstMonth = monthOf(first);

  const keep = (e) => {
    if (!inYear(year)(e) || e.startDate < first) return false;
    if (kind === "practice") return e.type === "practice";
    if (kind === "presentation") return e.type === "presentation";
    if (kind === "tohu") return e.type === "practice" && isTohu(e);
    return e.type !== "music" || m.musician === 1;
  };
  const events = ctx.events.filter(keep);
  const cameTo = (e) => ctx.came[e.uuid].has(m.uuid);
  const assumed = (e) => cameTo(e) && !ctx.presenceTaken[e.uuid];

  const nowMonth = monthOf(ctx.now);
  const months = [];
  for (let i = 1; i <= 12; i++) {
    const key = year + "-" + String(i).padStart(2, "0");
    const inMonth = events.filter((e) => monthOf(e.startDate) === key);
    const came = inMonth.filter(cameTo);
    months.push({
      month: key,
      events: inMonth.length,
      came: came.length,
      assumed: came.filter(assumed).length,
      state: key < firstMonth ? "before" : key > nowMonth ? "future" : "",
    });
  }
  const came = events.filter(cameTo);
  const assumedCount = came.filter(assumed).length;

  const summary = [
    { key: "participations", value: came.length },
    { key: "events", value: events.length },
    { key: "rate", value: percent(came.length, events.length) + " %" },
  ];
  if (assumedCount > 0) summary.push({ key: "assumed", value: assumedCount });

  return {
    note: "reports.notes.memberYear",
    summary,
    chart: {
      months,
      max: Math.max(1, ...months.map((x) => x.events)),
      firstVisit: yearOf(first) === year ? first : null,
    },
    tables: [
      {
        key: "months",
        columns: [
          { key: "month", kind: "month" },
          { key: "events", kind: "number" },
          { key: "came", kind: "number" },
          { key: "percent", kind: "percent" },
        ],
        rows: months
          .filter((x) => x.events > 0)
          .map((x) => ({
            month: x.month,
            events: x.events,
            came: x.came,
            percent: percent(x.came, x.events),
          })),
      },
      {
        key: "events",
        columns: [
          { key: "date", kind: "date" },
          { key: "event", kind: "text" },
          { key: "type", kind: "eventType" },
          { key: "came", kind: "tags" },
        ],
        rows: events
          .slice()
          .reverse()
          .map((e) => ({
            date: e.startDate,
            event: e.name,
            type: e.type,
            came: !cameTo(e) ? "no" : assumed(e) ? "answers" : "yes",
          })),
      },
    ],
  };
}

// 3. Did those who said "yes" come? Only events where presence was taken.
function reliability(ctx, year) {
  const events = ctx.events.filter(
    (e) => inYear(year)(e) && ctx.presenceTaken[e.uuid]
  );
  const per = {};
  let yesCame = 0,
    yesAbsent = 0,
    cameWithoutYes = 0;
  for (const e of events) {
    for (const p of ctx.byEvent[e.uuid] || []) {
      if (!ctx.membersByUuid[p.memberUuid]) continue;
      const row = (per[p.memberUuid] = per[p.memberUuid] || {
        yesCame: 0,
        yesAbsent: 0,
        cameWithoutYes: 0,
      });
      if (p.answer === "yes" && p.presence === "yes") {
        row.yesCame++;
        yesCame++;
      } else if (p.answer === "yes") {
        row.yesAbsent++;
        yesAbsent++;
      } else if (p.presence === "yes") {
        row.cameWithoutYes++;
        cameWithoutYes++;
      }
    }
  }
  const rows = Object.keys(per)
    .filter(
      (u) => per[u].yesCame + per[u].yesAbsent + per[u].cameWithoutYes > 0
    )
    .map((u) => ({
      member: memberCell(ctx.membersByUuid[u]),
      ...per[u],
      reliability:
        per[u].yesCame + per[u].yesAbsent > 0
          ? percent(per[u].yesCame, per[u].yesCame + per[u].yesAbsent)
          : null,
    }))
    .sort(
      (a, b) =>
        b.yesAbsent - a.yesAbsent ||
        b.cameWithoutYes - a.cameWithoutYes ||
        byName(a, b)
    );
  return {
    note: "reports.notes.reliability",
    summary: [
      { key: "eventsWithPresence", value: events.length },
      {
        key: "yesWhoCame",
        value: percent(yesCame, yesCame + yesAbsent) + " %",
      },
      { key: "yesAbsent", value: yesAbsent },
      { key: "cameWithoutYes", value: cameWithoutYes },
    ],
    tables: [
      {
        key: "members",
        columns: [
          { key: "member", kind: "member" },
          { key: "yesCame", kind: "number" },
          { key: "yesAbsent", kind: "number" },
          { key: "cameWithoutYes", kind: "number" },
          { key: "reliability", kind: "percent" },
        ],
        rows,
      },
    ],
  };
}

// 4. Regulars who have not come for a while: at least 3 practices in the
// last 6 months, but none in the last 4 weeks. Active members only.
function dropping(ctx) {
  const since = ctx.now - 182 * DAY;
  const rows = [];
  for (const m of Object.values(ctx.membersByUuid)) {
    if (m.status !== "active" || m.type === "guest") continue;
    const practices = (ctx.visits[m.uuid] || []).filter(
      (e) => e.type === "practice"
    );
    const recent = practices.filter((e) => e.startDate >= since);
    if (recent.length < 3) continue;
    const last = practices[practices.length - 1].startDate;
    if (ctx.now - last < 28 * DAY) continue;
    rows.push({
      member: memberCell(m),
      recent: recent.length,
      lastVisit: last,
      weeks: Math.floor((ctx.now - last) / (7 * DAY)),
    });
  }
  rows.sort((a, b) => a.weeks - b.weeks || byName(a, b));
  return {
    note: "reports.notes.dropping",
    summary: [{ key: "dropping", value: rows.length }],
    tables: [
      {
        key: "members",
        columns: [
          { key: "member", kind: "member" },
          { key: "recent", kind: "number" },
          { key: "lastVisit", kind: "date" },
          { key: "weeks", kind: "number" },
        ],
        rows,
      },
    ],
  };
}

// 5. Members whose first visit was in the year: do they keep coming?
function newcomers(ctx, year) {
  const rows = [];
  let after1 = 0,
    after3 = 0,
    after6 = 0;
  for (const [u, visits] of Object.entries(ctx.visits)) {
    const first = visits[0].startDate;
    if (yearOf(first) !== year) continue;
    const last = visits[visits.length - 1].startDate;
    if (last - first >= 30 * DAY) after1++;
    if (last - first >= 91 * DAY) after3++;
    if (last - first >= 182 * DAY) after6++;
    rows.push({
      member: memberCell(ctx.membersByUuid[u]),
      firstVisit: first,
      visits: visits.length,
      lastVisit: last,
      stillComing: ctx.now - last <= 60 * DAY ? "yes" : "no",
    });
  }
  rows.sort((a, b) => b.firstVisit - a.firstVisit);
  return {
    note: "reports.notes.newcomers",
    summary: [
      { key: "newcomers", value: rows.length },
      { key: "after1", value: after1 },
      { key: "after3", value: after3 },
      { key: "after6", value: after6 },
      {
        key: "stillComing",
        value: rows.filter((r) => r.stillComing === "yes").length,
      },
    ],
    tables: [
      {
        key: "members",
        columns: [
          { key: "member", kind: "member" },
          { key: "firstVisit", kind: "date" },
          { key: "visits", kind: "number" },
          { key: "lastVisit", kind: "date" },
          { key: "stillComing", kind: "tags" },
        ],
        rows,
      },
    ],
  };
}

const settled = (status) => status === "paid" || status === "exempt";

// 6. Members who came this season but are not registered with the Cercle.
function notCercle(ctx, season) {
  const cercle = ctx.collections.find(
    (c) => c.season === season && c.kind === "cercle"
  );
  if (!cercle)
    return { note: "reports.notes.noCercle", summary: [], tables: [] };
  const rows = [];
  for (const [u, visits] of Object.entries(ctx.visits)) {
    const m = ctx.membersByUuid[u];
    if (!paysDues(m) || isFormer(m)) continue;
    const thisSeason = visits.filter(inSeason(season));
    if (thisSeason.length === 0) continue;
    if (settled(ctx.dues[u + "/" + cercle.uuid])) continue;
    rows.push({
      member: memberCell(m),
      visits: visits.length,
      seasonVisits: thisSeason.length,
      firstVisit: visits[0].startDate,
    });
  }
  rows.sort((a, b) => b.seasonVisits - a.seasonVisits || byName(a, b));
  return {
    note: "reports.notes.notCercle",
    summary: [{ key: "notCercle", value: rows.length }],
    tables: [
      {
        key: "members",
        columns: [
          { key: "member", kind: "member" },
          { key: "seasonVisits", kind: "number" },
          { key: "visits", kind: "number" },
          { key: "firstVisit", kind: "date" },
        ],
        rows,
      },
    ],
  };
}

// Members who are asked to pay: active members and admins.
function concerned(ctx) {
  return Object.values(ctx.membersByUuid).filter(
    (m) => m.status === "active" && paysDues(m)
  );
}

// 7. State of each collection of the season.
function duesState(ctx, season) {
  const collections = ctx.collections.filter((c) => c.season === season);
  if (collections.length === 0)
    return { note: "reports.notes.noDues", summary: [], tables: [] };
  const people = concerned(ctx);
  let total = 0;
  const rows = collections.map((c) => {
    const paid = Object.values(ctx.membersByUuid).filter(
      (m) => ctx.dues[m.uuid + "/" + c.uuid] === "paid"
    ).length;
    const exempt = Object.values(ctx.membersByUuid).filter(
      (m) => ctx.dues[m.uuid + "/" + c.uuid] === "exempt"
    ).length;
    const unpaid = people.filter(
      (m) => !settled(ctx.dues[m.uuid + "/" + c.uuid])
    ).length;
    total += (paid * c.amount) / 100;
    return {
      kind: c.kind,
      amount: c.amount / 100 + " $",
      dueDate: c.dueDate,
      paid,
      exempt,
      unpaid,
      collected: (paid * c.amount) / 100 + " $",
    };
  });
  return {
    note: "reports.notes.dues",
    summary: [
      { key: "concerned", value: people.length },
      { key: "collected", value: total + " $" },
    ],
    tables: [
      {
        key: "collections",
        columns: [
          { key: "kind", kind: "duesKind" },
          { key: "amount", kind: "text" },
          { key: "dueDate", kind: "date" },
          { key: "paid", kind: "number" },
          { key: "exempt", kind: "number" },
          { key: "unpaid", kind: "number" },
          { key: "collected", kind: "text" },
        ],
        rows,
      },
    ],
  };
}

// 8. Members who come often but have not paid a collection that is due.
function unpaidAttendees(ctx, season) {
  const due = ctx.collections.filter(
    (c) => c.season === season && c.dueDate && c.dueDate <= ctx.now
  );
  const rows = [];
  for (const m of concerned(ctx)) {
    const practices = (ctx.visits[m.uuid] || []).filter(
      (e) => e.type === "practice" && inSeason(season)(e)
    );
    if (practices.length < 2) continue;
    const unpaid = due
      .filter((c) => !settled(ctx.dues[m.uuid + "/" + c.uuid]))
      .map((c) => c.kind);
    if (unpaid.length === 0) continue;
    rows.push({ member: memberCell(m), practices: practices.length, unpaid });
  }
  rows.sort((a, b) => b.practices - a.practices || byName(a, b));
  return {
    note: "reports.notes.unpaidAttendees",
    summary: [{ key: "unpaidAttendees", value: rows.length }],
    tables: [
      {
        key: "members",
        columns: [
          { key: "member", kind: "member" },
          { key: "practices", kind: "number" },
          { key: "unpaid", kind: "duesKinds" },
        ],
        rows,
      },
    ],
  };
}

// 9. Shirts of the active members.
function shirts(ctx) {
  const active = Object.values(ctx.membersByUuid).filter(
    (m) => m.status === "active" && m.type !== "guest"
  );
  const sizes = {};
  for (const m of active)
    if (m.shirtSize) sizes[m.shirtSize] = (sizes[m.shirtSize] || 0) + 1;
  const max = Math.max(0, ...Object.values(sizes));
  const without = active
    .filter((m) => !m.shirtSize)
    .map((m) => ({
      member: memberCell(m),
      memberType: m.type === "canalla" ? ["canalla"] : [],
    }))
    .sort(byName);
  return {
    summary: [
      { key: "activeMembers", value: active.length },
      { key: "withShirt", value: active.length - without.length },
      { key: "withoutShirt", value: without.length },
    ],
    tables: [
      {
        key: "sizes",
        columns: [
          { key: "size", kind: "text" },
          { key: "count", kind: "bar" },
        ],
        rows: Object.keys(sizes)
          .map(Number)
          .sort((a, b) => a - b)
          .map((s) => ({ size: String(s), count: { value: sizes[s], max } })),
      },
      {
        key: "withoutShirt",
        columns: [
          { key: "member", kind: "member" },
          { key: "memberType", kind: "tags" },
        ],
        rows: without,
      },
    ],
  };
}

// 10. Rehearsals of the musicians and musicians at the presentations.
function musicians(ctx, year) {
  const rehearsals = ctx.events.filter(
    (e) => e.type === "music" && inYear(year)(e)
  );
  const presentations = ctx.events.filter(
    (e) => e.type === "presentation" && inYear(year)(e)
  );
  const musicianUuids = new Set(
    Object.values(ctx.membersByUuid)
      .filter((m) => m.musician === 1 && !isFormer(m))
      .map((m) => m.uuid)
  );
  for (const e of rehearsals)
    for (const u of ctx.came[e.uuid]) musicianUuids.add(u);
  const rows = [...musicianUuids]
    .map((u) => ({
      member: memberCell(ctx.membersByUuid[u]),
      rehearsals: rehearsals.filter((e) => ctx.came[e.uuid].has(u)).length,
      presentations: presentations.filter((e) => ctx.came[e.uuid].has(u))
        .length,
    }))
    .sort((a, b) => b.rehearsals - a.rehearsals || byName(a, b));
  const atPresentations = presentations
    .slice()
    .reverse()
    .map((e) => ({
      date: e.startDate,
      event: e.name,
      musicians: [...ctx.came[e.uuid]].filter((u) => musicianUuids.has(u))
        .length,
    }));
  return {
    summary: [
      { key: "musicians", value: musicianUuids.size },
      ...eventSummary(ctx, rehearsals).filter((s) => s.key !== "people"),
    ],
    tables: [
      {
        key: "musicians",
        columns: [
          { key: "member", kind: "member" },
          { key: "rehearsals", kind: "number" },
          { key: "presentations", kind: "number" },
        ],
        rows,
      },
      {
        key: "rehearsals",
        columns: EVENT_COLUMNS,
        rows: eventRows(ctx, rehearsals),
      },
      {
        key: "musiciansAtPresentations",
        columns: [
          { key: "date", kind: "date" },
          { key: "event", kind: "text" },
          { key: "musicians", kind: "number" },
        ],
        rows: atPresentations,
      },
    ],
  };
}

// 11. Who took part in the presentations (actuacions).
function presentations(ctx, year) {
  const events = ctx.events.filter(
    (e) => e.type === "presentation" && inYear(year)(e)
  );
  return {
    summary: eventSummary(ctx, events),
    tables: [
      {
        key: "presentations",
        columns: EVENT_COLUMNS,
        rows: eventRows(ctx, events),
      },
      {
        key: "members",
        columns: ATTENDANCE_COLUMNS,
        rows: attendanceRows(ctx, events),
      },
    ],
  };
}

// 11b. The presentations year by year, since the start of Amunt: how many
// there were, how many came, and how many each member took part in.
function presentationsByYear(ctx) {
  const events = ctx.events.filter((e) => e.type === "presentation");
  const years = [...new Set(events.map((e) => yearOf(e.startDate)))].sort(
    (a, b) => b - a
  );
  const perYear = {};
  for (const y of years) perYear[y] = events.filter(inYear(y));

  const maxPeople = Math.max(
    0,
    ...years.map(
      (y) => new Set(perYear[y].flatMap((e) => [...ctx.came[e.uuid]])).size
    )
  );
  const yearRows = years.map((y) => {
    const sizes = perYear[y].map((e) => ctx.came[e.uuid].size);
    const total = sizes.reduce((a, b) => a + b, 0);
    const people = new Set(perYear[y].flatMap((e) => [...ctx.came[e.uuid]]))
      .size;
    return {
      year: String(y),
      presentations: perYear[y].length,
      average: sizes.length ? Math.round((10 * total) / sizes.length) / 10 : 0,
      max: Math.max(0, ...sizes),
      people: { value: people, max: maxPeople },
    };
  });

  const counts = {};
  for (const y of years) {
    for (const e of perYear[y]) {
      for (const u of ctx.came[e.uuid]) {
        counts[u] = counts[u] || { total: 0 };
        counts[u][y] = (counts[u][y] || 0) + 1;
        counts[u].total++;
      }
    }
  }
  const memberRows = Object.keys(counts)
    .map((u) => {
      const row = {
        member: memberCell(ctx.membersByUuid[u]),
        total: counts[u].total,
      };
      for (const y of years) row["y" + y] = counts[u][y] || "";
      return row;
    })
    .sort((a, b) => b.total - a.total || byName(a, b));

  return {
    summary: [
      { key: "events", value: events.length },
      { key: "years", value: years.length },
      { key: "people", value: Object.keys(counts).length },
    ],
    tables: [
      {
        key: "years",
        columns: [
          { key: "year", kind: "text" },
          { key: "presentations", kind: "number" },
          { key: "average", kind: "number" },
          { key: "max", kind: "number" },
          { key: "people", kind: "bar" },
        ],
        rows: yearRows,
      },
      {
        key: "membersByYear",
        columns: [
          { key: "member", kind: "member" },
          { key: "total", kind: "number" },
          ...years.map((y) => ({
            key: "y" + y,
            kind: "number",
            label: String(y),
          })),
        ],
        rows: memberRows,
      },
    ],
  };
}

// 12. Practices at the TOHU: how many come, and who.
function tohu(ctx, year) {
  const practices = ctx.events.filter(
    (e) => e.type === "practice" && inYear(year)(e) && isTohu(e)
  );
  return {
    note: "reports.notes.tohu",
    summary: eventSummary(ctx, practices),
    tables: [
      {
        key: "practices",
        columns: EVENT_COLUMNS,
        rows: eventRows(ctx, practices),
      },
      {
        key: "members",
        columns: ATTENDANCE_COLUMNS,
        rows: attendanceRows(ctx, practices),
      },
    ],
  };
}

// The reports, in the order of the menu. period: "year" (calendar year),
// "season" (season of the Cercle, October to September) or null.
export const REPORTS = [
  { id: "tohu", period: "year", compute: tohu },
  { id: "attendance", period: "year", compute: attendance },
  { id: "trend", period: "year", compute: trend },
  { id: "memberYear", period: "year", member: true, compute: memberYear },
  { id: "reliability", period: "year", compute: reliability },
  { id: "dropping", period: null, compute: dropping },
  { id: "newcomers", period: "year", compute: newcomers },
  { id: "notCercle", period: "season", compute: notCercle },
  { id: "dues", period: "season", compute: duesState },
  { id: "unpaidAttendees", period: "season", compute: unpaidAttendees },
  { id: "shirts", period: null, compute: shirts },
  { id: "musicians", period: "year", compute: musicians },
  { id: "presentations", period: "year", compute: presentations },
  { id: "presentationsByYear", period: null, compute: presentationsByYear },
];
