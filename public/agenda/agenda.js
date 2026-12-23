// Public page with the next practices and presentations, made to be embedded in
// www.castellersdemontreal.info: /agenda/?lang=fr (or ca, en).
//
// next.html, next to it, is only one line with the date of the next practice.
//
// It is kept apart from the app on purpose. It shows the same thing to
// everybody: it never reads the session of a member who is logged in to Amunt.

const PRACTICES = 4;
const PRESENTATIONS = 3;
const WEBSITE = "https://www.castellersdemontreal.info";
const TIME_ZONE = "America/Toronto";

const TEXTS = {
  fr: {
    locale: "fr-CA",
    practice: "Prochains entraînements",
    next: "Prochain entraînement :",
    practicePage: "/entrainements/",
    presentation: "Prochaines prestations",
    noPractice: "Aucun entraînement n’est prévu pour le moment.",
    to: "à",
    cancelled: "Annulé",
    details: "À savoir",
    noPlace: "Lieu à confirmer",
    loading: "Chargement…",
    error: "Le calendrier ne peut pas être affiché pour le moment.",
    all: "Voir tout le calendrier dans Amunt",
  },
  ca: {
    locale: "ca-ES",
    practice: "Pròxims assaigs",
    next: "Pròxim assaig:",
    practicePage: "/ca/assaigs/",
    presentation: "Pròximes actuacions",
    noPractice: "De moment no hi ha cap assaig previst.",
    to: "a",
    cancelled: "Anul·lat",
    details: "Informació útil",
    noPlace: "Lloc per confirmar",
    loading: "S’està carregant…",
    error: "Ara mateix no es pot mostrar el calendari.",
    all: "Consulta tot el calendari a Amunt",
  },
  en: {
    locale: "en-CA",
    practice: "Upcoming practices",
    next: "Next practice:",
    practicePage: "/entrainements/",
    presentation: "Upcoming performances",
    noPractice: "No practice is planned at the moment.",
    to: "to",
    cancelled: "Cancelled",
    details: "Good to know",
    noPlace: "Place to be confirmed",
    loading: "Loading…",
    error: "The calendar cannot be shown at the moment.",
    all: "See the whole calendar in Amunt",
  },
};

const requested = new URLSearchParams(window.location.search).get("lang");
const lang = Object.keys(TEXTS).includes(requested) ? requested : "fr";
const texts = TEXTS[lang];

// The API is on the "api." subdomain of the app, or proxied in development.
const { hostname } = window.location;
const local = hostname === "localhost" || hostname === "127.0.0.1";
const API_URL = (local ? "" : `https://api.${hostname}`) + "/api/v1";

async function get(path) {
  const response = await fetch(API_URL + path, { credentials: "omit" });
  if (!response.ok) {
    throw new Error(`${path}: ${response.status}`);
  }
  return response.json();
}

// The list has neither the place nor the description: they are read event by
// event. Without them, the date is still worth showing.
async function getEvents(type, limit) {
  const events = await get(`/events?page=0&limit=${limit}&type=${type}`);
  return Promise.all(
    events.map((event) =>
      get(`/events/${event.uuid}`)
        .then((details) => ({ ...event, ...details }))
        .catch(() => event)
    )
  );
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text) {
    node.textContent = text;
  }
  return node;
}

function link(href, text) {
  const node = element("a", "", text);
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener";
  return node;
}

function format(timestamp, options) {
  return new Intl.DateTimeFormat(texts.locale, {
    timeZone: TIME_ZONE,
    ...options,
  }).format(new Date(timestamp * 1000));
}

const day = { weekday: "long", day: "numeric", month: "long" };
const time = { hour: "numeric", minute: "2-digit" };

function whenItStarts(event) {
  return `${format(event.startDate, day)}, ${format(event.startDate, time)}`;
}

function when(event) {
  const startDay = format(event.startDate, day);
  const endDay = format(event.endDate, day);
  const start = whenItStarts(event);
  if (event.endDate <= event.startDate) {
    return start;
  }
  // An evening that ends after midnight is not an event of several days.
  const severalDays =
    endDay !== startDay && event.endDate - event.startDate > 12 * 3600;
  const end = format(event.endDate, time);
  return `${start} ${texts.to} ${severalDays ? `${endDay}, ` : ""}${end}`;
}

function place(event) {
  const { lat, lng } = event.location || {};
  const query = lat && lng ? `${lat},${lng}` : event.locationName;
  const node = element("p", "place");
  node.append(
    link(
      "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(query),
      event.locationName
    )
  );
  return node;
}

// The next event that takes place is shown in full. The others take a line or
// two, with their name and place only when they differ from it.
function item(event, next) {
  const cancelled = event.cancelled === 1;
  const isNext = event === next;
  const node = element("li", isNext ? "next" : cancelled ? "cancelled" : "");
  if (cancelled) {
    node.append(element("span", "badge", texts.cancelled));
  }
  node.append(element("p", "date", when(event)));
  if (isNext || !next || event.name !== next.name) {
    node.append(element("p", "name", event.name));
  }
  if (
    event.locationName &&
    (isNext || !next || event.locationName !== next.locationName)
  ) {
    node.append(place(event));
  } else if (!event.locationName && !cancelled) {
    // Without this, it would seem to be at the same place as the next event.
    node.append(element("p", "place", texts.noPlace));
  }
  if (isNext && event.description) {
    const details = element("details");
    details.append(
      element("summary", "", texts.details),
      element("p", "description", event.description)
    );
    node.append(details);
  }
  return node;
}

function section(title, events, emptyMessage) {
  const node = element("section");
  node.append(element("h2", "", title));
  if (events.length === 0) {
    node.append(element("p", "message", emptyMessage));
    return node;
  }
  const next = events.find((event) => event.cancelled !== 1);
  const list = element("ul");
  list.append(...events.map((event) => item(event, next)));
  node.append(list);
  return node;
}

async function show() {
  const main = document.getElementById("agenda");
  const footer = element("footer");
  footer.append(link("/events", texts.all));
  document.documentElement.lang = lang;
  main.setAttribute("aria-busy", "true");
  main.replaceChildren(element("p", "message", texts.loading));
  try {
    const [practices, presentations] = await Promise.all([
      getEvents("practice", PRACTICES),
      getEvents("presentation", PRESENTATIONS),
    ]);
    const sections = [section(texts.practice, practices, texts.noPractice)];
    if (presentations.length > 0) {
      sections.push(section(texts.presentation, presentations));
    }
    main.replaceChildren(...sections, footer);
  } catch (error) {
    console.error(error);
    main.replaceChildren(element("p", "message", texts.error), footer);
  }
  main.removeAttribute("aria-busy");
}

// The line is an extra on the page that embeds it: when there is nothing to
// say, or when the calendar cannot be read, it stays empty.
async function showNext() {
  document.documentElement.lang = lang;
  try {
    const events = await get(`/events?page=0&limit=${PRACTICES}&type=practice`);
    const next = events.find((event) => event.cancelled !== 1);
    if (next) {
      const node = link(WEBSITE + texts.practicePage, `${texts.next} `);
      node.target = "_top";
      node.append(element("strong", "", whenItStarts(next)));
      document.getElementById("agenda").replaceChildren(node);
    }
  } catch (error) {
    console.error(error);
  }
}

// The page that embeds this one cannot see its height: tell it, now and each
// time it changes ("À savoir" opened, narrower screen...). See the README.
function shareHeight() {
  new ResizeObserver(() => {
    const { height } = document.body.getBoundingClientRect();
    window.parent.postMessage({ agendaHeight: Math.ceil(height) }, "*");
  }).observe(document.body);
}

if (document.documentElement.classList.contains("line")) {
  showNext();
} else {
  if (window.parent !== window) {
    shareHeight();
  }
  show();
}
