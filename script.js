/* =========================================================
   RAKSHA — Women's Safety Ecosystem
   Complete script.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initSafeJourney();
  initSafeRoute();
  initSOS();
  initJourneyCheckIn();
  initReports();
  initContacts();
  initRakshakAI();
  initQuiz();
  initNotifications();
  initFakeCall();
  initSiren();
  initShakeToSOS();
  initTravelModeToggle();

  loadContacts();
  updateAdminStats();
  updateZoneStats();
  initDangerRadar();
});

/* =========================================================
   GLOBAL STATE
   ========================================================= */

let activeJourney = null;
let journeyTimerInterval = null;

let reports = [];
let contacts = [];

let sosActive = false;
let sosWatchId = null;
let sosLocation = null;

let routeMap = null;
let currentLocation = null;
let currentMarker = null;
let destinationMarker = null;
let routeLayers = [];

let selectedDestination = null;
let calculatedRoutes = [];
let selectedRouteIndex = 0;
let travelMode = "foot";


/* =========================================================
   NAVIGATION
   ========================================================= */

function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-link");
  const gotoButtons = document.querySelectorAll(".goto-btn");

  navButtons.forEach(button => {
    button.addEventListener("click", () => {
      const sectionId = button.dataset.section;
      showSection(sectionId);
    });
  });

  gotoButtons.forEach(button => {
    button.addEventListener("click", () => {
      const sectionId = button.dataset.target;
      showSection(sectionId);
    });
  });
}

function showSection(sectionId) {
  const sections =
    document.querySelectorAll(".page-section");

  sections.forEach(section => {
    section.classList.remove("active-section");
  });

  const target =
    document.getElementById(sectionId);

  if (target) {
    target.classList.add("active-section");
  }

  const navButtons =
    document.querySelectorAll(".nav-link");

  navButtons.forEach(button => {
    button.classList.remove("active");

    if (
      button.dataset.section === sectionId
    ) {
      button.classList.add("active");
    }
  });

  const pageTitle =
    document.getElementById("pageTitle");

  const titles = {
    dashboard: "Safety Dashboard",
    journey: "Safe Journey",
    route: "SafeRoute",
    report: "Report Concern",
    ai: "Rakshak AI",
    quiz: "Cyber Safety Quiz",
    contacts: "Trusted Circle",
    admin: "Command Center"
  };

  if (pageTitle) {
    pageTitle.textContent =
      titles[sectionId] || "RAKSHA";
  }

  if (sectionId === "route") {
    setTimeout(() => {
      initRouteMap();
    }, 150);
  }
}


/* =========================================================
   SAFE JOURNEY
   ========================================================= */

function initSafeJourney() {
  const form =
    document.getElementById("journeyForm");

  const safeButton =
    document.getElementById("safeButton");

  const cancelButton =
    document.getElementById("cancelJourney");

  if (form) {
    form.addEventListener("submit", startJourney);
  }

  if (safeButton) {
    safeButton.addEventListener(
      "click",
      markJourneySafe
    );
  }

  if (cancelButton) {
    cancelButton.addEventListener(
      "click",
      cancelJourney
    );
  }
}

function startJourney(event) {
  event.preventDefault();

  if (activeJourney) {
    showToast(
      "A journey is already active.",
      "warning"
    );
    return;
  }

  const start =
    document.getElementById("journeyStart").value;

  const destination =
    document.getElementById(
      "journeyDestination"
    ).value;

  const duration =
    parseInt(
      document.getElementById(
        "journeyDuration"
      ).value
    );

  const contact =
    document.getElementById(
      "journeyContact"
    ).value;

  activeJourney = {
    start,
    destination,
    duration,
    contact,
    remaining: duration * 60,
    startedAt: Date.now()
  };

  document.getElementById(
    "journeyStatus"
  ).textContent = "Active";

  document.getElementById(
    "journeyState"
  ).textContent = "Journey Active";

  document.getElementById(
    "journeyDetails"
  ).innerHTML =
    `From <strong>${escapeHTML(start)}</strong> ` +
    `to <strong>${escapeHTML(destination)}</strong><br>` +
    `Trusted contact: <strong>${escapeHTML(contact)}</strong>`;

  document.getElementById(
    "safeButton"
  ).disabled = false;

  document.getElementById(
    "cancelJourney"
  ).disabled = false;

  addActivity(
    "Safe journey started",
    `${start} → ${destination}`
  );

  updateAdminStats();

  showToast(
    "Safe Journey started successfully.",
    "success"
  );

  startJourneyTimer();
}

function startJourneyTimer() {
  clearInterval(journeyTimerInterval);

  updateJourneyTimer();

  journeyTimerInterval =
    setInterval(() => {

      if (!activeJourney) {
        clearInterval(
          journeyTimerInterval
        );
        return;
      }

      activeJourney.remaining--;

      updateJourneyTimer();

      if (
        activeJourney.remaining <= 0
      ) {
        clearInterval(
          journeyTimerInterval
        );

        showToast(
          "Journey timer finished. Please check in.",
          "warning"
        );

        document.getElementById(
          "journeyState"
        ).textContent =
          "Check-in Required";

        startJourneyCheckIn();
      }

    }, 1000);
}


/* =========================================================
   JOURNEY CHECK-IN — AUTO-SOS ESCALATION
   ========================================================= */

let journeyCheckInterval = null;

function startJourneyCheckIn() {

  const modal =
    document.getElementById("journeyCheckModal");

  const secondsLabel =
    document.getElementById("journeyCheckSeconds");

  if (!modal) return;

  let secondsLeft = 30;

  if (secondsLabel) {
    secondsLabel.textContent = secondsLeft;
  }

  modal.classList.add("active");
  modal.classList.add("show");

  clearInterval(journeyCheckInterval);

  journeyCheckInterval =
    setInterval(() => {

      secondsLeft--;

      if (secondsLabel) {
        secondsLabel.textContent =
          Math.max(0, secondsLeft);
      }

      if (secondsLeft <= 0) {

        clearInterval(journeyCheckInterval);
        closeJourneyCheckIn();

        showToast(
          "No check-in received — SOS triggered automatically.",
          "danger"
        );

        // Same emergency flow as pressing the SOS button, so the
        // journey's trusted contact receives the same live-location alert.
        activateSOS("journey-timeout");

        finishJourney("Auto-SOS (missed check-in)");

      }

    }, 1000);
}

function closeJourneyCheckIn() {

  clearInterval(journeyCheckInterval);

  const modal =
    document.getElementById("journeyCheckModal");

  if (modal) {
    modal.classList.remove("active");
    modal.classList.remove("show");
  }
}

function initJourneyCheckIn() {

  const safeBtn =
    document.getElementById("journeyCheckSafeBtn");

  const sosBtn =
    document.getElementById("journeyCheckSOSBtn");

  if (safeBtn) {
    safeBtn.addEventListener("click", () => {
      closeJourneyCheckIn();
      markJourneySafe();
    });
  }

  if (sosBtn) {
    sosBtn.addEventListener("click", () => {
      closeJourneyCheckIn();
      activateSOS("journey-timeout");
      finishJourney("SOS triggered manually");
    });
  }
}

function updateJourneyTimer() {
  if (!activeJourney) return;

  const seconds =
    Math.max(
      0,
      activeJourney.remaining
    );

  const minutes =
    Math.floor(seconds / 60);

  const remainingSeconds =
    seconds % 60;

  document.getElementById(
    "journeyTimer"
  ).textContent =
    `${String(minutes).padStart(2, "0")}:` +
    `${String(remainingSeconds).padStart(2, "0")}`;
}

function markJourneySafe() {
  if (!activeJourney) return;

  addActivity(
    "Journey check-in completed",
    "User marked themselves safe."
  );

  finishJourney(
    "I'm Safe"
  );

  showToast(
    "Journey marked as safe.",
    "success"
  );
}

function cancelJourney() {
  if (!activeJourney) return;

  finishJourney(
    "Cancelled"
  );

  showToast(
    "Journey cancelled.",
    "info"
  );
}

function finishJourney(reason) {
  clearInterval(
    journeyTimerInterval
  );

  activeJourney = null;

  document.getElementById(
    "journeyStatus"
  ).textContent = "Inactive";

  document.getElementById(
    "journeyState"
  ).textContent =
    "No Active Journey";

  document.getElementById(
    "journeyTimer"
  ).textContent = "00:00";

  document.getElementById(
    "journeyDetails"
  ).textContent =
    `Journey ${reason}. Start a new journey to activate monitoring.`;

  document.getElementById(
    "safeButton"
  ).disabled = true;

  document.getElementById(
    "cancelJourney"
  ).disabled = true;

  updateAdminStats();
}


/* =========================================================
   SAFEROUTE
   OpenStreetMap + Leaflet + Nominatim + OSRM
   ========================================================= */

function initSafeRoute() {
  const gpsButton =
    document.getElementById(
      "useCurrentLocation"
    );

  const findButton =
    document.getElementById(
      "findRoutes"
    );

  const destinationInput =
    document.getElementById(
      "routeTo"
    );

  if (gpsButton) {
    gpsButton.addEventListener(
      "click",
      getCurrentLocation
    );
  }

  if (findButton) {
    findButton.addEventListener(
      "click",
      findRoutes
    );
  }

  if (destinationInput) {

    destinationInput.addEventListener(
      "input",
      debounce(
        searchDestinations,
        500
      )
    );

    destinationInput.addEventListener(
      "keydown",
      event => {

        if (event.key === "Enter") {
          event.preventDefault();
          findRoutes();
        }

      }
    );
  }

  initRouteMap();
}


/* =========================================================
   TRAVEL MODE TOGGLE (Walking / Driving)
   ========================================================= */

function initTravelModeToggle() {

  const pills =
    document.querySelectorAll(".mode-pill");

  if (!pills.length) return;

  pills.forEach(pill => {
    pill.addEventListener("click", () => {

      pills.forEach(p => p.classList.remove("active"));
      pill.classList.add("active");

      travelMode = pill.dataset.mode;

      if (calculatedRoutes.length && selectedDestination) {
        findRoutes();
      }

    });
  });
}


/* =========================================================
   MAP
   ========================================================= */

function initRouteMap() {
  if (!window.L) {
    console.error(
      "Leaflet library not loaded."
    );
    return;
  }

  const mapElement =
    document.getElementById(
      "mapCanvas"
    );

  if (!mapElement) return;

  if (!routeMap) {

    routeMap =
      L.map("mapCanvas")
        .setView(
          [28.4744, 77.5040],
          13
        );

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,

        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">' +
          'OpenStreetMap</a> contributors'
      }
    ).addTo(routeMap);

    renderDangerZonesOnMap();

  }

  setTimeout(() => {
    routeMap.invalidateSize();
  }, 200);
}


/* =========================================================
   ZONE EMOJI MAP
   ========================================================= */

const CONCERN_EMOJI = {
  "Poor Lighting": "💡",
  "Poor CCTV": "📹",
  "Overcrowding": "👥",
  "Isolation": "🌳",
  "Low Footfall": "👣",
  "Eve-teasing hotspot": "😠",
  "Harassment Reports": "🚫",
  "Limited Transport": "🚌"
};

function getZoneEmoji(zone) {

  if (zone.type === "concern") {
    return CONCERN_EMOJI[zone.concern] || "⚠️";
  }

  const crime = (zone.crime || "").toLowerCase();

  if (
    crime.includes("rape") ||
    crime.includes("murder") ||
    crime.includes("kidnap")
  ) {
    return "🚨";
  }

  if (
    crime.includes("molest") ||
    crime.includes("assault") ||
    crime.includes("disrobing") ||
    crime.includes("abuse")
  ) {
    return "⚠️";
  }

  if (crime.includes("harass")) {
    return "📢";
  }

  return "🔴";
}

function getZoneColor(level) {

  if (level === "high") return "#e8445f";
  if (level === "medium") return "#f59e0b";
  return "#6d8cff";
}


/* =========================================================
   DRAW DANGER ZONES + HELP POINTS ON MAP
   ========================================================= */

let dangerZoneLayerGroup = null;

function renderDangerZonesOnMap() {

  if (!routeMap) return;

  // Clear any existing zone layer group first (safe to call more than once)
  if (dangerZoneLayerGroup && routeMap.hasLayer(dangerZoneLayerGroup)) {
    routeMap.removeLayer(dangerZoneLayerGroup);
  }

  dangerZoneLayerGroup = L.layerGroup();

  dangerZones.forEach(zone => {

    const color = getZoneColor(zone.level);
    const emoji = getZoneEmoji(zone);

    const circle = L.circle(
      [zone.lat, zone.lng],
      {
        radius: zone.radius,
        color: color,
        weight: 1,
        fillColor: color,
        fillOpacity: 0.15
      }
    );

    const emojiIcon = L.divIcon({
      className: "zone-emoji-icon",
      html: `<span class="zone-emoji zone-emoji-${zone.level}">${emoji}</span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const emojiMarker = L.marker(
      [zone.lat, zone.lng],
      { icon: emojiIcon }
    );

    const popupHTML = buildZonePopup(zone, emoji);

    circle.bindPopup(popupHTML);
    emojiMarker.bindPopup(popupHTML);

    circle.addTo(dangerZoneLayerGroup);
    emojiMarker.addTo(dangerZoneLayerGroup);

  });

  helpPoints.forEach(point => {

    const helpIcon = L.divIcon({
      className: "zone-emoji-icon",
      html: `<span class="zone-emoji zone-emoji-help">🟢</span>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    const marker = L.marker(
      [point.lat, point.lng],
      { icon: helpIcon }
    );

    marker.bindPopup(`
      <strong>🟢 ${escapeHTML(point.name)}</strong>
    `);

    marker.addTo(dangerZoneLayerGroup);

  });

  dangerZoneLayerGroup.addTo(routeMap);

  updateZoneStats();
}

function buildZonePopup(zone, emoji) {

  if (zone.type === "concern") {

    const collegeLine = zone.college
      ? `<br><small>🎓 Near: ${escapeHTML(zone.college)}</small>`
      : "";

    const psLine = zone.policeStation
      ? `<br><small>👮 Nearest PS: ${escapeHTML(zone.policeStation)}</small>`
      : "";

    return `
      <strong>${emoji} ${escapeHTML(zone.concern)} (${escapeHTML(cap(zone.level))} concern)</strong>
      <br><small>${escapeHTML(zone.area || "")}</small>
      ${zone.note ? `<br><small>${escapeHTML(zone.note)}</small>` : ""}
      ${collegeLine}
      ${psLine}
      <br><small style="opacity:.7">Preliminary research indicator — needs field verification.</small>
    `;
  }

  const yearLine = zone.year ? `${zone.year} · ` : "";

  const sourceLine = zone.source
    ? `<br><small>Source: ${escapeHTML(zone.source)}</small>`
    : "";

  const linkLine = zone.url
    ? `<br><a href="${zone.url}" target="_blank" rel="noopener">Read report ↗</a>`
    : "";

  return `
    <strong>${emoji} ${zone.level === "high" ? "Reported concern" : "Caution"}</strong>
    <br>${yearLine}${escapeHTML(zone.crime)}
    <br><small>${escapeHTML(zone.area || "")}</small>
    ${zone.note ? `<br><small>${escapeHTML(zone.note)}</small>` : ""}
    ${sourceLine}
    ${linkLine}
    <br><small style="opacity:.7">Approximate area only — not an exact location.</small>
  `;
}

function cap(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}


/* =========================================================
   ZONE STATS (dashboard + admin)
   ========================================================= */

function updateZoneStats() {

  const highCount =
    dangerZones.filter(z => z.level === "high").length;

  const mediumCount =
    dangerZones.filter(z => z.level === "medium").length;

  const zoneCountEl =
    document.getElementById("zoneCount");

  if (zoneCountEl) {
    zoneCountEl.textContent =
      dangerZones.length;
  }

  const redCountEl =
    document.querySelector(".zone-summary .red-bg");

  if (redCountEl) {
    redCountEl.parentElement.querySelector("strong").textContent =
      highCount;
  }

  const orangeCountEl =
    document.querySelector(".zone-summary .orange-bg");

  if (orangeCountEl) {
    orangeCountEl.parentElement.querySelector("strong").textContent =
      mediumCount;
  }

  const greenCountEl =
    document.querySelector(".zone-summary .green-bg");

  if (greenCountEl) {
    greenCountEl.parentElement.querySelector("strong").textContent =
      helpPoints.length;
  }
}


/* =========================================================
   GET CURRENT LOCATION
   ========================================================= */

function getCurrentLocation() {

  if (!navigator.geolocation) {

    setRouteStatus(
      "Geolocation is not supported by your browser.",
      "error"
    );

    return;
  }

  setRouteStatus(
    "📍 Detecting your current location...",
    "loading"
  );

  navigator.geolocation.getCurrentPosition(

    position => {

      currentLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      const fromInput =
        document.getElementById(
          "routeFrom"
        );

      if (fromInput) {
        fromInput.value =
          `${currentLocation.lat.toFixed(5)}, ` +
          `${currentLocation.lng.toFixed(5)}`;
      }

      const locationStatus =
        document.getElementById(
          "mapLocationStatus"
        );

      if (locationStatus) {
        locationStatus.textContent =
          "Current location detected";
      }

      initRouteMap();

      if (currentMarker) {
        routeMap.removeLayer(
          currentMarker
        );
      }

      currentMarker =
        L.marker([
          currentLocation.lat,
          currentLocation.lng
        ])
        .addTo(routeMap)
        .bindPopup(
          "<strong>Your current location</strong>"
        );

      routeMap.setView(
        [
          currentLocation.lat,
          currentLocation.lng
        ],
        15
      );

      setRouteStatus(
        "✓ Current location detected. Now search for your destination.",
        "success"
      );

    },

    error => {

      console.error(error);

      let message =
        "Unable to detect your location.";

      if (error.code === 1) {
        message =
          "Location permission denied. Please allow location access.";
      }

      if (error.code === 2) {
        message =
          "Location is currently unavailable.";
      }

      if (error.code === 3) {
        message =
          "Location request timed out. Try again.";
      }

      setRouteStatus(
        message,
        "error"
      );

    },

    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 30000
    }
  );
}


/* =========================================================
   DESTINATION SEARCH
   ========================================================= */

async function searchDestinations() {

  const input =
    document.getElementById(
      "routeTo"
    );

  const suggestions =
    document.getElementById(
      "destinationSuggestions"
    );

  if (!input || !suggestions) return;

  const query =
    input.value.trim();

  if (query.length < 3) {

    suggestions.innerHTML = "";
    suggestions.style.display =
      "none";

    return;
  }

  try {

    const url =
      "https://nominatim.openstreetmap.org/search" +
      "?format=jsonv2" +
      "&limit=5" +
      "&addressdetails=1" +
      "&q=" +
      encodeURIComponent(query);

    const response =
      await fetch(url, {
        headers: {
          Accept:
            "application/json"
        }
      });

    if (!response.ok) {
      throw new Error(
        "Search failed"
      );
    }

    const results =
      await response.json();

    suggestions.innerHTML = "";

    if (!results.length) {

      suggestions.style.display =
        "none";

      return;
    }

    results.forEach(result => {

      const button =
        document.createElement(
          "button"
        );

      button.type = "button";

      button.className =
        "destination-suggestion";

      button.innerHTML =
        `<strong>${escapeHTML(
          result.name ||
          "Location"
        )}</strong>` +
        `<span>${escapeHTML(
          result.display_name
        )}</span>`;

      button.addEventListener(
        "click",
        () => {

          input.value =
            result.display_name;

          selectedDestination = {
            lat:
              parseFloat(result.lat),

            lng:
              parseFloat(result.lon)
          };

          suggestions.innerHTML = "";

          suggestions.style.display =
            "none";
        }
      );

      suggestions.appendChild(
        button
      );

    });

    suggestions.style.display =
      "block";

  } catch (error) {

    console.error(
      "Destination search:",
      error
    );

  }
}


/* =========================================================
   FIND ROUTES
   ========================================================= */

async function findRoutes() {

  const input =
    document.getElementById(
      "routeTo"
    );

  if (!currentLocation) {

    setRouteStatus(
      "Please click 'Use GPS' first.",
      "error"
    );

    return;
  }

  if (!input) return;

  const query =
    input.value.trim();

  if (!query) {

    setRouteStatus(
      "Please enter a destination.",
      "error"
    );

    return;
  }

  setRouteStatus(
    "🛣️ Finding routes...",
    "loading"
  );

  try {

    let destination =
      selectedDestination;

    if (!destination) {
      destination =
        await geocodeDestination(
          query
        );
    }

    if (!destination) {
      throw new Error(
        "Destination not found."
      );
    }

    await requestRoutes(
      destination
    );

  } catch (error) {

    console.error(error);

    setRouteStatus(
      error.message ||
      "Unable to calculate routes.",
      "error"
    );
  }
}


/* =========================================================
   GEOCODING
   ========================================================= */

async function geocodeDestination(
  query
) {

  const url =
    "https://nominatim.openstreetmap.org/search" +
    "?format=jsonv2" +
    "&limit=1" +
    "&q=" +
    encodeURIComponent(query);

  const response =
    await fetch(url, {
      headers: {
        Accept:
          "application/json"
      }
    });

  if (!response.ok) {
    throw new Error(
      "Destination search failed."
    );
  }

  const results =
    await response.json();

  if (!results.length) {
    throw new Error(
      "Destination not found."
    );
  }

  return {
    lat:
      parseFloat(results[0].lat),

    lng:
      parseFloat(results[0].lon)
  };
}


/* =========================================================
   OSRM ROUTING
   ========================================================= */

async function requestRoutes(
  destination
) {

  initRouteMap();

  if (destinationMarker) {
    routeMap.removeLayer(
      destinationMarker
    );
  }

  destinationMarker =
    L.marker([
      destination.lat,
      destination.lng
    ])
    .addTo(routeMap)
    .bindPopup(
      "<strong>Destination</strong>"
    );

  const start =
    `${currentLocation.lng},${currentLocation.lat}`;

  const end =
    `${destination.lng},${destination.lat}`;

  const osrmProfile =
    travelMode === "driving" ? "driving" : "foot";

  const url =
    `https://router.project-osrm.org/route/v1/${osrmProfile}/` +
    `${start};${end}` +
    `?alternatives=true` +
    `&overview=full` +
    `&geometries=geojson` +
    `&steps=false`;

  const response =
    await fetch(url);

  if (!response.ok) {
    throw new Error(
      "Routing service unavailable."
    );
  }

  const data =
    await response.json();

  if (
    data.code !== "Ok" ||
    !data.routes ||
    !data.routes.length
  ) {

    throw new Error(
      "No route found."
    );
  }

  clearRoutes();

  calculatedRoutes =
    data.routes.map(
      (route, index) =>
        analyseRoute(
          route,
          index
        )
    );

  calculatedRoutes.sort(
    (a, b) =>
      b.safetyScore -
      a.safetyScore
  );

  selectedRouteIndex = 0;

  drawRoutes(
    calculatedRoutes
  );

  renderRouteResults(
    calculatedRoutes
  );

  fitMapToRoutes(
    calculatedRoutes
  );

  setRouteStatus(
    "✓ Routes found. Recommended route selected.",
    "success"
  );
}


/* =========================================================
   REPORTED DANGER ZONES (from research sheets)
   ========================================================= */

const crimeZones = [

  /* Source: publicly reported news coverage (Times of India, NDTV,
     Hindustan Times, Indian Express, NHRC) of sexual-offence cases in
     Noida / Greater Noida. Coordinates are approximate sector, society
     or area centroids taken from a research sheet — NOT exact crime-scene
     addresses. Used to shade broad caution areas on the map, not to
     identify any individual or exact spot. */

  {
    lat: 28.586,
    lng: 77.314,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2021,
    crime: "Rape",
    area: "Sector 15",
    source: "Times of India",
    note: "Delhi woman; zero FIR transferred to Sector 20 PS",
    url: null
  },

  {
    lat: 28.586,
    lng: 77.314,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2021,
    crime: "Rape of minor",
    area: "Sector 15",
    source: "Times of India",
    note: "Tutor convicted in 2025; incident reported as 17 Mar 2021",
    url: null
  },

  {
    lat: 28.568,
    lng: 77.364,
    radius: 550,
    level: "high",
    type: "crime",
    year: 2021,
    crime: "Rape of minor / kidnapping",
    area: "Sector 49 area",
    source: "Times of India",
    note: "15-year-old case; reported incident in 2021",
    url: null
  },

  {
    lat: 28.57,
    lng: 77.34,
    radius: 650,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Sexual assault / death investigation",
    area: "Noida (hotel; exact location not confirmed)",
    source: "NDTV",
    note: "IT professional found dead; rape case registered",
    url: null
  },

  {
    lat: 28.536,
    lng: 77.391,
    radius: 550,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Gang rape",
    area: "Phase 2",
    source: "NDTV",
    note: "Incident dated 21 Jul 2022",
    url: null
  },

  {
    lat: 28.535,
    lng: 77.37,
    radius: 650,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Alleged rape case",
    area: "Sector 128 area",
    source: "NDTV / Times of India",
    note: "Executive accused; location publicly reported as a condominium",
    url: null
  },

  {
    lat: 28.586,
    lng: 77.344,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Rape of minor",
    area: "Sector 25A",
    source: "Times of India / NDTV",
    note: "12-year-old schoolgirl; reported 27 Jul 2022",
    url: null
  },

  {
    lat: 28.5279,
    lng: 77.3787,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2022,
    crime: "Molestation / assault",
    area: "Sector 93B",
    source: "Times of India",
    note: "Shrikant Tyagi case; report concerns alleged molestation/assault of a woman resident.",
    url: "https://timesofindia.indiatimes.com/city/noida/noida-neta-in-palm-tree-row-put-up-government-logo-on-car/articleshow/93401709.cms"
  },

  {
    lat: 28.575,
    lng: 77.402,
    radius: 550,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Rape and murder of minor",
    area: "Sorkha",
    source: "Times of India",
    note: "14-year-old girl; CBI took over probe",
    url: null
  },

  {
    lat: 28.472,
    lng: 77.514,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2023,
    crime: "Sexual harassment / assault",
    area: "Beta 2",
    source: "Times of India",
    note: "Teacher alleged assault and intimidation by school owner",
    url: null
  },

  {
    lat: 28.474,
    lng: 77.513,
    radius: 650,
    level: "high",
    type: "crime",
    year: 2023,
    crime: "Rape",
    area: "Greater Noida (society; exact sector not confirmed)",
    source: "Indian Express",
    note: "19-year-old; delivery worker accused",
    url: null
  },

  {
    lat: 28.581,
    lng: 77.41,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2023,
    crime: "Rape of woman with disability",
    area: "Sector 113 police-station area",
    source: "Times of India",
    note: "Incident dated 30 Jul 2023",
    url: null
  },

  {
    lat: 28.57,
    lng: 77.322,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2024,
    crime: "Harassment",
    area: "Sector 18",
    source: "Hindustan Times",
    note: "25-year-old woman waiting for a cab",
    url: null
  },

  {
    lat: 28.582,
    lng: 77.331,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2024,
    crime: "Rape of minor",
    area: "Sector 20",
    source: "Hindustan Times",
    note: "6-year-old girl; incident reported 8 Apr 2024",
    url: null
  },

  {
    lat: 28.615,
    lng: 77.367,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2024,
    crime: "Gang rape",
    area: "Sector 58",
    source: "Hindustan Times",
    note: "Reported 15 Feb 2024",
    url: null
  },

  {
    lat: 28.5717,
    lng: 77.3315,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Sexual assault of minor",
    area: "Sector 21",
    source: "Hindustan Times",
    note: "Nine-year-old girl; three accused arrested; FIR at Sector 20 police station.",
    url: "https://www.hindustantimes.com/cities/noida-news/girl-9-raped-by-father-s-friends-in-noida-sector-21-three-arrested-101750356732174.html"
  },

  {
    lat: 28.5862,
    lng: 77.3427,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Attempted disrobing / molestation of minor",
    area: "Sector 25A",
    source: "Times of India",
    note: "Five-year-old girl; accused allegedly took her behind Spice Mall and tried to undress her.",
    url: "https://timesofindia.indiatimes.com/city/noida/45-year-old-who-tried-to-disrobe-5-year-old-near-spice-mall-held/articleshow/123643208.cms"
  },

  {
    lat: 28.586,
    lng: 77.344,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Molestation / attempted disrobing of child",
    area: "Sector 25A",
    source: "Times of India",
    note: "Reported 2 Sep 2025",
    url: null
  },

  {
    lat: 28.566,
    lng: 77.349,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2025,
    crime: "Sexual harassment / assault",
    area: "Sector 39",
    source: "Times of India",
    note: "Nurse allegedly harassed on 18 Aug 2025",
    url: null
  },

  {
    lat: 28.5658,
    lng: 77.35,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2025,
    crime: "Sexual harassment / molestation",
    area: "Sector 39",
    source: "Times of India",
    note: "Nurse allegedly molested by a patient's attendant inside the women's ward on Aug. 18, 2025.",
    url: "https://timesofindia.indiatimes.com/city/noida/nurse-sexually-harassed-by-patients-kin-at-noida-district-hospital-1-held/articleshow/123394662.cms"
  },

  {
    lat: 28.557,
    lng: 77.353,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Sexual abuse of minor",
    area: "Sector 46",
    source: "Times of India",
    note: "Abuse occurred over several years; conviction in May 2025",
    url: null
  },

  {
    lat: 28.535,
    lng: 77.375,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Woman's body found / murder investigation",
    area: "Sector 82",
    source: "Times of India",
    note: "Dismembered body discovered Nov 2025",
    url: null
  },

  {
    lat: 28.571,
    lng: 77.337,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2025,
    crime: "Woman murdered; rape allegation",
    area: "Sector 94",
    source: "Hindustan Times",
    note: "Reported 22 Jan 2022",
    url: null
  },

  {
    lat: 28.595,
    lng: 77.441,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2026,
    crime: "Rape and murder of minor",
    area: "Ecotech 3",
    source: "Times of India",
    note: "Six-year-old girl; body reportedly found near pond-side bushes. Exact spot not publicly published.",
    url: "https://timesofindia.indiatimes.com/city/noida/man-held-for-six-year-olds-rape-murder-killed-in-police-encounter/articleshow/133618755.cms"
  },

  {
    lat: 28.595,
    lng: 77.441,
    radius: 550,
    level: "high",
    type: "crime",
    year: 2026,
    crime: "Rape and murder of minor",
    area: "Ecotech 3, Greater Noida",
    source: "Times of India / Hindustan Times",
    note: "6-year-old girl; reported Aug 2026",
    url: null
  },

  {
    lat: 28.464,
    lng: 77.508,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2026,
    crime: "Gang rape",
    area: "Pari Chowk",
    source: "NHRC / Hindustan Times",
    note: "Minor allegedly assaulted after boarding a sleeper bus near Pari Chowk on Aug. 4, 2026; the assault continued while the bus travelled toward Delhi.",
    url: "https://nhrc.nic.in/media/press-release/nhrc%2C-india-takes-suo-motu-cognizance-of-the-reported-sexual-assault-of-a-minor-girl-by-a-bus-driver-and-conductor-in-greater-noida%2C-uttar-pradesh"
  },

  {
    lat: 28.464,
    lng: 77.508,
    radius: 450,
    level: "high",
    type: "crime",
    year: 2026,
    crime: "Gang rape",
    area: "Pari Chowk, Greater Noida",
    source: "NHRC / Indian Express / Economic Times",
    note: "16-year-old; incident dated 4 Aug 2026; bus travelled toward Delhi",
    url: null
  },

  {
    lat: 28.5713,
    lng: 77.4321,
    radius: 700,
    level: "high",
    type: "crime",
    year: 2022,
    crime: "Alleged rape / assault complaint",
    area: "Bisrakh, Greater Noida West",
    source: "Times of India",
    note: "Police reported an alleged rape/assault complaint at Bisrakh police station; location reported broadly as Greater Noida West.",
    url: null
  },

  {
    lat: 28.6085,
    lng: 77.391,
    radius: 700,
    level: "high",
    type: "crime",
    year: 2023,
    crime: "Attempted rape / sexual assault",
    area: "High-rise complex, Noida Extension",
    source: "Times of India",
    note: "A 19-year-old woman was allegedly sexually assaulted by a delivery worker in a high-rise residential complex.",
    url: null
  },

  {
    lat: 28.5679,
    lng: 77.3268,
    radius: 450,
    level: "medium",
    type: "crime",
    year: 2024,
    crime: "Harassment",
    area: "Near Mall of India, Sector 18",
    source: "Hindustan Times",
    note: "A woman reported being harassed near Mall of India; Noida Police took suo motu cognisance.",
    url: null
  },

  {
    lat: 28.494,
    lng: 77.687,
    radius: 800,
    level: "high",
    type: "crime",
    year: 2024,
    crime: "Rape of minor",
    area: "Jarcha",
    source: "Hindustan Times",
    note: "Alleged rape of a five-year-old girl; accused allegedly took her to a field about 500 metres from her home.",
    url: null
  },

  {
    lat: 28.5168,
    lng: 77.4874,
    radius: 700,
    level: "high",
    type: "crime",
    year: 2024,
    crime: "Gang rape",
    area: "Greater Noida / Surajpur area",
    source: "Hindustan Times",
    note: "Gang-rape case registered in December 2023; proceedings against alleged gangster and associates; nine arrests reported by Jan 2024.",
    url: null
  },

];



const concernZones = [

  /* Source: preliminary campus-safety research sheet covering areas
     around Delhi colleges/universities — lighting, CCTV, crowding,
     isolation and transport-access indicators (not individual crime
     reports). Indicator level is a preliminary research rating and
     needs field verification. */

  {
    lat: 28.63394,
    lng: 77.21964,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Connaught Place Inner Circle",
    college: "Ramjas College / DU Central",
    policeStation: "Connaught Place PS",
    note: "High tourist footfall after 8PM, narrow radial lanes poorly lit, eve-teasing near Palika."
  },

  {
    lat: 28.64273,
    lng: 77.22207,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "New Delhi Railway Station Ajmeri Gate",
    college: "Zakir Husain Delhi College",
    policeStation: "Paharganj PS",
    note: "Exit towards Ajmeri Gate deserted post 10PM, auto stand harassment reports."
  },

  {
    lat: 28.66792,
    lng: 77.22962,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Kashmere Gate ISBT",
    college: "IGDTUW",
    policeStation: "Kashmere Gate PS",
    note: "Interstate buses, women wait long in isolated bay area, poor CCTV coverage."
  },

  {
    lat: 28.658,
    lng: 77.228,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Chandni Chowk Metro",
    college: "Hansraj College",
    policeStation: "Kotwali PS",
    note: "Extreme crowding during festivals, pickpocketing + harassment in lanes."
  },

  {
    lat: 28.6517,
    lng: 77.191,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Karol Bagh Ajmal Khan Road",
    college: "Sri Guru Nanak Dev Khalsa College",
    policeStation: "Karol Bagh PS",
    note: "Market crowd, comments near garment shops, low police visibility evenings."
  },

  {
    lat: 28.57786,
    lng: 77.23876,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "Lajpat Nagar Market",
    college: "Gargi College",
    policeStation: "Lajpat Nagar PS",
    note: "Central market eve-teasing, follow-up incidents reported by students."
  },

  {
    lat: 28.57788,
    lng: 77.19899,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Sarojini Nagar Market",
    college: "Jesus & Mary College",
    policeStation: "Sarojini Nagar PS",
    note: "Bargain market overcrowding, poor exit routes, harassment in rush."
  },

  {
    lat: 28.557,
    lng: 77.173,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Munirka Village",
    college: "JNU",
    policeStation: "Vasant Vihar PS",
    note: "Narrow lanes, no streetlights interior, JNU students avoid after 9PM."
  },

  {
    lat: 28.552,
    lng: 77.187,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Isolation",
    area: "Ber Sarai",
    college: "IIT Delhi",
    policeStation: "Vasant Vihar PS",
    note: "Coaching hub, isolated bylanes between Ber Sarai & JNU road."
  },

  {
    lat: 28.55345,
    lng: 77.19416,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Hauz Khas Village",
    college: "IIT Delhi / NIFT",
    policeStation: "Hauz Khas PS",
    note: "Nightlife area, poorly lit exit to lake, harassment after parties."
  },

  {
    lat: 28.5355,
    lng: 77.21,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Low Footfall",
    area: "Malviya Nagar Market",
    college: "Sri Aurobindo College",
    policeStation: "Malviya Nagar PS",
    note: "Inner market low footfall evenings, follow cases near Shivalik."
  },

  {
    lat: 28.523,
    lng: 77.211,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Limited Transport",
    area: "Saket - Select Citywalk Area",
    college: "Saket - Shaheed Bhagat Singh College",
    policeStation: "Saket PS",
    note: "Mall area safe but metro last mile auto issue post 10PM."
  },

  {
    lat: 28.5244,
    lng: 77.1855,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor CCTV",
    area: "Mehrauli Village",
    college: "IGNOU Main Campus",
    policeStation: "Mehrauli PS",
    note: "Heritage area, no CCTV in internal chowk, isolated after 8PM."
  },

  {
    lat: 28.55661,
    lng: 77.06556,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Dwarka Sector 21 Metro",
    college: "NSUT Dwarka",
    policeStation: "Dwarka North PS",
    note: "Last metro interchange, deserted platforms, long walk to airport road."
  },

  {
    lat: 28.589,
    lng: 77.06,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Dwarka Sector 12 Market",
    college: "Deen Dayal Upadhyaya College",
    policeStation: "Dwarka South PS",
    note: "Market shuts early, residential pocket dark spots near parks."
  },

  {
    lat: 28.619,
    lng: 77.06,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Uttam Nagar Terminal",
    college: "Bhagwan Parshuram Institute",
    policeStation: "Uttam Nagar PS",
    note: "E-rickshaw overcharging, harassment at terminal after 9PM."
  },

  {
    lat: 28.628,
    lng: 77.085,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Janakpuri District Centre",
    college: "Maharaja Surajmal Institute",
    policeStation: "Janakpuri PS",
    note: "CCTVs non-functional in DDA market, moderate safety day time."
  },

  {
    lat: 28.646,
    lng: 77.12,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Rajouri Garden Market",
    college: "Rajdhani College",
    policeStation: "Rajouri Garden PS",
    note: "TDI mall road eve-teasing, bikers passing comments."
  },

  {
    lat: 28.669,
    lng: 77.124,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Punjabi Bagh Club Road",
    college: "Shivaji College",
    policeStation: "Punjabi Bagh PS",
    note: "Residential, low footfall night, street dogs + dark parks."
  },

  {
    lat: 28.74228,
    lng: 77.13721,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Rohini Sector 18",
    college: "Delhi Technological University",
    policeStation: "Rohini South PS",
    note: "Metro feeder isolated, poor lighting near Japanese Park."
  },

  {
    lat: 28.717,
    lng: 77.135,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Rohini Sector 15",
    college: "Tecnia Institute",
    policeStation: "Rohini North PS",
    note: "Interior sectors dark, chain snatching + harassment anecdotes."
  },

  {
    lat: 28.696,
    lng: 77.132,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Pitampura TV Tower Road",
    college: "Keshav Mahavidyalaya",
    policeStation: "Pitampura PS",
    note: "TV tower road wide but CCTV gaps near Dilli Haat."
  },

  {
    lat: 28.71053,
    lng: 77.21442,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "Mukherjee Nagar",
    college: "Hindu College / DU North",
    policeStation: "Mukherjee Nagar PS",
    note: "UPSC hub, landlord harassment, overcrowded PG lanes."
  },

  {
    lat: 28.702,
    lng: 77.205,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Isolation",
    area: "Timarpur",
    college: "Daulat Ram College",
    policeStation: "Timarpur PS",
    note: "Yamuna belt isolated, DU students report unsafe shortcuts."
  },

  {
    lat: 28.634,
    lng: 77.277,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Laxmi Nagar Metro",
    college: "Shaheed Sukhdev College",
    policeStation: "Laxmi Nagar PS",
    note: "Coaching crowd, metro exit overcrowding, eve-teasing daily."
  },

  {
    lat: 28.64,
    lng: 77.292,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Limited Transport",
    area: "Preet Vihar Market",
    college: "Ambedkar University",
    policeStation: "Preet Vihar PS",
    note: "Market safe daytime, last mile issue after 9:30PM."
  },

  {
    lat: 28.65356,
    lng: 77.31373,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Anand Vihar ISBT",
    college: "LBS Institute",
    policeStation: "Anand Vihar PS",
    note: "Interstate terminal, women stranded late, poor help desk."
  },

  {
    lat: 28.675,
    lng: 77.285,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Seelampur Market",
    college: "Shyam Lal College",
    policeStation: "Seelampur PS",
    note: "Congested market, frequent eve-teasing near metro pillars."
  },

  {
    lat: 28.673,
    lng: 77.286,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Shahdara Metro Station",
    college: "Vivekananda College",
    policeStation: "Shahdara PS",
    note: "Old Delhi side exit dark, harassment near bus stand."
  },

  {
    lat: 28.632,
    lng: 77.199,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Mandir Marg - Central Ridge",
    college: "St. Stephen's Hospital Nursing",
    policeStation: "Mandir Marg PS",
    note: "Ridge forest isolated, no lighting on walking tracks, avoid after sunset."
  },

  {
    lat: 28.628,
    lng: 77.239,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Low Footfall",
    area: "ITO - Tilak Marg",
    college: "Delhi College of Arts",
    policeStation: "Tilak Marg PS",
    note: "Office area deserted after 7PM, low footfall near Feroz Shah Road."
  },

  {
    lat: 28.629,
    lng: 77.225,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Barakhamba Road",
    college: "Modern School Barakhamba",
    policeStation: "Barakhamba PS",
    note: "Corporate area, CCTV present but blind spots near parking."
  },

  {
    lat: 28.641,
    lng: 77.24,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Harassment Reports",
    area: "Daryaganj - Netaji Subhash Marg",
    college: "Zakir Husain College",
    policeStation: "Daryaganj PS",
    note: "Book market harassment, narrow footpaths, no street lights."
  },

  {
    lat: 28.548,
    lng: 77.203,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Shahpur Jat",
    college: "NIFT Delhi",
    policeStation: "Hauz Khas PS",
    note: "Designer lane, interior gullies very dark, harassment post 9PM."
  },

  {
    lat: 28.559,
    lng: 77.206,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Green Park Market",
    college: "Lady Shri Ram College",
    policeStation: "Safdarjung Enclave PS",
    note: "Posh market, relatively safe but low footfall late night."
  },

  {
    lat: 28.525,
    lng: 77.155,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Isolation",
    area: "Vasant Kunj C Block",
    college: "JIMS Vasant Kunj",
    policeStation: "Vasant Kunj North PS",
    note: "Forest edge, isolated farm roads, transport scarce."
  },

  {
    lat: 28.552,
    lng: 77.12,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Mahipalpur Highway",
    college: "Maharaja Agrasen College",
    policeStation: "Vasant Kunj South PS",
    note: "NH-48 service lane, trucks halt, poor lighting, harassment reports."
  },

  {
    lat: 28.705,
    lng: 77.175,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Azadpur Mandi",
    college: "Swami Shraddhanand College",
    policeStation: "Adarsh Nagar PS",
    note: "Asia's largest mandi, overcrowding, unsafe for women workers early morning."
  },

  {
    lat: 28.702,
    lng: 77.186,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Model Town II",
    college: "Ramjas College",
    policeStation: "Model Town PS",
    note: "Residential, CCTV in market but not in parks."
  },

  {
    lat: 28.671,
    lng: 77.253,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Shastri Park",
    college: "University College of Medical Sciences",
    policeStation: "Shastri Park PS",
    note: "Yamuna Khadar isolated, no street lights near JJ cluster."
  },

  {
    lat: 28.561,
    lng: 77.281,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Jamia Nagar - Batla House",
    college: "Jamia Millia Islamia",
    policeStation: "Jamia Nagar PS",
    note: "Student area, bikers eve-teasing near Zakir Nagar lanes."
  },

  {
    lat: 28.537,
    lng: 77.284,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Okhla Industrial Area Phase II",
    college: "Jamia Hamdard",
    policeStation: "Okhla Industrial Area PS",
    note: "Factories shut by 7PM, deserted, no lighting interior roads."
  },

  {
    lat: 28.5485,
    lng: 77.251,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Harassment Reports",
    area: "Nehru Place Market",
    college: "Ramanujan College",
    policeStation: "Kalkaji PS",
    note: "Electronics market, harassment by shop touts, low police presence."
  },

  {
    lat: 28.538,
    lng: 77.26,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Overcrowding",
    area: "Kalkaji Main Road",
    college: "Deshbandhu College",
    policeStation: "Kalkaji PS",
    note: "Temple road overcrowding, relatively safe due to police picket."
  },

  {
    lat: 28.549,
    lng: 77.239,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Limited Transport",
    area: "Greater Kailash M Block",
    college: "Lady Shri Ram College",
    policeStation: "Greater Kailash PS",
    note: "Posh market, last mile auto issue but CCTV good."
  },

  {
    lat: 28.575,
    lng: 77.233,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Defence Colony Flyover",
    college: "South Delhi Polytechnic",
    policeStation: "Defence Colony PS",
    note: "Under flyover dark, harassment near bus stop evenings."
  },

  {
    lat: 28.686,
    lng: 77.22,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Isolation",
    area: "Civil Lines - Rajpur Road",
    college: "IP College for Women",
    policeStation: "Civil Lines PS",
    note: "Bungalow zone, isolated roads, low footfall but police patrolling high."
  },

  {
    lat: 28.849,
    lng: 77.096,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Narela Industrial Area",
    college: "Delhi Institute of Tool Engineering",
    policeStation: "Narela PS",
    note: "Outer Delhi, very poor lighting, no public transport after 8PM."
  },

  {
    lat: 28.795,
    lng: 77.05,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Bawana",
    college: "Aditi Mahavidyalaya",
    policeStation: "Bawana PS",
    note: "JJ resettlement, isolated stretches, harassment on village roads."
  },

  {
    lat: 28.609,
    lng: 77.002,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Najafgarh Main Market",
    college: "Bhagat Singh College Najafgarh",
    policeStation: "Najafgarh PS",
    note: "Rural-urban mix, eve-teasing near bus terminal, poor CCTV."
  },

  {
    lat: 28.63151,
    lng: 77.21823,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Connaught Place Block A",
    college: "St. Stephen's College (DU)",
    policeStation: "Connaught Place PS",
    note: "Block A colonial arcade, tourist crowd, poor exit signage night."
  },

  {
    lat: 28.63284,
    lng: 77.22012,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "Connaught Place Block B",
    college: "Hindu College DU",
    policeStation: "Connaught Place PS",
    note: "Block B inner lane bars, harassment near Palika gate 3."
  },

  {
    lat: 28.63283,
    lng: 77.21949,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Rajiv Chowk Metro Gate 3",
    college: "Delhi School of Journalism",
    policeStation: "Barakhamba PS",
    note: "Busiest metro interchange, overcrowding peak hours, eve-teasing at gates."
  },

  {
    lat: 28.62578,
    lng: 77.23451,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Low Footfall",
    area: "Mandi House",
    college: "National School of Drama",
    policeStation: "Tilak Marg PS",
    note: "Cultural hub deserted after shows, poor lighting towards Ferozshah Road."
  },

  {
    lat: 28.64002,
    lng: 77.24152,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Delhi Gate",
    college: "Zakir Husain Delhi College",
    policeStation: "Daryaganj PS",
    note: "Historic gate junction dark, high speed traffic, harassment near bus stop."
  },

  {
    lat: 28.65074,
    lng: 77.23331,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Jama Masjid Gate 1",
    college: "Jamia Millia Islamia - Urdu Dept",
    policeStation: "Jama Masjid PS",
    note: "Friday crowd extreme, narrow lanes Meena Bazaar, pickpocket + harassment."
  },

  {
    lat: 28.65616,
    lng: 77.24102,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Red Fort - Lahori Gate",
    college: "Ambedkar University - Kashmere Gate",
    policeStation: "Kotwali PS",
    note: "Tourist heavy, auto touts harassment, poor CCTV at parking."
  },

  {
    lat: 28.64552,
    lng: 77.21651,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "Paharganj Main Bazar",
    college: "Deshbandhu College (Evening)",
    policeStation: "Paharganj PS",
    note: "Backpacker lane, late night harassment, narrow lodging lanes unsafe."
  },

  {
    lat: 28.65101,
    lng: 77.19053,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Karol Bagh Metro Station",
    college: "Kalindi College",
    policeStation: "Karol Bagh PS",
    note: "Metro exit B crowd, comments near market entry, poor last mile lighting."
  },

  {
    lat: 28.63892,
    lng: 77.18451,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor CCTV",
    area: "Rajinder Nagar Old",
    college: "Shri Ram College of Commerce",
    policeStation: "Rajinder Nagar PS",
    note: "UPSC coaching lanes isolated evenings, PG harassment reports."
  },

  {
    lat: 28.64652,
    lng: 77.17102,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor Lighting",
    area: "Patel Nagar Metro",
    college: "Vivekananda College",
    policeStation: "Patel Nagar PS",
    note: "West Patel Nagar market interior lanes dark after 9PM."
  },

  {
    lat: 28.65353,
    lng: 77.15751,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Shadipur Depot",
    college: "Rajdhani College",
    policeStation: "Patel Nagar PS",
    note: "DTC depot area deserted, women wait long for e-rickshaw."
  },

  {
    lat: 28.65102,
    lng: 77.14052,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Kirti Nagar Industrial Area",
    college: "Shivaji College",
    policeStation: "Kirti Nagar PS",
    note: "Furniture market shuts early, deserted interior roads post 8PM."
  },

  {
    lat: 28.65752,
    lng: 77.14201,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor CCTV",
    area: "Moti Nagar",
    college: "Shivaji College",
    policeStation: "Moti Nagar PS",
    note: "DLF industrial pockets CCTV gaps, harassment near metro pillars."
  },

  {
    lat: 28.64901,
    lng: 77.12602,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Ramesh Nagar Metro",
    college: "Rajdhani College",
    policeStation: "Rajouri Garden PS",
    note: "Residential metro exit low footfall late night, relatively safe."
  },

  {
    lat: 28.63952,
    lng: 77.11052,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Tagore Garden Metro",
    college: "JDM College",
    policeStation: "Tagore Garden PS",
    note: "Metro footbridge eve-teasing, bikers near ring road."
  },

  {
    lat: 28.63552,
    lng: 77.10602,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor Lighting",
    area: "Subhash Nagar Metro",
    college: "Sri Aurobindo College (Evening)",
    policeStation: "Tagore Garden PS",
    note: "Market shuts early, park dark spots near metro."
  },

  {
    lat: 28.63201,
    lng: 77.10053,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Tilak Nagar Market",
    college: "Guru Gobind Singh College",
    policeStation: "Tilak Nagar PS",
    note: "Main market overcrowding Sundays, harassment near shops."
  },

  {
    lat: 28.62152,
    lng: 77.08753,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Janakpuri East Metro",
    college: "Bharti College",
    policeStation: "Janakpuri PS",
    note: "DDA market CCTV non functional, safe daytime."
  },

  {
    lat: 28.62502,
    lng: 77.08001,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Limited Transport",
    area: "Janakpuri West Metro",
    college: "Maharaja Surajmal Institute",
    policeStation: "Janakpuri PS",
    note: "Last mile e-rickshaw issue after 10PM, deserted district centre."
  },

  {
    lat: 28.61201,
    lng: 77.07502,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Dabri Mor Metro",
    college: "Bhagwan Parshuram Institute",
    policeStation: "Dabri PS",
    note: "Junction poor lighting, harassment at Gramin Sewa stand."
  },

  {
    lat: 28.61952,
    lng: 77.03353,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Dwarka Mor Metro",
    college: "Deen Dayal Upadhyaya College",
    policeStation: "Dwarka North PS",
    note: "Metro bus terminal overcrowding, eve-teasing peak hours."
  },

  {
    lat: 28.59601,
    lng: 77.05202,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Dwarka Sector 6 Market",
    college: "Netaji Subhas University",
    policeStation: "Dwarka South PS",
    note: "Residential sector, low footfall after 9PM, park dark."
  },

  {
    lat: 28.58202,
    lng: 77.06552,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Dwarka Sector 10 Market",
    college: "Deen Dayal Upadhyaya College",
    policeStation: "Dwarka South PS",
    note: "Market interior poor lighting near DDA park."
  },

  {
    lat: 28.59251,
    lng: 77.07102,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Dwarka Sector 14 Metro",
    college: "Guru Gobind Singh IP Univ",
    policeStation: "Dwarka Sector 23 PS",
    note: "University road isolated after 7PM, poor transport."
  },

  {
    lat: 28.62301,
    lng: 77.06602,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Uttam Nagar East Metro",
    college: "BPIBS Rohini",
    policeStation: "Uttam Nagar PS",
    note: "Metro exit overcrowding, eve-teasing near Tandoor market."
  },

  {
    lat: 28.61451,
    lng: 77.04451,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Nawada Metro",
    college: "Maharaja Surajmal",
    policeStation: "Uttam Nagar PS",
    note: "Interior colony roads dark, chain snatching reports."
  },

  {
    lat: 28.63752,
    lng: 77.07601,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Overcrowding",
    area: "Vikaspuri Market",
    college: "Maharaja Agrasen Institute",
    policeStation: "Vikaspuri PS",
    note: "PVR market relatively safe, but harassment near bus stand."
  },

  {
    lat: 28.68101,
    lng: 77.10202,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Peeragarhi Chowk",
    college: "Tecnia Institute",
    policeStation: "Paschim Vihar West PS",
    note: "Highway junction, trucks halt, no streetlight service lane."
  },

  {
    lat: 28.67702,
    lng: 77.11101,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor CCTV",
    area: "Paschim Vihar East Metro",
    college: "Bharati Vidyapeeth",
    policeStation: "Paschim Vihar East PS",
    note: "A-Block market CCTV gaps near Jwala Heri."
  },

  {
    lat: 28.68251,
    lng: 77.06651,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Nangloi Metro",
    college: "Bhagini Nivedita College",
    policeStation: "Nangloi PS",
    note: "Outer Delhi terminal, women wait long post 8PM, poor help."
  },

  {
    lat: 28.70351,
    lng: 77.07351,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Sultanpuri C Block",
    college: "Aditi Mahavidyalaya",
    policeStation: "Sultanpuri PS",
    note: "Resettlement colony isolated interior, poor lighting."
  },

  {
    lat: 28.71102,
    lng: 77.08701,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Mangolpuri Y Block",
    college: "Aditi Mahavidyalaya Bawana",
    policeStation: "Mangolpuri PS",
    note: "Outer ring road dark, harassment near industrial area."
  },

  {
    lat: 28.72501,
    lng: 77.12502,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Rohini Sector 3",
    college: "JIMS Rohini",
    policeStation: "Begumpur PS",
    note: "Residential pocket low footfall night, safe daytime."
  },

  {
    lat: 28.70751,
    lng: 77.13002,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Rohini Sector 7",
    college: "Delhi Technological University",
    policeStation: "Rohini South PS",
    note: "Sector 7 market dark parks, chain snatching anecdotes."
  },

  {
    lat: 28.75101,
    lng: 77.11702,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Rohini Sector 22",
    college: "Gitarattan Business School",
    policeStation: "Begumpur PS",
    note: "Outer sector isolated near Bawana road, no transport late."
  },

  {
    lat: 28.73002,
    lng: 77.15601,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor CCTV",
    area: "Rohini Sector 24",
    college: "Tecnia Institute",
    policeStation: "Rohini North PS",
    note: "Newly developed sector CCTV gaps, poor lighting."
  },

  {
    lat: 28.69001,
    lng: 77.13202,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Overcrowding",
    area: "Pitampura Metro",
    college: "Keshav Mahavidyalaya",
    policeStation: "Pitampura PS",
    note: "Metro mall overcrowding weekend, relatively safe CCTV good."
  },

  {
    lat: 28.70051,
    lng: 77.14202,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Limited Transport",
    area: "Kohat Enclave Metro",
    college: "Keshav Mahavidyalaya",
    policeStation: "Pitampura PS",
    note: "Last mile auto issue post 10PM, but police patrolling."
  },

  {
    lat: 28.69451,
    lng: 77.15202,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Netaji Subhash Place",
    college: "Jagan Institute of Management",
    policeStation: "Keshav Puram PS",
    note: "Twin district centre overcrowding, eve-teasing near mall."
  },

  {
    lat: 28.70152,
    lng: 77.16801,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor Lighting",
    area: "Shalimar Bagh Market",
    college: "Swami Shraddhanand College",
    policeStation: "Shalimar Bagh PS",
    note: "BA Block market interior park dark, but CCTV present."
  },

  {
    lat: 28.70801,
    lng: 77.17652,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Overcrowding",
    area: "Azadpur Metro",
    college: "Swami Shraddhanand College",
    policeStation: "Adarsh Nagar PS",
    note: "Mandi + metro overcrowding early morning 4AM unsafe for women workers."
  },

  {
    lat: 28.70451,
    lng: 77.20652,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "GTB Nagar Metro",
    college: "Kirori Mal College",
    policeStation: "Model Town PS",
    note: "UPSC + DU hub harassment, landlord issues, PG lanes overcrowded."
  },

  {
    lat: 28.68951,
    lng: 77.20951,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Vishwavidyalaya Metro",
    college: "Delhi University North Campus",
    policeStation: "Timarpur PS",
    note: "DU metro gate eve-teasing daily, bikers passing comments."
  },

  {
    lat: 28.60051,
    lng: 77.22701,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Khan Market Metro",
    college: "Jamia Hamdard SILS",
    policeStation: "Tilak Marg PS",
    note: "Posh market low footfall late night, but CCTV excellent."
  },

  {
    lat: 28.59001,
    lng: 77.23701,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Isolation",
    area: "JLN Stadium Metro",
    college: "Lady Shri Ram College",
    policeStation: "Lodhi Colony PS",
    note: "Stadium road isolated after events, poor lighting under flyover."
  },

  {
    lat: 28.57651,
    lng: 77.21052,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Limited Transport",
    area: "INA Market Metro",
    college: "South Campus DU",
    policeStation: "Sarojini Nagar PS",
    note: "INA market safe but last mile auto issue, Dilli Haat side dark."
  },

  {
    lat: 28.56701,
    lng: 77.20751,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "AIIMS Metro",
    college: "AIIMS Delhi",
    policeStation: "Hauz Khas PS",
    note: "Hospital crowd overcrowding, harassment near bus stand evenings."
  },

  {
    lat: 28.52441,
    lng: 77.18551,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Qutub Minar Metro",
    college: "IGNOU",
    policeStation: "Mehrauli PS",
    note: "Heritage area poor lighting near forest, isolated after 7PM."
  },

  {
    lat: 28.49601,
    lng: 77.18101,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Chhatarpur Metro",
    college: "IGNOU Management",
    policeStation: "Mehrauli PS",
    note: "Farmhouse roads isolated, transport scarce, poor CCTV."
  },

  {
    lat: 28.49351,
    lng: 77.16651,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Limited Transport",
    area: "Sultanpur Metro",
    college: "South Asian University",
    policeStation: "Fatehpur Beri PS",
    note: "Metro station isolated, farm area no lighting."
  },

  {
    lat: 28.49101,
    lng: 77.14851,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Ghitorni Metro",
    college: "IILM Gurgaon Border",
    policeStation: "Fatehpur Beri PS",
    note: "Highway service lane dark, truck halt harassment reports."
  },

  {
    lat: 28.47651,
    lng: 77.13201,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Arjangarh Metro",
    college: "JIMS Vasant Kunj",
    policeStation: "Fatehpur Beri PS",
    note: "Delhi-Haryana border isolated, forest edge no lighting."
  },

  {
    lat: 28.56651,
    lng: 77.23601,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor CCTV",
    area: "Moolchand Metro",
    college: "Gargi College",
    policeStation: "Lajpat Nagar PS",
    note: "Lajpat Nagar flyover CCTV gaps, relatively safe day."
  },

  {
    lat: 28.55251,
    lng: 77.24301,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Low Footfall",
    area: "Kailash Colony Metro",
    college: "Lady Shri Ram College",
    policeStation: "Greater Kailash PS",
    note: "Residential metro low footfall late, CCTV good."
  },

  {
    lat: 28.54951,
    lng: 77.26001,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Overcrowding",
    area: "Kalkaji Mandir Metro",
    college: "Deshbandhu College",
    policeStation: "Kalkaji PS",
    note: "Temple crowd overcrowding, police picket present but rush harassment."
  },

  {
    lat: 28.54451,
    lng: 77.27201,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Harassment Reports",
    area: "Govindpuri Metro",
    college: "Jamia Millia Islamia",
    policeStation: "Govindpuri PS",
    note: "JJ cluster harassment, isolated lanes near metro pillars."
  },

  {
    lat: 28.53851,
    lng: 77.28001,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Poor Lighting",
    area: "Harkesh Nagar Metro",
    college: "Ramanujan College",
    policeStation: "Okhla Industrial Area PS",
    note: "Okhla phase 2 industrial interior dark post 7PM."
  },

  {
    lat: 28.54201,
    lng: 77.29301,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Limited Transport",
    area: "Jasola Apollo Metro",
    college: "Jamia Hamdard",
    policeStation: "Sarita Vihar PS",
    note: "Hospital area but last mile auto issue, poor lighting service lane."
  },

  {
    lat: 28.55002,
    lng: 77.29801,
    radius: 300,
    level: "medium",
    type: "concern",
    concern: "Eve-teasing hotspot",
    area: "Shaheen Bagh Metro",
    college: "Jamia Millia Islamia",
    policeStation: "Shaheen Bagh PS",
    note: "Kalindi Kunj road bikers eve-teasing, protest site history but now safe day."
  },

  {
    lat: 28.52901,
    lng: 77.29501,
    radius: 300,
    level: "low",
    type: "concern",
    concern: "Poor Lighting",
    area: "Sarita Vihar Metro",
    college: "Jamia Hamdard",
    policeStation: "Sarita Vihar PS",
    note: "Metro pocket relatively safe, but underpass dark evenings."
  },

  {
    lat: 28.52051,
    lng: 77.27851,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Mohan Estate Metro",
    college: "Jamia Hamdard",
    policeStation: "Sarita Vihar PS",
    note: "Industrial area deserted post 7PM, women workers unsafe early morning."
  },

  {
    lat: 28.51501,
    lng: 77.26601,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Poor Lighting",
    area: "Tughlakabad Station",
    college: "Jamia Millia Islamia",
    policeStation: "Pul Prahladpur PS",
    note: "Railway station isolated, no street lights near fort area."
  },

  {
    lat: 28.50202,
    lng: 77.30451,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Limited Transport",
    area: "Badarpur Border Metro",
    college: "Jamia Hamdard",
    policeStation: "Badarpur PS",
    note: "Delhi-Faridabad border, women stranded late, poor help desk."
  },

  {
    lat: 28.67901,
    lng: 77.30351,
    radius: 300,
    level: "high",
    type: "concern",
    concern: "Isolation",
    area: "Jhilmil Industrial Area",
    college: "Vivekananda College",
    policeStation: "Jhilmil PS",
    note: "Factory area deserted evenings, poor CCTV, harassment near bus stop."
  },

];

/* Combined list used everywhere (map rendering + route scoring) */
const dangerZones = [...crimeZones, ...concernZones];

const helpPoints = [

  {
    lat: 28.4707,
    lng: 77.5030,
    name: "Public Help Point (demo placeholder — replace with verified local helpdesk/police-post location)"
  },

  {
    lat: 28.4749,
    lng: 77.5202,
    name: "Police Help Point (demo placeholder — replace with verified local helpdesk/police-post location)"
  }

];



/* =========================================================
   ROUTE ANALYSIS
   ========================================================= */

function analyseRoute(
  route,
  index
) {

  const coordinates =
    route.geometry.coordinates.map(
      point => ({
        lat: point[1],
        lng: point[0]
      })
    );

  let highRisk = 0;
  let mediumRisk = 0;
  let nearbyHelp = 0;

  dangerZones.forEach(
    zone => {

      const distance =
        distanceFromRoute(
          zone,
          coordinates
        );

      if (
        distance <=
        zone.radius
      ) {

        if (
          zone.level ===
          "high"
        ) {
          highRisk++;
        }

        if (
          zone.level ===
          "medium"
        ) {
          mediumRisk++;
        }

      }

    }
  );

  helpPoints.forEach(
    point => {

      const distance =
        distanceFromRoute(
          point,
          coordinates
        );

      if (
        distance <= 1000
      ) {
        nearbyHelp++;
      }

    }
  );

  let score = 100;

  score -=
    highRisk * 25;

  score -=
    mediumRisk * 10;

  score +=
    Math.min(
      nearbyHelp * 5,
      15
    );

  score =
    Math.max(
      0,
      Math.min(
        100,
        Math.round(score)
      )
    );

  return {

    ...route,

    index,

    coordinates,

    distanceKm:
      route.distance / 1000,

    durationMin:
      route.duration / 60,

    safetyScore:
      score,

    highRisk,

    mediumRisk,

    nearbyHelp

  };
}


/* =========================================================
   DRAW ROUTES
   ========================================================= */

function drawRoutes(
  routes
) {

  routes.forEach(
    (route, index) => {

      const isSelected =
        index ===
        selectedRouteIndex;

      const line =
        L.geoJSON(
          {
            type: "Feature",
            geometry:
              route.geometry
          },
          {
            style: {
              weight:
                isSelected
                  ? 7
                  : 4,

              opacity:
                isSelected
                  ? 0.95
                  : 0.45
            }
          }
        ).addTo(
          routeMap
        );

      line.on(
        "click",
        () => {

          selectedRouteIndex =
            index;

          redrawRoutes();

        }
      );

      routeLayers.push(
        line
      );

    }
  );
}

function redrawRoutes() {

  clearRoutes();

  drawRoutes(
    calculatedRoutes
  );

  renderRouteResults(
    calculatedRoutes
  );
}


/* =========================================================
   CLEAR ROUTES
   ========================================================= */

function clearRoutes() {

  routeLayers.forEach(
    layer => {

      if (
        routeMap &&
        routeMap.hasLayer(layer)
      ) {
        routeMap.removeLayer(
          layer
        );
      }

    }
  );

  routeLayers = [];
}


/* =========================================================
   ROUTE RESULTS
   ========================================================= */

function renderRouteResults(
  routes
) {

  const container =
    document.getElementById(
      "routeResults"
    );

  if (!container) return;

  container.innerHTML = "";

  routes.forEach(
    (route, index) => {

      const card =
        document.createElement(
          "div"
        );

      card.className =
        "route-result-card";

      if (
        index ===
        selectedRouteIndex
      ) {
        card.classList.add(
          "selected"
        );
      }

      const risk =
        getRiskLabel(
          route.safetyScore
        );

      card.innerHTML = `

        <div class="route-card-header">

          <strong>
            ${
              index === 0
                ? "🛡️ Recommended Route"
                : `Alternative Route ${index}`
            }
          </strong>

          <span class="route-score">
            ${route.safetyScore}/100
          </span>

        </div>

        <div class="route-card-info">

          <span>
            📏 ${route.distanceKm.toFixed(2)} km
          </span>

          <span>
            ⏱️ ${Math.round(route.durationMin)} min
          </span>

          <span>
            🛡️ ${risk}
          </span>

        </div>

        <div class="route-card-details">

          ${
            route.highRisk
              ? `⚠️ ${route.highRisk} concern zone(s) nearby.`
              : "✓ No demo high-concern zones detected."
          }

          <br>

          ${
            route.mediumRisk
              ? `⚠️ ${route.mediumRisk} caution zone(s) nearby.`
              : "✓ No demo caution zones detected."
          }

          <br>

          ${
            route.nearbyHelp
              ? `🆘 ${route.nearbyHelp} help point(s) nearby.`
              : "ℹ️ No demo help points nearby."
          }

        </div>

        <button
          class="route-select-btn"
          type="button"
        >
          ${
            index === selectedRouteIndex
              ? "✓ Selected"
              : "Select Route"
          }
        </button>

        <div class="route-why">

          <strong>
            Why this route?
          </strong>

          <p>
            ${escapeHTML(
              routeExplanation(
                route
              )
            )}
          </p>

        </div>
      `;

      const selectButton =
        card.querySelector(
          ".route-select-btn"
        );

      selectButton.addEventListener(
        "click",
        () => {

          selectedRouteIndex =
            index;

          redrawRoutes();

        }
      );

      container.appendChild(
        card
      );

    }
  );

  const disclaimer =
    document.createElement(
      "div"
    );

  disclaimer.className =
    "route-disclaimer";

  disclaimer.innerHTML = `
    <strong>Prototype notice:</strong>
    Safety scores are based on demo/report indicators.
    They do not guarantee that a route is safe.
  `;

  container.appendChild(
    disclaimer
  );
}


/* =========================================================
   ROUTE EXPLANATION
   ========================================================= */

function routeExplanation(
  route
) {

  const reasons = [];

  if (route.highRisk) {

    reasons.push(
      `${route.highRisk} demo concern zone(s)`
    );

  }

  if (route.mediumRisk) {

    reasons.push(
      `${route.mediumRisk} demo caution zone(s)`
    );

  }

  if (route.nearbyHelp) {

    reasons.push(
      `${route.nearbyHelp} nearby help point(s)`
    );

  }

  if (!reasons.length) {

    return (
      "This route currently has fewer demo safety indicators nearby."
    );

  }

  return (
    "This route was analysed using " +
    reasons.join(", ") +
    "."
  );
}


/* =========================================================
   RISK LABEL
   ========================================================= */

function getRiskLabel(
  score
) {

  if (score >= 80) {
    return "Lower Risk";
  }

  if (score >= 55) {
    return "Caution";
  }

  return "Reported Concern";
}


/* =========================================================
   FIT MAP
   ========================================================= */

function fitMapToRoutes(
  routes
) {

  if (
    !routeMap ||
    !routes.length
  ) return;

  const bounds =
    L.latLngBounds([]);

  routes.forEach(
    route => {

      route.coordinates.forEach(
        point => {

          bounds.extend([
            point.lat,
            point.lng
          ]);

        }
      );

    }
  );

  if (currentLocation) {

    bounds.extend([
      currentLocation.lat,
      currentLocation.lng
    ]);

  }

  routeMap.fitBounds(
    bounds,
    {
      padding: [40, 40]
    }
  );
}


/* =========================================================
   ROUTE STATUS
   ========================================================= */

function setRouteStatus(
  message,
  type
) {

  const status =
    document.getElementById(
      "routeStatus"
    );

  if (!status) return;

  status.textContent =
    message;

  status.className =
    "route-status";

  if (type) {
    status.classList.add(
      type
    );
  }
}


/* =========================================================
   DISTANCE CALCULATIONS
   ========================================================= */

function distanceFromRoute(
  point,
  route
) {

  let minimum =
    Infinity;

  for (
    let i = 0;
    i < route.length - 1;
    i++
  ) {

    const distance =
      pointToSegment(
        point,
        route[i],
        route[i + 1]
      );

    minimum =
      Math.min(
        minimum,
        distance
      );
  }

  return minimum;
}

function pointToSegment(
  point,
  a,
  b
) {

  const latScale =
    111320;

  const lngScale =
    111320 *
    Math.cos(
      degreesToRadians(
        point.lat
      )
    );

  const px =
    point.lng *
    lngScale;

  const py =
    point.lat *
    latScale;

  const ax =
    a.lng *
    lngScale;

  const ay =
    a.lat *
    latScale;

  const bx =
    b.lng *
    lngScale;

  const by =
    b.lat *
    latScale;

  const dx =
    bx - ax;

  const dy =
    by - ay;

  if (
    dx === 0 &&
    dy === 0
  ) {

    return Math.sqrt(
      (px - ax) ** 2 +
      (py - ay) ** 2
    );

  }

  const t =
    Math.max(
      0,
      Math.min(
        1,
        (
          (px - ax) * dx +
          (py - ay) * dy
        ) /
        (
          dx * dx +
          dy * dy
        )
      )
    );

  const closestX =
    ax + t * dx;

  const closestY =
    ay + t * dy;

  return Math.sqrt(
    (px - closestX) ** 2 +
    (py - closestY) ** 2
  );
}

function degreesToRadians(
  value
) {

  return (
    value *
    Math.PI /
    180
  );

}


/* =========================================================
   SOS SYSTEM
   ========================================================= */

function initSOS() {

  const sosButton =
    document.getElementById(
      "sosButton"
    );

  const resolveButton =
    document.getElementById(
      "resolveSOS"
    );

  if (sosButton) {

    let pressTimer;

    sosButton.addEventListener(
      "mousedown",
      () => {

        pressTimer =
          setTimeout(
            activateSOS,
            2000
          );

      }
    );

    sosButton.addEventListener(
      "mouseup",
      () => {
        clearTimeout(
          pressTimer
        );
      }
    );

    sosButton.addEventListener(
      "mouseleave",
      () => {
        clearTimeout(
          pressTimer
        );
      }
    );

    sosButton.addEventListener(
      "touchstart",
      () => {

        pressTimer =
          setTimeout(
            activateSOS,
            2000
          );

      }
    );

    sosButton.addEventListener(
      "touchend",
      () => {
        clearTimeout(
          pressTimer
        );
      }
    );
  }

  if (resolveButton) {

    resolveButton.addEventListener(
      "click",
      resolveSOS
    );

  }

  const shareButton =
    document.getElementById(
      "sosShareBtn"
    );

  if (shareButton) {
    shareButton.addEventListener(
      "click",
      shareLocationNatively
    );
  }
}

function activateSOS(context) {

  if (sosActive) return;

  sosActive = true;
  sosLocation = null;

  document.getElementById(
    "emergencyStatus"
  ).textContent =
    "SOS Active";

  document.getElementById(
    "adminSOS"
  ).textContent = "1";

  document.getElementById(
    "sosMessage"
  ).textContent =
    "🚨 SOS activated — emergency incident created.";

  const subtext =
    document.getElementById("sosSubtext");

  if (subtext) {
    subtext.textContent =
      context === "journey-timeout"
        ? "Journey check-in missed. Getting your live location..."
        : "Emergency incident created. Getting your live location...";
  }

  const modal =
    document.getElementById(
      "sosModal"
    );

  if (modal) {
    modal.classList.add("active");
    modal.classList.add("show");
  }

  renderSOSContactActions();
  startSOSLocationWatch();

  addActivity(
    context === "journey-timeout"
      ? "SOS auto-triggered"
      : "SOS activated",
    context === "journey-timeout"
      ? "Journey check-in was missed — emergency alert sent automatically."
      : "Emergency incident created."
  );

  updateAdminStats();

  showToast(
    "SOS activated.",
    "danger"
  );
}

function resolveSOS() {

  sosActive = false;

  stopSOSLocationWatch();

  document.getElementById(
    "emergencyStatus"
  ).textContent =
    "Safe";

  document.getElementById(
    "adminSOS"
  ).textContent = "0";

  document.getElementById(
    "sosMessage"
  ).textContent =
    "Emergency system ready";

  const modal =
    document.getElementById(
      "sosModal"
    );

  if (modal) {
    modal.classList.remove("active");
    modal.classList.remove("show");
  }

  addActivity(
    "SOS incident resolved",
    "User marked themselves safe."
  );

  updateAdminStats();

  showToast(
    "SOS incident resolved.",
    "success"
  );
}


/* =========================================================
   SOS — LIVE LOCATION
   ========================================================= */

function startSOSLocationWatch() {

  if (!navigator.geolocation) {

    updateSOSLocationUI(
      null,
      "Geolocation not supported on this device/browser."
    );

    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      sosLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
      updateSOSLocationUI(sosLocation);
    },
    error => {
      // Fall back to last known SafeRoute GPS location if available
      if (currentLocation) {
        sosLocation = currentLocation;
        updateSOSLocationUI(
          sosLocation,
          "Using last known location (live GPS unavailable)."
        );
      } else {
        updateSOSLocationUI(
          null,
          "Location permission denied or unavailable. Please enable location access."
        );
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );

  sosWatchId =
    navigator.geolocation.watchPosition(
      position => {
        sosLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy
        };
        updateSOSLocationUI(sosLocation);
      },
      () => {
        /* keep last known sosLocation on watch errors */
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
}

function stopSOSLocationWatch() {

  if (sosWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(sosWatchId);
  }

  sosWatchId = null;
}

function updateSOSLocationUI(location, errorMessage) {

  const line =
    document.getElementById("sosLocationLine");

  const box =
    document.getElementById("sosLocationBox");

  const link =
    document.getElementById("sosMapLink");

  const subtext =
    document.getElementById("sosSubtext");

  if (!location) {

    if (line) {
      line.textContent =
        "⚠️ " + (errorMessage || "Location unavailable.");
    }

    if (box) box.style.display = "none";

    return;
  }

  const mapsUrl =
    `https://www.google.com/maps?q=${location.lat},${location.lng}`;

  if (line) {
    line.textContent =
      `📍 Live location captured: ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;
  }

  const accuracyLine =
    document.getElementById("sosAccuracyLine");

  if (accuracyLine) {
    accuracyLine.textContent =
      location.accuracy
        ? `🎯 GPS accuracy: ±${Math.round(location.accuracy)} meters`
        : "🎯 GPS accuracy: unavailable";
  }

  if (subtext) {
    subtext.textContent =
      "Your live location is ready to share with your trusted circle below.";
  }

  if (box) box.style.display = "block";

  if (link) link.href = mapsUrl;

  // Refresh contact alert links so they always carry the latest coordinates
  renderSOSContactActions();
}


/* =========================================================
   SOS — ALERT TRUSTED CIRCLE
   ========================================================= */

function buildSOSMessage() {

  const name = "RAKSHA user";

  const timeStamp =
    new Date().toLocaleString();

  if (sosLocation) {
    const mapsUrl =
      `https://www.google.com/maps?q=${sosLocation.lat},${sosLocation.lng}`;

    const accuracyLine =
      sosLocation.accuracy
        ? `Accuracy: ±${Math.round(sosLocation.accuracy)}m\n`
        : "";

    // Plain "lat, lng" text is included on its own line (not just a link)
    // so the exact coordinates are still readable even if the recipient
    // has no internet to open the Google Maps link — this is what makes
    // the alert usable over a pure SMS/offline channel.
    return (
      `🚨 EMERGENCY SOS 🚨\n` +
      `I need help right now.\n` +
      `Exact coordinates: ${sosLocation.lat.toFixed(6)}, ${sosLocation.lng.toFixed(6)}\n` +
      accuracyLine +
      `Map link: ${mapsUrl}\n` +
      `Time: ${timeStamp}\n` +
      `Please contact me or reach this location immediately. — ${name}`
    );
  }

  return (
    `🚨 EMERGENCY SOS 🚨\n` +
    `I need help right now, but my exact location could not be captured.\n` +
    `Time: ${timeStamp}\n` +
    `Please call me immediately. — ${name}`
  );
}

function renderSOSContactActions() {

  const container =
    document.getElementById("sosContactActions");

  if (!container) return;

  container.innerHTML = "";

  if (!contacts.length) {
    container.innerHTML =
      `<p class="empty-state">
        No trusted contacts added yet. Add contacts with phone numbers
        in Trusted Circle to enable one-tap SOS alerts.
      </p>`;
    return;
  }

  const message = buildSOSMessage();

  const priorityOrder = {
    Primary: 0,
    Secondary: 1,
    Backup: 2
  };

  const sortedContacts =
    [...contacts].sort(
      (a, b) =>
        (priorityOrder[a.priority] ?? 3) -
        (priorityOrder[b.priority] ?? 3)
    );

  sortedContacts.forEach((contact, i) => {

    const row =
      document.createElement("div");

    row.className = "sos-contact-row";

    if (!contact.phone) {

      row.innerHTML = `
        <span>${escapeHTML(contact.name)} (${escapeHTML(contact.relation)})</span>
        <small>⚠️ No phone number saved</small>
      `;

      container.appendChild(row);
      return;
    }

    const waLink =
      `https://wa.me/${contact.phone}?text=${encodeURIComponent(message)}`;

    const smsLink =
      `sms:+${contact.phone}?body=${encodeURIComponent(message)}`;

    const callLink =
      `tel:+${contact.phone}`;

    row.innerHTML = `
      <span>
        ${i === 0 ? `<span class="priority-tag">1st</span>` : ""}
        ${escapeHTML(contact.name)} (${escapeHTML(contact.relation)})
      </span>
      <span class="sos-contact-buttons">
        <a href="${waLink}" target="_blank" rel="noopener" class="whatsapp-btn">
          🟢 WhatsApp
        </a>
        <a href="${smsLink}" class="sms-btn">
          💬 SMS (works offline)
        </a>
        <a href="${callLink}" class="call-btn">
          📞 Call
        </a>
      </span>
    `;

    container.appendChild(row);

  });
}

function shareLocationNatively() {

  const message = buildSOSMessage();

  if (navigator.share) {

    navigator.share({
      title: "Emergency SOS",
      text: message
    }).catch(() => {
      /* user cancelled share — no-op */
    });

  } else {

    showToast(
      "Native sharing isn't supported on this browser. Use the WhatsApp/SMS buttons instead.",
      "warning"
    );

  }
}


/* =========================================================
   ADVANCED SOS TOOLS — FAKE CALL
   ========================================================= */

let fakeCallRingInterval = null;
let fakeCallAudioCtx = null;

function initFakeCall() {

  const triggerBtn =
    document.getElementById("fakeCallBtn");

  const modal =
    document.getElementById("fakeCallModal");

  const acceptBtn =
    document.getElementById("fakeCallAccept");

  const declineBtn =
    document.getElementById("fakeCallDecline");

  if (triggerBtn) {
    triggerBtn.addEventListener("click", () => {
      startFakeCall();
    });
  }

  if (acceptBtn) {
    acceptBtn.addEventListener("click", stopFakeCall);
  }

  if (declineBtn) {
    declineBtn.addEventListener("click", stopFakeCall);
  }

  if (modal) {
    modal.addEventListener("click", event => {
      if (event.target === modal) stopFakeCall();
    });
  }
}

function startFakeCall() {

  const modal =
    document.getElementById("fakeCallModal");

  if (!modal) return;

  modal.classList.add("active");
  modal.classList.add("show");

  playRingtone();

  addActivity(
    "Fake call started",
    "Used as a discreet exit tool from an uncomfortable situation."
  );

  showToast("Incoming fake call started.", "info");
}

function stopFakeCall() {

  const modal =
    document.getElementById("fakeCallModal");

  if (modal) {
    modal.classList.remove("active");
    modal.classList.remove("show");
  }

  clearInterval(fakeCallRingInterval);
  fakeCallRingInterval = null;
}

function playRingtone() {

  try {

    if (!fakeCallAudioCtx) {
      fakeCallAudioCtx =
        new (window.AudioContext || window.webkitAudioContext)();
    }

    const ring = () => {

      const ctx = fakeCallAudioCtx;
      const now = ctx.currentTime;

      [0, 0.4].forEach(offset => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.value = 950;

        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + offset);
        osc.stop(now + offset + 0.4);
      });
    };

    ring();

    clearInterval(fakeCallRingInterval);

    fakeCallRingInterval =
      setInterval(ring, 2000);

  } catch (error) {
    /* Web Audio unsupported — modal still shows visually */
  }
}


/* =========================================================
   ADVANCED SOS TOOLS — LOUD SIREN
   ========================================================= */

let sirenAudioCtx = null;
let sirenOscillators = [];
let sirenActive = false;

function initSiren() {

  const button =
    document.getElementById("sirenBtn");

  if (!button) return;

  button.addEventListener("click", () => {

    if (sirenActive) {
      stopSiren();
      button.classList.remove("tool-chip-active");
      button.textContent = "🔊 Loud Siren";
    } else {
      startSiren();
      button.classList.add("tool-chip-active");
      button.textContent = "⏹️ Stop Siren";
    }

  });
}

function startSiren() {

  try {

    if (!sirenAudioCtx) {
      sirenAudioCtx =
        new (window.AudioContext || window.webkitAudioContext)();
    }

    const ctx = sirenAudioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    gain.gain.value = 0.35;

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();

    let rising = true;
    const sweep = setInterval(() => {

      const now = ctx.currentTime;

      osc.frequency.linearRampToValueAtTime(
        rising ? 1400 : 500,
        now + 0.4
      );

      rising = !rising;

    }, 400);

    sirenOscillators = [{ osc, sweep }];
    sirenActive = true;

    showToast("Loud siren activated — draws attention nearby.", "danger");

    addActivity(
      "Siren activated",
      "Loud audio alarm triggered to attract attention."
    );

  } catch (error) {
    showToast("Siren isn't supported on this device.", "warning");
  }
}

function stopSiren() {

  sirenOscillators.forEach(({ osc, sweep }) => {
    clearInterval(sweep);
    try { osc.stop(); } catch (e) { /* already stopped */ }
  });

  sirenOscillators = [];
  sirenActive = false;
}


/* =========================================================
   ADVANCED SOS TOOLS — SHAKE-TO-SOS
   ========================================================= */

let shakeListenerActive = false;
let lastShakeTime = 0;
let lastAcceleration = { x: 0, y: 0, z: 0 };

function initShakeToSOS() {

  const toggle =
    document.getElementById("shakeToggle");

  if (!toggle) return;

  toggle.addEventListener("change", async () => {

    if (toggle.checked) {

      const enabled = await enableShakeDetection();

      if (!enabled) {
        toggle.checked = false;
        return;
      }

      updateDangerRadarStatus("Shake-to-SOS armed");
      showToast("Shake-to-SOS armed. Shake your phone hard to trigger emergency alert.", "success");

    } else {

      window.removeEventListener("devicemotion", handleShakeEvent);
      shakeListenerActive = false;
      updateDangerRadarStatus("Monitoring off");
      showToast("Shake-to-SOS turned off.", "info");

    }

  });
}

async function enableShakeDetection() {

  if (typeof DeviceMotionEvent === "undefined") {
    showToast("Motion sensors aren't supported on this device.", "warning");
    return false;
  }

  try {

    if (typeof DeviceMotionEvent.requestPermission === "function") {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== "granted") {
        showToast("Motion permission denied — shake-to-SOS unavailable.", "warning");
        return false;
      }
    }

    window.addEventListener("devicemotion", handleShakeEvent);
    shakeListenerActive = true;

    return true;

  } catch (error) {
    showToast("Couldn't enable motion sensors on this device.", "warning");
    return false;
  }
}

function handleShakeEvent(event) {

  const acceleration =
    event.accelerationIncludingGravity;

  if (!acceleration) return;

  const delta =
    Math.abs(acceleration.x - lastAcceleration.x) +
    Math.abs(acceleration.y - lastAcceleration.y) +
    Math.abs(acceleration.z - lastAcceleration.z);

  lastAcceleration = {
    x: acceleration.x || 0,
    y: acceleration.y || 0,
    z: acceleration.z || 0
  };

  const SHAKE_THRESHOLD = 28;
  const now = Date.now();

  if (delta > SHAKE_THRESHOLD && now - lastShakeTime > 3000) {

    lastShakeTime = now;

    showToast("Strong shake detected — triggering SOS!", "danger");

    activateSOS("shake-detected");

  }
}


/* =========================================================
   PROACTIVE DANGER ZONE RADAR
   ========================================================= */

let radarWatchId = null;
let lastRadarWarningZone = null;

function initDangerRadar() {
  // Radar activates automatically once we have any GPS fix, so the
  // person gets a warning before walking deep into a reported zone —
  // without needing a Safe Journey or SafeRoute session running.
  if (!navigator.geolocation) return;

  radarWatchId =
    navigator.geolocation.watchPosition(
      position => {

        updateDangerRadarStatus("Monitoring live");

        checkProximityToDangerZones({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });

      },
      () => {
        updateDangerRadarStatus("Location unavailable");
      },
      { enableHighAccuracy: false, maximumAge: 15000, timeout: 15000 }
    );
}

function checkProximityToDangerZones(point) {

  if (typeof dangerZones === "undefined") return;

  let closestHighZone = null;
  let closestDistance = Infinity;

  dangerZones.forEach(zone => {

    if (zone.level !== "high") return;

    const distance =
      haversineDistance(point, zone);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestHighZone = zone;
    }

  });

  if (!closestHighZone) return;

  const withinWarningRange =
    closestDistance <= (closestHighZone.radius + 300);

  if (withinWarningRange) {

    if (lastRadarWarningZone !== closestHighZone) {

      lastRadarWarningZone = closestHighZone;

      showToast(
        `⚠️ You're near a reported concern area (${closestHighZone.area || "nearby zone"}). Stay alert.`,
        "warning"
      );

      addActivity(
        "Danger zone proximity alert",
        `Approaching a reported high-concern zone near ${closestHighZone.area || "your location"}.`
      );

    }

  } else if (
    lastRadarWarningZone === closestHighZone &&
    closestDistance > (closestHighZone.radius + 500)
  ) {
    lastRadarWarningZone = null;
  }
}

function haversineDistance(a, b) {

  const R = 6371000;

  const dLat =
    degreesToRadians(b.lat - a.lat);

  const dLng =
    degreesToRadians(b.lng - a.lng);

  const lat1 = degreesToRadians(a.lat);
  const lat2 = degreesToRadians(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) *
      Math.cos(lat1) * Math.cos(lat2);

  return 2 * R * Math.asin(Math.sqrt(h));
}

function updateDangerRadarStatus(text) {

  const el =
    document.getElementById("dangerRadarStatus");

  if (el) el.textContent = text;
}


/* =========================================================
   REPORT SYSTEM
   ========================================================= */

function initReports() {

  const form =
    document.getElementById(
      "reportForm"
    );

  if (!form) return;

  form.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      const category =
        document.getElementById(
          "reportCategory"
        ).value;

      const location =
        document.getElementById(
          "reportLocation"
        ).value;

      const description =
        document.getElementById(
          "reportDescription"
        ).value.trim();

      const anonymous =
        document.getElementById(
          "anonymousReport"
        ).checked;

      if (!description) {

        showToast(
          "Please enter a description.",
          "warning"
        );

        return;
      }

      const report = {

        id:
          Date.now(),

        category,

        location,

        description,

        anonymous,

        status:
          "Pending Review",

        createdAt:
          new Date()

      };

      reports.unshift(
        report
      );

      renderReports();

      updateAdminStats();

      addActivity(
        "Safety report submitted",
        `${category} — ${location}`
      );

      form.reset();

      showToast(
        "Safety report submitted.",
        "success"
      );

    }
  );
}

function renderReports() {

  const list =
    document.getElementById(
      "reportsList"
    );

  if (!list) return;

  if (!reports.length) {

    list.innerHTML =
      `<p class="empty-state">
        No new reports submitted in this session.
      </p>`;

    return;
  }

  list.innerHTML = "";

  reports.forEach(
    report => {

      const item =
        document.createElement(
          "div"
        );

      item.className =
        "report-item";

      item.innerHTML = `

        <div>

          <strong>
            ${escapeHTML(
              report.category
            )}
          </strong>

          <p>
            ${escapeHTML(
              report.location
            )}
          </p>

          <small>
            ${escapeHTML(
              report.description
            )}
          </small>

        </div>

        <span>
          ${escapeHTML(
            report.status
          )}
        </span>

      `;

      list.appendChild(
        item
      );

    }
  );
}


/* =========================================================
   TRUSTED CONTACTS
   ========================================================= */

function initContacts() {

  const form =
    document.getElementById(
      "contactForm"
    );

  if (!form) return;

  form.addEventListener(
    "submit",
    event => {

      event.preventDefault();

      const name =
        document.getElementById(
          "contactName"
        ).value.trim();

      const relation =
        document.getElementById(
          "contactRelation"
        ).value.trim();

      const phoneRaw =
        document.getElementById(
          "contactPhone"
        ).value.trim();

      const priority =
        document.getElementById(
          "contactPriority"
        ).value;

      if (!name || !relation || !phoneRaw) {

        showToast(
          "Please fill all contact details, including phone number.",
          "warning"
        );

        return;
      }

      const phone =
        normalisePhone(phoneRaw);

      if (!phone) {

        showToast(
          "Please enter a valid 10-digit mobile number (with or without +91).",
          "warning"
        );

        return;
      }

      contacts.push({
        id: Date.now(),
        name,
        relation,
        phone,
        priority
      });

      saveContacts();

      loadContacts();

      form.reset();

      showToast(
        "Trusted contact added.",
        "success"
      );

    }
  );
}

/**
 * Normalises a phone number to E.164-ish digits-only format
 * usable in wa.me / tel: links. Returns null if it doesn't look
 * like a valid Indian mobile number.
 */
function normalisePhone(raw) {

  const digits =
    raw.replace(/[^0-9]/g, "");

  if (digits.length === 10) {
    return "91" + digits;
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }

  if (digits.length === 13 && digits.startsWith("091")) {
    return digits.slice(1);
  }

  return null;
}

function saveContacts() {

  localStorage.setItem(
    "rakshaContacts",
    JSON.stringify(
      contacts
    )
  );
}

function loadContacts() {

  const stored =
    localStorage.getItem(
      "rakshaContacts"
    );

  if (stored) {

    try {

      contacts =
        JSON.parse(
          stored
        );

    } catch {

      contacts = [];

    }

  }

  const list =
    document.getElementById(
      "contactsList"
    );

  if (!list) return;

  list.innerHTML = "";

  if (!contacts.length) {

    list.innerHTML =
      `<p class="empty-state">
        No trusted contacts added yet.
      </p>`;

    updateContactCount();

    return;
  }

  contacts.forEach(
    contact => {

      const item =
        document.createElement(
          "div"
        );

      item.className =
        "contact-item";

      item.innerHTML = `

        <div>

          <strong>
            ${escapeHTML(
              contact.name
            )}
          </strong>

          <p>
            ${escapeHTML(
              contact.relation
            )}
            ${
              contact.phone
                ? ` · +${escapeHTML(contact.phone)}`
                : " · ⚠️ No phone (won't get SOS alerts)"
            }
          </p>

          <small class="priority-badge priority-${escapeHTML((contact.priority || "backup").toLowerCase())}">
            ${escapeHTML(
              contact.priority
            )}
          </small>

        </div>

        <div class="contact-item-actions">
          ${
            contact.phone
              ? `<a href="tel:+${contact.phone}" class="call-btn small-btn">📞 Call</a>
                 <button type="button" class="secondary-btn small-btn test-alert-btn" data-test-id="${contact.id}">🔔 Test</button>`
              : ""
          }
          <button
            type="button"
            class="danger-outline-btn small-btn"
            data-contact-id="${contact.id}"
          >
            Remove
          </button>
        </div>

      `;

      const removeButton =
        item.querySelector(
          ".danger-outline-btn"
        );

      removeButton.addEventListener(
        "click",
        () => {

          contacts =
            contacts.filter(
              c =>
                c.id !==
                contact.id
            );

          saveContacts();
          loadContacts();

          showToast(
            "Contact removed.",
            "info"
          );

        }
      );

      const testButton =
        item.querySelector(
          ".test-alert-btn"
        );

      if (testButton) {
        testButton.addEventListener(
          "click",
          () => {

            const testMessage =
              `🔔 RAKSHA Test Alert\n` +
              `This is a test of your emergency alert setup. ` +
              `No real emergency — just confirming ${escapeHTML(contact.name)} is reachable.`;

            const waLink =
              `https://wa.me/${contact.phone}?text=${encodeURIComponent(testMessage)}`;

            window.open(waLink, "_blank", "noopener");

            showToast(
              `Test alert opened for ${contact.name}.`,
              "info"
            );

          }
        );
      }

      list.appendChild(
        item
      );

    }
  );

  updateContactCount();
}

function updateContactCount() {

  const count =
    document.getElementById(
      "contactCount"
    );

  if (count) {
    count.textContent =
      contacts.length;
  }
}


/* =========================================================
   RAKSHAK AI
   ========================================================= */

// ===== Gemini AI integration =====

const GEMINI_STORAGE_KEY = "rakshakGeminiApiKey";
const GEMINI_MODEL = "gemini-2.0-flash";

const RAKSHAK_SYSTEM_PROMPT = `
You are "Rakshak AI", the built-in safety assistant inside RAKSHA, a personal
women's safety app. You talk to users in warm, natural Hinglish (a mix of
Hindi and English, written in Roman/English script) unless the user writes in
pure English or pure Hindi, in which case you match them.

Your job:
- Give calm, practical, actionable guidance on cyber-safety and personal
  safety topics: fake profiles, hacking, phishing/OTP scams, harassment,
  cyberstalking, blackmail, catfishing, fake jobs, UPI/payment scams,
  deepfakes, account security, and general safety concerns.
- Be empathetic and non-judgmental. Never blame the user.
- Keep replies short and clear (roughly 3-6 sentences or a short list),
  conversational, and encouraging — never robotic or overly formal.
- If the user's message suggests immediate physical danger or an ongoing
  emergency, clearly tell them to use the app's SOS button and/or call local
  emergency numbers (India: 112, Women's Helpline: 181) right away, in
  addition to any other advice.
- If a question is unrelated to safety, you can still answer briefly and
  helpfully, but gently steer back to how RAKSHA's features (Safe Journey,
  SafeRoute, Report Concern, Trusted Circle, Cyber Quiz) can help when
  relevant.
- Never ask for or store sensitive personal data (passwords, OTPs, card
  numbers) — if the user pastes such details, tell them to remove/never share
  them and continue helping without repeating that data back.
`.trim();

function getGeminiApiKey() {

  try {

    return (
      localStorage.getItem(GEMINI_STORAGE_KEY) || ""
    );

  } catch (err) {

    return "";

  }
}

function setGeminiApiKey(key) {

  try {

    if (key) {
      localStorage.setItem(GEMINI_STORAGE_KEY, key);
    } else {
      localStorage.removeItem(GEMINI_STORAGE_KEY);
    }

  } catch (err) {

    // localStorage unavailable - ignore, key just won't persist

  }
}

function updateAIStatusBadge() {

  const dot = document.getElementById("aiStatusDot");
  const text = document.getElementById("aiStatusText");

  if (!dot || !text) return;

  if (getGeminiApiKey()) {

    dot.classList.remove("dot-idle");
    text.textContent = "AI-Powered (Gemini)";

  } else {

    dot.classList.add("dot-idle");
    text.textContent = "Offline Safety Assistant";

  }
}

function collectRecentChatHistory(maxTurns) {

  const messages =
    document.getElementById("chatMessages");

  if (!messages) return [];

  const nodes =
    Array.from(
      messages.querySelectorAll(".message:not(.typing-message)")
    );

  const recent = nodes.slice(-1 * maxTurns * 2);

  return recent
    .map(node => {

      const p = node.querySelector("p");
      if (!p) return null;

      const role =
        node.classList.contains("user-message")
          ? "user"
          : "model";

      return {
        role,
        parts: [{ text: p.textContent.trim() }]
      };

    })
    .filter(Boolean);
}

async function callGeminiAI(userText) {

  const apiKey = getGeminiApiKey();

  if (!apiKey) {
    throw new Error("No Gemini API key configured");
  }

  const history = collectRecentChatHistory(6);

  const contents = [
    ...history,
    { role: "user", parts: [{ text: userText }] }
  ];

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents,
      systemInstruction: {
        parts: [{ text: RAKSHAK_SYSTEM_PROMPT }]
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 400
      }
    })
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errBody}`);
  }

  const data = await response.json();

  const reply =
    data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts
      .map(part => part.text || "")
      .join("")
      .trim();

  if (!reply) {
    throw new Error("Empty response from Gemini API");
  }

  return reply;
}

function showTypingIndicator() {

  const messages =
    document.getElementById("chatMessages");

  if (!messages) return null;

  const message = document.createElement("div");

  message.className = "message bot-message typing-message";

  message.innerHTML = `
    <strong>Rakshak AI</strong>
    <p>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </p>
  `;

  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;

  return message;
}

async function handleUserChatMessage(text) {

  addChatMessage(text, "user");

  const typingNode = showTypingIndicator();

  const useGemini = !!getGeminiApiKey();

  let replyText = "";
  let usedFallback = false;

  if (useGemini) {

    try {

      replyText = await callGeminiAI(text);

    } catch (err) {

      console.error("Rakshak AI (Gemini) error:", err);
      replyText = getAIResponse(text);
      usedFallback = true;

    }

  } else {

    await new Promise(resolve => setTimeout(resolve, 350));
    replyText = getAIResponse(text);

  }

  if (typingNode) {
    typingNode.remove();
  }

  if (usedFallback) {

    addChatMessage(
      "⚠️ Gemini AI abhi reachable nahi hai (internet/key check karein), " +
      "isliye offline guidance de rahi hoon:",
      "bot"
    );

  }

  addChatMessage(replyText, "bot");
}

function initRakshakAI() {

  const form =
    document.getElementById(
      "chatForm"
    );

  const input =
    document.getElementById(
      "chatInput"
    );

  const suggestions =
    document.querySelectorAll(
      ".suggestion"
    );

  const scanner =
    document.getElementById(
      "scanScam"
    );

  const settingsBtn =
    document.getElementById("aiSettingsBtn");

  const keyPanel =
    document.getElementById("aiKeyPanel");

  const keyInput =
    document.getElementById("geminiApiKey");

  const saveKeyBtn =
    document.getElementById("saveGeminiKey");

  const removeKeyBtn =
    document.getElementById("removeGeminiKey");

  updateAIStatusBadge();

  if (keyInput && getGeminiApiKey()) {
    keyInput.value = getGeminiApiKey();
  }

  if (settingsBtn && keyPanel) {

    settingsBtn.addEventListener("click", () => {

      keyPanel.style.display =
        keyPanel.style.display === "none" ? "block" : "none";

    });

  }

  if (saveKeyBtn && keyInput) {

    saveKeyBtn.addEventListener("click", () => {

      const key = keyInput.value.trim();

      if (!key) {
        showToast && showToast("Please paste a valid Gemini API key");
        return;
      }

      setGeminiApiKey(key);
      updateAIStatusBadge();

      if (keyPanel) keyPanel.style.display = "none";

      addChatMessage(
        "✅ Gemini AI connected! Ab main aur smooth, natural aur " +
        "context-aware conversation kar sakti hoon.",
        "bot"
      );

    });

  }

  if (removeKeyBtn) {

    removeKeyBtn.addEventListener("click", () => {

      setGeminiApiKey("");
      if (keyInput) keyInput.value = "";
      updateAIStatusBadge();

      addChatMessage(
        "Gemini API key remove kar di gayi hai. Main ab offline " +
        "guidance mode mein wapas aa gayi hoon.",
        "bot"
      );

    });

  }

  if (form) {

    form.addEventListener(
      "submit",
      event => {

        event.preventDefault();

        const text =
          input.value.trim();

        if (!text) return;

        input.value = "";

        handleUserChatMessage(text);

      }
    );
  }

  suggestions.forEach(
    button => {

      button.addEventListener(
        "click",
        () => {

          const text =
            button.textContent.trim();

          handleUserChatMessage(text);

        }
      );

    }
  );

  if (scanner) {

    scanner.addEventListener(
      "click",
      scanSuspiciousMessage
    );

  }
}

function addChatMessage(
  text,
  type
) {

  const messages =
    document.getElementById(
      "chatMessages"
    );

  if (!messages) return;

  const message =
    document.createElement(
      "div"
    );

  message.className =
    type === "user"
      ? "message user-message"
      : "message bot-message";

  message.innerHTML = `

    <strong>
      ${
        type === "user"
          ? "You"
          : "Rakshak AI"
      }
    </strong>

    <p>
      ${escapeHTML(text)}
    </p>

  `;

  messages.appendChild(
    message
  );

  messages.scrollTop =
    messages.scrollHeight;
}

function getAIResponse(
  text
) {

  const query =
    text.toLowerCase();

  if (
    query.includes("fake") ||
    query.includes("profile")
  ) {

    return (
      "Agar kisi ne fake profile banayi hai, " +
      "screenshots/evidence save karein, account ko report karein " +
      "aur trusted person ko inform karein."
    );

  }

  if (
    query.includes("link") ||
    query.includes("phishing") ||
    query.includes("otp")
  ) {

    return (
      "Suspicious link par click na karein. " +
      "OTP, password ya banking details share na karein. " +
      "Message ke sender ko independently verify karein."
    );

  }

  if (
    query.includes("hack") ||
    query.includes("hacked")
  ) {

    return (
      "Account hacked hone par password immediately change karein, " +
      "2-factor authentication enable karein aur active sessions " +
      "check karke unknown devices ko sign out karein."
    );

  }

  if (
    query.includes("message") ||
    query.includes("harass") ||
    query.includes("stalk")
  ) {

    return (
      "Repeated unwanted messages ka evidence preserve karein, " +
      "sender ko block/report karein aur kisi trusted person ko batayein."
    );

  }

  if (
    query.includes("blackmail") ||
    query.includes("threat")
  ) {

    return (
      "Threats ya blackmail ko seriously lein. Evidence preserve karein, " +
      "response mein personal information ya money share na karein, " +
      "aur trusted adult/appropriate authorities se help lein."
    );

  }

  if (
    query.includes("upi") ||
    query.includes("payment") ||
    query.includes("money") ||
    query.includes("scam")
  ) {

    return (
      "Unknown payment request verify kiye bina approve na karein. " +
      "UPI PIN/OTP kabhi share na karein."
    );

  }

  return (
    "Main cyber-safety guidance provide kar sakta hoon. " +
    "Aap phishing, fake profile, account security, harassment, " +
    "scam ya suspicious message ke baare mein pooch sakte hain."
  );
}


/* =========================================================
   SCAM SCANNER
   ========================================================= */

function scanSuspiciousMessage() {

  const text =
    document.getElementById(
      "scamText"
    ).value.trim();

  const result =
    document.getElementById(
      "scanResult"
    );

  if (!result) return;

  if (!text) {

    result.textContent =
      "Please paste a message first.";

    return;
  }

  const keywords = [

    "otp",
    "urgent",
    "verify",
    "password",
    "click",
    "winner",
    "prize",
    "lottery",
    "upi",
    "bank",
    "account suspended",
    "claim",
    "free money"

  ];

  const lower =
    text.toLowerCase();

  const found =
    keywords.filter(
      word =>
        lower.includes(word)
    );

  if (found.length >= 2) {

    result.innerHTML =
      `
      ⚠️ <strong>Potentially suspicious</strong>
      <br>
      Warning indicators:
      ${found
        .map(
          word =>
            escapeHTML(word)
        )
        .join(", ")}
      <br><br>
      Do not click unknown links or share OTP/password/payment information.
      `;

  } else {

    result.innerHTML =
      `
      ✓ No obvious scam keywords detected.
      <br><br>
      This does not guarantee that the message is safe.
      Verify the sender independently.
      `;

  }
}


/* =========================================================
   CYBER QUIZ
   ========================================================= */

const quizQuestions = [

  {
    question:
      "What should you do with an unknown OTP request?",

    options: [
      "Share the OTP",
      "Ignore and verify the request",
      "Post it online",
      "Send it to a stranger"
    ],

    answer: 1
  },

  {
    question:
      "Which is safer for an important account?",

    options: [
      "Same password everywhere",
      "Short password",
      "Strong unique password + 2FA",
      "Sharing password with friends"
    ],

    answer: 2
  },

  {
    question:
      "What should you do with a suspicious link?",

    options: [
      "Click immediately",
      "Forward to everyone",
      "Verify before opening",
      "Enter your password"
    ],

    answer: 2
  },

  {
    question:
      "What is a good response to online harassment?",

    options: [
      "Save evidence and report/block",
      "Share more personal information",
      "Give your password",
      "Ignore every safety concern"
    ],

    answer: 0
  },

  {
    question:
      "What information should never be shared casually?",

    options: [
      "Favorite color",
      "OTP and passwords",
      "Movie preference",
      "Favorite sport"
    ],

    answer: 1
  }

];

let currentQuestion = 0;
let quizScore = 0;

function initQuiz() {

  const next =
    document.getElementById(
      "nextQuestion"
    );

  if (next) {

    next.addEventListener(
      "click",
      nextQuizQuestion
    );

  }

  renderQuizQuestion();
}

function renderQuizQuestion() {

  const question =
    quizQuestions[
      currentQuestion
    ];

  const number =
    document.getElementById(
      "questionNumber"
    );

  const questionText =
    document.getElementById(
      "quizQuestion"
    );

  const options =
    document.getElementById(
      "quizOptions"
    );

  const feedback =
    document.getElementById(
      "quizFeedback"
    );

  const next =
    document.getElementById(
      "nextQuestion"
    );

  if (!question) return;

  number.textContent =
    currentQuestion + 1;

  questionText.textContent =
    question.question;

  feedback.textContent = "";

  next.disabled = true;

  options.innerHTML = "";

  question.options.forEach(
    (option, index) => {

      const button =
        document.createElement(
          "button"
        );

      button.type = "button";

      button.className =
        "quiz-option";

      button.textContent =
        option;

      button.addEventListener(
        "click",
        () => {

          checkQuizAnswer(
            index
          );

        }
      );

      options.appendChild(
        button
      );

    }
  );

  const progress =
    (
      currentQuestion /
      quizQuestions.length
    ) * 100;

  document.getElementById(
    "progressFill"
  ).style.width =
    `${progress}%`;
}

function checkQuizAnswer(
  selected
) {

  const question =
    quizQuestions[
      currentQuestion
    ];

  const options =
    document.querySelectorAll(
      ".quiz-option"
    );

  const feedback =
    document.getElementById(
      "quizFeedback"
    );

  options.forEach(
    button => {
      button.disabled = true;
    }
  );

  if (
    selected ===
    question.answer
  ) {

    quizScore++;

    feedback.textContent =
      "✓ Correct!";

  } else {

    feedback.textContent =
      "✗ Not quite. Review the safe practice.";

  }

  document.getElementById(
    "nextQuestion"
  ).disabled = false;
}

function nextQuizQuestion() {

  currentQuestion++;

  if (
    currentQuestion >=
    quizQuestions.length
  ) {

    finishQuiz();

    return;
  }

  renderQuizQuestion();
}

function finishQuiz() {

  const question =
    document.getElementById(
      "quizQuestion"
    );

  const options =
    document.getElementById(
      "quizOptions"
    );

  const feedback =
    document.getElementById(
      "quizFeedback"
    );

  const next =
    document.getElementById(
      "nextQuestion"
    );

  question.textContent =
    "Quiz Completed 🎉";

  options.innerHTML = "";

  feedback.textContent =
    `Your score: ${quizScore}/${quizQuestions.length}`;

  next.textContent =
    "Restart Quiz";

  next.disabled = false;

  next.onclick = () => {

    currentQuestion = 0;
    quizScore = 0;

    next.textContent =
      "Next Question →";

    next.onclick =
      nextQuizQuestion;

    renderQuizQuestion();

  };
}


/* =========================================================
   NOTIFICATIONS
   ========================================================= */

function initNotifications() {

  const button =
    document.getElementById(
      "notificationBtn"
    );

  if (!button) return;

  button.addEventListener(
    "click",
    () => {

      showToast(
        "No new safety notifications.",
        "info"
      );

    }
  );
}


/* =========================================================
   ADMIN DASHBOARD
   ========================================================= */

function updateAdminStats() {

  const reportsCount =
    document.getElementById(
      "adminReports"
    );

  const pendingCount =
    document.getElementById(
      "adminPending"
    );

  const journeysCount =
    document.getElementById(
      "adminJourneys"
    );

  const sosCount =
    document.getElementById(
      "adminSOS"
    );

  if (reportsCount) {

    reportsCount.textContent =
      reports.length;

  }

  if (pendingCount) {

    pendingCount.textContent =
      reports.filter(
        report =>
          report.status ===
          "Pending Review"
      ).length;

  }

  if (journeysCount) {

    journeysCount.textContent =
      activeJourney
        ? "1"
        : "0";

  }

  if (sosCount) {

    sosCount.textContent =
      sosActive
        ? "1"
        : "0";

  }
}


/* =========================================================
   ACTIVITY TIMELINE
   ========================================================= */

function addActivity(
  title,
  description
) {

  const list =
    document.getElementById(
      "activityList"
    );

  if (list) {

    const item =
      document.createElement(
        "div"
      );

    item.className =
      "activity-item";

    item.innerHTML = `

      <span class="activity-icon safe">
        ✓
      </span>

      <div>

        <strong>
          ${escapeHTML(title)}
        </strong>

        <p>
          ${escapeHTML(description)}
        </p>

      </div>

      <small>
        Now
      </small>

    `;

    list.prepend(
      item
    );

  }

  const timeline =
    document.getElementById(
      "adminTimeline"
    );

  if (timeline) {

    const item =
      document.createElement(
        "div"
      );

    item.className =
      "timeline-item";

    item.innerHTML = `
      <span></span>
      ${escapeHTML(title)}
    `;

    timeline.prepend(
      item
    );

  }
}


/* =========================================================
   TOAST
   ========================================================= */

function showToast(
  message,
  type = "info"
) {

  const toast =
    document.getElementById(
      "toast"
    );

  if (!toast) return;

  toast.textContent =
    message;

  toast.className =
    `toast show ${type}`;

  setTimeout(
    () => {

      toast.classList.remove(
        "show"
      );

    },
    3000
  );
}


/* =========================================================
   DEBOUNCE
   ========================================================= */

function debounce(
  callback,
  delay
) {

  let timer;

  return function (...args) {

    clearTimeout(timer);

    timer =
      setTimeout(
        () => {
          callback.apply(
            this,
            args
          );
        },
        delay
      );

  };
}


/* =========================================================
   HTML ESCAPE
   ========================================================= */

function escapeHTML(
  value
) {

  return String(value)
    .replaceAll(
      "&",
      "&amp;"
    )
    .replaceAll(
      "<",
      "&lt;"
    )
    .replaceAll(
      ">",
      "&gt;"
    )
    .replaceAll(
      '"',
      "&quot;"
    )
    .replaceAll(
      "'",
      "&#039;"
    );
}


/* =========================================================
   CLOSE DESTINATION SUGGESTIONS
   ========================================================= */

document.addEventListener(
  "click",
  event => {

    const suggestions =
      document.getElementById(
        "destinationSuggestions"
      );

    const input =
      document.getElementById(
        "routeTo"
      );

    if (
      suggestions &&
      input &&
      event.target !== input &&
      !suggestions.contains(
        event.target
      )
    ) {

      suggestions.style.display =
        "none";

    }

  }
);