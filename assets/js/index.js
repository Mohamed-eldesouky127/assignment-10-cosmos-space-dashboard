const APOD_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const LAUNCHES_URL = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
const PLANETS_URL = "https://api.le-systeme-solaire.net/rest/bodies/";
const PLANETS_TOKEN = "";
const PLACEHOLDER = "./assets/images/placeholder.webp";
const LAUNCH_PLACEHOLDER = "./assets/images/launch-placeholder.png";

const $ = (id) => document.getElementById(id);
const setText = (id, value) => ($(id).textContent = value);

async function getJSON(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const plain = (html) =>
  new DOMParser().parseFromString(html || "", "text/html").body.textContent.trim();

const esc = (value) =>
  String(value ?? "N/A").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const formatDate = (date, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options });

const num = (n, digits = 0) =>
  typeof n === "number" ? n.toLocaleString("en-US", { maximumFractionDigits: digits }) : "N/A";

const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const target = link.dataset.section;
    document.querySelectorAll(".app-section").forEach((section) => {
      section.classList.toggle("hidden", section.dataset.section !== target);
    });
    navLinks.forEach((l) => {
      const active = l === link;
      l.classList.toggle("bg-blue-500/10", active);
      l.classList.toggle("text-blue-400", active);
      l.classList.toggle("text-slate-300", !active);
    });
    $("sidebar").classList.remove("sidebar-open");
  });
});

$("sidebar-toggle").addEventListener("click", () => $("sidebar").classList.toggle("sidebar-open"));

const dateInput = $("apod-date-input");
let fullImageUrl = "";

function showDateLabel(value) {
  const label = dateInput.parentElement.querySelector("span");
  label.textContent = formatDate(value);
}

async function loadApod(date) {
  $("apod-loading").classList.remove("hidden");
  $("apod-image").classList.add("hidden");
  try {
    const url = date ? `${APOD_URL}/${date.slice(2).replaceAll("-", "")}` : `${APOD_URL}?per_page=1`;
    const data = await getJSON(url);
    const apod = Array.isArray(data) ? data[0] : data;

    fullImageUrl = apod.hdurl || "";
    let src = PLACEHOLDER;
    if (apod.hdurl) {
      const resized = new URL(apod.hdurl);
      resized.searchParams.set("w", "1200");
      resized.searchParams.delete("h");
      src = resized.href;
    }
    $("apod-image").src = src;
    $("apod-image").alt = plain(apod.title);

    dateInput.value = apod.date;
    showDateLabel(apod.date);
    setText("apod-date", `Astronomy Picture of the Day - ${formatDate(apod.date)}`);
    setText("apod-title", plain(apod.title));
    setText("apod-date-detail", formatDate(apod.date));
    setText("apod-date-info", apod.date);
    setText("apod-explanation", plain(apod.explanation));
    setText("apod-copyright", apod.copyright ? `© ${plain(apod.copyright)}` : "");
    setText("apod-media-type", apod.media_type === "video" ? "Video" : "Image");
  } catch (err) {
    console.error(err);
    fullImageUrl = "";
    $("apod-image").src = PLACEHOLDER;
    setText("apod-title", "Could not load the picture");
    setText("apod-explanation", err.message);
    setText("apod-copyright", "");
  } finally {
    $("apod-loading").classList.add("hidden");
    $("apod-image").classList.remove("hidden");
  }
}

dateInput.max = new Date().toLocaleDateString("en-CA");
dateInput.addEventListener("change", () => dateInput.value && showDateLabel(dateInput.value));
$("load-date-btn").addEventListener("click", () => loadApod(dateInput.value));
$("today-apod-btn").addEventListener("click", () => loadApod());
$("apod-image-container")
  .querySelector("button")
  .addEventListener("click", () => fullImageUrl && window.open(fullImageUrl, "_blank", "noopener"));

function launchInfo(launch) {
  const net = new Date(launch.net);
  return {
    name: launch.name,
    status: launch.status?.abbrev,
    company: launch.launch_service_provider?.name,
    rocket: launch.rocket?.configuration?.name,
    location: launch.pad?.location?.name,
    country: launch.pad?.country?.name,
    description: launch.mission?.description || "No description yet.",
    image: launch.image?.image_url || LAUNCH_PLACEHOLDER,
    date: formatDate(net),
    time: `${net.toISOString().slice(11, 16)} UTC`,
    days: Math.max(0, Math.ceil((net - Date.now()) / 86400000)),
  };
}

const statusColor = (status) =>
  status === "Go" ? "bg-green-500/20 text-green-400" : "bg-blue-500/20 text-blue-400";

function featuredTemplate(l) {
  const box = (label, value) => `
    <div class="bg-slate-900/50 rounded-xl p-4">
      <p class="text-xs text-slate-400 mb-1">${label}</p>
      <p class="font-semibold text-sm">${esc(value)}</p>
    </div>`;
  return `
    <div class="bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
      <div>
        <div class="flex items-center gap-3 mb-4">
          <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold"><i class="fas fa-star"></i> Featured Launch</span>
          <span class="px-4 py-1.5 rounded-full text-sm font-semibold ${statusColor(l.status)}">${esc(l.status)}</span>
        </div>
        <h3 class="text-3xl font-bold mb-3 leading-tight">${esc(l.name)}</h3>
        <p class="text-slate-400 mb-4"><i class="fas fa-building"></i> ${esc(l.company)} &nbsp; <i class="fas fa-rocket"></i> ${esc(l.rocket)}</p>
        <p class="text-2xl font-bold text-blue-400 mb-4">${l.days} <span class="text-xs text-slate-400">Days Until Launch</span></p>
        <div class="grid xl:grid-cols-2 gap-4 mb-6">
          ${box("Launch Date", l.date)}${box("Launch Time", l.time)}
          ${box("Location", l.location)}${box("Country", l.country)}
        </div>
        <p class="text-slate-300 leading-relaxed">${esc(l.description)}</p>
      </div>
      <div class="relative min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
        <img class="w-full h-full object-cover" src="${esc(l.image)}" alt="${esc(l.name)}">
      </div>
    </div>`;
}

function cardTemplate(l) {
  const row = (icon, value) => `
    <div class="flex items-center gap-2 text-sm">
      <i class="fas fa-${icon} text-slate-500 w-4"></i>
      <span class="text-slate-300 line-clamp-1">${esc(value)}</span>
    </div>`;
  return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group">
      <div class="relative h-48 bg-slate-900/50">
        <img class="w-full h-full object-cover" src="${esc(l.image)}" alt="${esc(l.name)}">
        <span class="absolute top-3 right-3 px-3 py-1 bg-slate-900/95 rounded-full text-xs font-semibold">${esc(l.status)}</span>
      </div>
      <div class="p-5">
        <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400">${esc(l.name)}</h4>
        <p class="text-sm text-slate-400 mb-3">${esc(l.company)}</p>
        <div class="space-y-2">
          ${row("calendar", l.date)}${row("clock", l.time)}
          ${row("rocket", l.rocket)}${row("map-marker-alt", l.location)}
        </div>
      </div>
    </div>`;
}

async function loadLaunches() {
  $("launches-grid").innerHTML = `<p class="col-span-full text-center text-slate-400">Loading launches...</p>`;
  $("featured-launch").innerHTML = "";
  try {
    const { results } = await getJSON(LAUNCHES_URL);
    const launches = results.map(launchInfo);
    setText("launches-count", `${launches.length} Launches`);
    setText("launches-count-mobile", launches.length);
    if (launches.length) $("featured-launch").innerHTML = featuredTemplate(launches[0]);
    $("launches-grid").innerHTML = launches.slice(1).map(cardTemplate).join("");
  } catch (err) {
    console.error(err);
    $("launches-grid").innerHTML = `<p class="col-span-full text-center text-red-400">Could not load launches (${esc(err.message)})</p>`;
  }
}

const AU = 149597870.7;
const EARTH_MASS = 5.972e24;
const PLANET_META = {
  mercury: { color: "#eab308", type: "Terrestrial", text: "The smallest planet and the closest one to the Sun." },
  venus: { color: "#f97316", type: "Terrestrial", text: "A rocky world wrapped in thick clouds, and the hottest planet." },
  earth: { color: "#3b82f6", type: "Terrestrial", text: "Our home, the only planet known to harbor life." },
  mars: { color: "#ef4444", type: "Terrestrial", text: "The red planet, coloured by iron oxide on its surface." },
  jupiter: { color: "#fb923c", type: "Gas Giant", text: "The largest planet, famous for its Great Red Spot." },
  saturn: { color: "#facc15", type: "Gas Giant", text: "A gas giant known for its bright ring system." },
  uranus: { color: "#06b6d4", type: "Ice Giant", text: "An ice giant that rotates tipped on its side." },
  neptune: { color: "#2563eb", type: "Ice Giant", text: "The farthest planet, with very strong winds." },
};

let planets = {};
const massKg = (p) => p.mass.massValue * 10 ** p.mass.massExponent;

function showPlanet(id) {
  const p = planets[id];
  if (!p) return;
  const image = $("planet-detail-image");
  image.src = `./assets/images/${id}.png`;
  image.alt = p.englishName;

  const values = {
    "planet-detail-name": p.englishName,
    "planet-detail-description": PLANET_META[id].text,
    "planet-distance": `${num(p.semimajorAxis / 1e6, 1)}M km`,
    "planet-radius": `${num(p.meanRadius)} km`,
    "planet-mass": `${p.mass.massValue.toFixed(2)} × 10^${p.mass.massExponent} kg`,
    "planet-density": `${num(p.density, 2)} g/cm³`,
    "planet-orbital-period": `${num(p.sideralOrbit, 1)} days`,
    "planet-rotation": `${num(p.sideralRotation, 1)} hours`,
    "planet-moons": p.moons?.length ?? 0,
    "planet-gravity": `${num(p.gravity, 2)} m/s²`,
    "planet-discoverer": p.discoveredBy || "Known since antiquity",
    "planet-discovery-date": p.discoveryDate || "Ancient times",
    "planet-body-type": p.bodyType,
    "planet-volume": p.vol ? `${p.vol.volValue} × 10^${p.vol.volExponent} km³` : "N/A",
    "planet-perihelion": `${num(p.perihelion / 1e6, 1)}M km`,
    "planet-aphelion": `${num(p.aphelion / 1e6, 1)}M km`,
    "planet-eccentricity": p.eccentricity,
    "planet-inclination": `${p.inclination}°`,
    "planet-axial-tilt": `${p.axialTilt}°`,
    "planet-temp": `${num(p.avgTemp - 273.15)}°C`,
    "planet-escape": `${num(p.escape / 1000, 2)} km/s`,
  };
  Object.entries(values).forEach(([elementId, value]) => setText(elementId, value));

  $("planet-facts").innerHTML = [
    `${PLANET_META[id].type} planet`,
    `${num(p.semimajorAxis / AU, 2)} AU from the Sun`,
    `Diameter of ${num(p.meanRadius * 2)} km`,
    `${p.moons?.length ?? 0} known moons`,
  ]
    .map((fact) => `<li class="flex items-start"><i class="fas fa-check text-green-400 mt-1 mr-2"></i><span class="text-slate-300">${esc(fact)}</span></li>`)
    .join("");
}

function renderTable() {
  const cell = (value) => `<td class="px-4 md:px-6 py-3 text-slate-300 text-sm whitespace-nowrap">${esc(value)}</td>`;
  $("planet-comparison-tbody").innerHTML = Object.keys(PLANET_META)
    .filter((id) => planets[id])
    .map((id) => {
      const p = planets[id];
      return `<tr class="hover:bg-slate-800/30">
        <td class="px-4 md:px-6 py-3 sticky left-0 bg-slate-800 z-10">
          <div class="flex items-center space-x-2">
            <div class="w-6 h-6 rounded-full" style="background-color:${PLANET_META[id].color}"></div>
            <span class="font-semibold text-sm">${esc(p.englishName)}</span>
          </div>
        </td>
        ${cell(num(p.semimajorAxis / AU, 2))}
        ${cell(num(p.meanRadius * 2))}
        ${cell(num(massKg(p) / EARTH_MASS, 3))}
        ${cell(`${num(p.sideralOrbit)} days`)}
        ${cell(p.moons?.length ?? 0)}
        ${cell(PLANET_META[id].type)}
      </tr>`;
    })
    .join("");
}


async function loadPlanets() {
  try {
    const { bodies } = await getJSON(PLANETS_URL);

    planets = {};

    bodies
      .filter((b) => b.isPlanet)
      .forEach((b) => {
        planets[b.englishName.toLowerCase()] = b;
      });

    renderTable();
    showPlanet("earth");

  } catch (err) {
    console.error("Planets API Error:", err);

    setText(
      "planet-detail-description",
      `Could not load planet data (${err.message})`
    );
  }
}


document.querySelectorAll(".planet-card").forEach((card) => {
  card.addEventListener("click", () => showPlanet(card.dataset.planetId));
});

loadApod();
loadLaunches();
loadPlanets();
