let schools = [];

const knownAddresses = [
  { label: "Långströmsgatan 6, Göteborg", lat: 57.7135, lng: 11.8998, aliases: ["långströmsgatan", "langstromsgatan", "hakefjordsgatan", "jättesten"] },
  { label: "Lindholmen, Göteborg", lat: 57.7086, lng: 11.9400, aliases: ["lindholmen", "ceresgatan"] },
  { label: "Eriksberg, Göteborg", lat: 57.7019, lng: 11.9145, aliases: ["eriksberg", "astris"] },
  { label: "Kvillebäcken, Göteborg", lat: 57.7250, lng: 11.9480, aliases: ["kville", "kvillebäcken", "kvillebacken"] }
];

const $ = (id) => document.getElementById(id);

function fmt(value, suffix = "") {
  if (value === null || value === undefined || Number.isNaN(value)) return "n/a";
  return `${value}${suffix}`;
}

function normalize(text) {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—]/g, "-");
}

function distanceKm(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function getPointFromAddress(input) {
  const q = normalize(input);
  const match = knownAddresses.find(a => a.aliases.some(alias => q.includes(normalize(alias))));
  return match || knownAddresses[0];
}

function sourceLinks(school) {
  return (school.sources || [])
    .map(src => `<a href="${src.url}" target="_blank" rel="noopener">${src.label}</a>`)
    .join(" · ");
}

function dataFreshness(school) {
  const year = school.dataYear || "Unknown";
  const verified = school.lastVerified || "Not verified";
  return `
    <div class="data-freshness" title="Ratings and admission data are year-specific and should be refreshed when new annual data is available.">
      <span>Data year: <strong>${year}</strong></span>
      <span>Last verified: <strong>${verified}</strong></span>
    </div>
  `;
}

function nearbyFitScore(school) {
  const home = knownAddresses[0];
  const distance = distanceKm(home, school);
  const continuityBonus = school.grades === "F–9" ? 8 : 0;
  const socialContinuityBonus = school.name === "Jättestensskolan" ? 18 : 0;
  const preferredAreaBonus = ["Herrgårdsskolan", "Taubeskolan", "Lerlyckeskolan", "Innovitaskolan St Jörgen"].includes(school.name) ? 8 : 0;
  const privateQueuePenalty = school.name === "Fridaskolan Kvillebäcken" ? 35 : 0;
  return school.qualityScore * 0.52 + school.admissionScore * 0.22 + continuityBonus + socialContinuityBonus + preferredAreaBonus - distance * 3 - privateQueuePenalty;
}

function sortSchools(list, sortMode) {
  const copy = [...list];
  if (sortMode === "admission") {
    return copy.sort((a, b) => (b.admissionScore - a.admissionScore) || (b.qualityScore - a.qualityScore));
  }
  if (sortMode === "nearbyFit") {
    return copy.sort((a, b) => nearbyFitScore(b) - nearbyFitScore(a));
  }
  if (sortMode === "name") {
    return copy.sort((a, b) => a.name.localeCompare(b.name, "sv"));
  }
  return copy.sort((a, b) => (b.qualityScore - a.qualityScore) || (b.admissionScore - a.admissionScore));
}

function sortDescription(sortMode) {
  const descriptions = {
    quality: "Sorted by quality / rating score. This is best for a city-wide view; it does not mean admission is realistic.",
    nearbyFit: "Sorted for a Långströmsgatan 6 F0 scenario using quality, admission realism, distance, grade continuity and known local preferences.",
    admission: "Sorted by admission realism. This can put safer-but-lower-rated schools above stronger schools, so use it as a risk view only.",
    name: "Sorted alphabetically."
  };
  return descriptions[sortMode] || descriptions.quality;
}

function schoolCard(school) {
  const privateBadge = school.type === "Fristående" ? "warn" : "good";
  return `
    <article class="school-card">
      <h3>${school.name}</h3>
      <p class="card-meta">${school.area}<br>${school.address}</p>
      <div class="badges">
        <span class="badge ${privateBadge}">${school.type}</span>
        <span class="badge">${school.grades}</span>
        <span class="badge">${school.profile}</span>
      </div>
      ${dataFreshness(school)}
      <div class="metric-row"><span>Quality score</span><strong>${school.qualityScore}/100</strong></div>
      <div class="metric-row"><span>Admission realism</span><strong>${school.admissionScore}/100</strong></div>
      <div class="metric-row"><span>F0 satisfaction</span><strong>${fmt(school.f0Satisfaction)}</strong></div>
      <div class="metric-row"><span>Safety / trygghet</span><strong>${fmt(school.safety)}</strong></div>
      <p class="card-meta"><strong>Decision note:</strong> ${school.decisionNote}</p>
      <p class="sources">Sources: ${sourceLinks(school)}</p>
    </article>
  `;
}

function renderDirectory() {
  const q = normalize($("schoolSearch").value);
  const type = $("typeFilter").value;
  const grade = $("gradeFilter").value;
  const sortMode = $("sortFilter").value;
  const filtered = schools.filter(s => {
    const haystack = normalize(`${s.name} ${s.type} ${s.area} ${s.profile} ${s.grades}`);
    const matchesSearch = !q || haystack.includes(q);
    const matchesType = type === "all" || s.type === type;
    const matchesGrade = grade === "all" || normalize(s.grades).includes(normalize(grade));
    return matchesSearch && matchesType && matchesGrade;
  });
  const sorted = sortSchools(filtered, sortMode);

  $("sortNote").textContent = sortDescription(sortMode);
  $("schoolGrid").innerHTML = sorted.map(schoolCard).join("") || `<p>No schools matched your filter.</p>`;
}

function renderNearby() {
  const point = getPointFromAddress($("addressInput").value);
  const rows = schools
    .map(s => ({ ...s, distance: distanceKm(point, s) }))
    .filter(s => s.grades.includes("F") && s.distance < 8.5)
    .sort((a, b) => {
      const scoreA = a.qualityScore * 0.45 + a.admissionScore * 0.35 - a.distance * 4 + (a.grades === "F–9" ? 8 : 0);
      const scoreB = b.qualityScore * 0.45 + b.admissionScore * 0.35 - b.distance * 4 + (b.grades === "F–9" ? 8 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 7);

  $("nearbyResults").innerHTML = `
    <p class="section-note">Matched address base: <strong>${point.label}</strong>. Distances are straight-line estimates in this MVP, not official Göteborg school-route distances.</p>
    ${rows.map((s, index) => `
      <article class="nearby-card">
        <div>
          <p class="eyebrow">Rank ${index + 1}</p>
          <h3>${s.name}</h3>
          <p class="card-meta">${s.area} · ${s.type} · ${s.grades}</p>
          ${dataFreshness(s)}
          <p>${s.decisionNote}</p>
          <div class="badges">
            <span class="badge">Quality ${s.qualityScore}</span>
            <span class="badge">Admission ${s.admissionScore}</span>
          </div>
        </div>
        <div class="distance">
          <strong>${s.distance.toFixed(1)} km</strong>
          <span>straight-line estimate</span>
        </div>
      </article>
    `).join("")}
  `;
}

function bar(label, value, max = 100, suffix = "") {
  const safeValue = value === null || value === undefined ? 0 : value;
  const width = Math.max(0, Math.min(100, (safeValue / max) * 100));
  return `
    <div class="bar-row">
      <span>${label}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
      <span class="bar-value">${value === null || value === undefined ? "n/a" : `${value}${suffix}`}</span>
    </div>
  `;
}

function findSchoolByName(name) {
  const q = normalize(name);
  return schools.find(s => normalize(s.name) === q) || schools.find(s => normalize(s.name).includes(q) || q.includes(normalize(s.name)));
}

function renderCompare() {
  const selected = Array.from(document.querySelectorAll(".compareSchool"))
    .map(input => findSchoolByName(input.value))
    .filter(Boolean)
    .filter((s, index, arr) => arr.findIndex(x => x.name === s.name) === index)
    .slice(0, 3);

  if (!selected.length) {
    $("compareOutput").innerHTML = `<p>No matching schools found.</p>`;
    return;
  }

  const bestQuality = [...selected].sort((a, b) => b.qualityScore - a.qualityScore)[0];
  const bestAdmission = [...selected].sort((a, b) => b.admissionScore - a.admissionScore)[0];
  const bestContinuity = selected.find(s => s.grades === "F–9") || selected[0];

  $("compareOutput").innerHTML = `
    <div class="chart-panel">
      <p class="chart-title">Quality score</p>
      ${selected.map(s => bar(s.name, s.qualityScore, 100)).join("")}
    </div>
    <div class="chart-panel">
      <p class="chart-title">Admission realism</p>
      ${selected.map(s => bar(s.name, s.admissionScore, 100)).join("")}
    </div>
    <div class="compare-grid">
      ${selected.map(s => `
        <article class="compare-card">
          <h3>${s.name}</h3>
          <p class="card-meta">${s.area} · ${s.type} · ${s.grades}</p>
          ${dataFreshness(s)}
          ${bar("F0 satisfaction", s.f0Satisfaction, 10)}
          ${bar("Trygghet", s.safety, 10)}
          ${bar("Studiero", s.studyPeace, 10)}
          ${bar("Parent satisfaction", s.parentSatisfaction, 10)}
          <p><strong>Admission:</strong> ${s.admissionNote}</p>
          <p><strong>Academic signal:</strong> ${s.academicSignal}</p>
          <p class="sources">Sources: ${sourceLinks(s)}</p>
        </article>
      `).join("")}
    </div>
    <div class="recommendation">
      <strong>Recommendation logic:</strong> Best quality signal: <strong>${bestQuality.name}</strong>. Best admission realism: <strong>${bestAdmission.name}</strong>. Best long-term grade continuity among selected: <strong>${bestContinuity.name}</strong>. Rank by the outcome you care about most, because one school rarely wins on every factor.
    </div>
  `;
}

async function init() {
  const response = await fetch("./data/schools.json");
  schools = await response.json();

  $("schoolNames").innerHTML = schools.map(s => `<option value="${s.name}"></option>`).join("");

  ["schoolSearch", "typeFilter", "gradeFilter", "sortFilter"].forEach(id => $(id).addEventListener("input", renderDirectory));
  $("findNearbyBtn").addEventListener("click", renderNearby);
  $("compareBtn").addEventListener("click", renderCompare);

  renderDirectory();
  renderNearby();
  renderCompare();
}

init().catch(err => {
  console.error(err);
  document.body.innerHTML = `<main class="section"><h1>Could not load app data</h1><p>${err.message}</p></main>`;
});
