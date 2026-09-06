/* =========================================================
   RAKSHA — Women's Safety Ecosystem
   Complete script.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initSafeJourney();
  initSafeRoute();
  initSOS();
  initReports();
  initContacts();
  initRakshakAI();
  initQuiz();
  initNotifications();

  loadContacts();
  updateAdminStats();
});

/* =========================================================
   GLOBAL STATE
   ========================================================= */

let activeJourney = null;
let journeyTimerInterval = null;

let reports = [];
let contacts = [];

let sosActive = false;

let routeMap = null;
let currentLocation = null;
let currentMarker = null;
let destinationMarker = null;
let routeLayers = [];

let selectedDestination = null;
let calculatedRoutes = [];
let selectedRouteIndex = 0;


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
      }

    }, 1000);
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

  }

  setTimeout(() => {
    routeMap.invalidateSize();
  }, 200);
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

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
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
   DEMO SAFETY DATA
   ========================================================= */

const safetyZones = [

  {
    lat: 28.4655,
    lng: 77.5040,
    radius: 450,
    level: "high",
    reason:
      "Demo reported-concern indicator"
  },

  {
    lat: 28.4742,
    lng: 77.5128,
    radius: 350,
    level: "medium",
    reason:
      "Demo caution indicator"
  },

  {
    lat: 28.4598,
    lng: 77.5185,
    radius: 300,
    level: "high",
    reason:
      "Demo repeated-concern indicator"
  }

];

const helpPoints = [

  {
    lat: 28.4707,
    lng: 77.5030,
    name:
      "Demo Public Help Point"
  },

  {
    lat: 28.4749,
    lng: 77.5202,
    name:
      "Demo Police Help Point"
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

  safetyZones.forEach(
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
}

function activateSOS() {

  if (sosActive) return;

  sosActive = true;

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
    "🚨 SOS activated — demo emergency incident created.";

  const modal =
    document.getElementById(
      "sosModal"
    );

  if (modal) {
    modal.classList.add(
      "active"
    );
  }

  addActivity(
    "SOS activated",
    "Emergency incident created in prototype."
  );

  updateAdminStats();

  showToast(
    "SOS activated.",
    "danger"
  );
}

function resolveSOS() {

  sosActive = false;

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
    modal.classList.remove(
      "active"
    );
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

      const priority =
        document.getElementById(
          "contactPriority"
        ).value;

      if (!name || !relation) {

        showToast(
          "Please fill all contact details.",
          "warning"
        );

        return;
      }

      contacts.push({
        id: Date.now(),
        name,
        relation,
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
          </p>

          <small>
            ${escapeHTML(
              contact.priority
            )}
          </small>

        </div>

        <button
          type="button"
          class="danger-outline-btn"
          data-contact-id="${contact.id}"
        >
          Remove
        </button>

      `;

      const removeButton =
        item.querySelector(
          "button"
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

  if (form) {

    form.addEventListener(
      "submit",
      event => {

        event.preventDefault();

        const text =
          input.value.trim();

        if (!text) return;

        addChatMessage(
          text,
          "user"
        );

        input.value = "";

        setTimeout(
          () => {

            addChatMessage(
              getAIResponse(text),
              "bot"
            );

          },
          400
        );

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

          addChatMessage(
            text,
            "user"
          );

          setTimeout(
            () => {

              addChatMessage(
                getAIResponse(text),
                "bot"
              );

            },
            300
          );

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