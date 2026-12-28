/* ==========================================
   ECO-TRACK ETHIOPIA INTERACTIVE MAP
========================================== */

const API_URL = "/api/reports";

// ETHIOPIA MAP CENTER
const map = L.map("map", {
    zoomControl: true,
    scrollWheelZoom: true
}).setView([9.145, 40.489], 6);

// OPENSTREETMAP BASE MAP
const osm = L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 19,
        attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }
).addTo(map);

// MAP LAYERS
const townLayer = L.layerGroup().addTo(map);
const reportLayer = L.layerGroup().addTo(map);

let routeLayer = null;
let startMarker = null;
let endMarker = null;
let selectingReportLocation = false;

// ==========================================
// ETHIOPIAN TOWNS AND CITIES
// Coordinates are approximate city centers.
// ==========================================

const towns = [
    { name: "Addis Ababa", lat: 9.03, lon: 38.74 },
    { name: "Adama", lat: 8.54, lon: 39.27 },
    { name: "Bishoftu", lat: 8.75, lon: 38.98 },
    { name: "Hawassa", lat: 7.06, lon: 38.47 },
    { name: "Shashamane", lat: 7.20, lon: 38.59 },
    { name: "Arba Minch", lat: 6.03, lon: 37.55 },
    { name: "Dilla", lat: 6.41, lon: 38.31 },
    { name: "Jimma", lat: 7.67, lon: 36.83 },
    { name: "Nekemte", lat: 9.09, lon: 36.55 },
    { name: "Bahir Dar", lat: 11.59, lon: 37.39 },
    { name: "Gondar", lat: 12.60, lon: 37.47 },
    { name: "Debre Markos", lat: 10.34, lon: 37.72 },
    { name: "Dessie", lat: 11.13, lon: 39.63 },
    { name: "Mekelle", lat: 13.50, lon: 39.47 },
    { name: "Axum", lat: 14.12, lon: 38.72 },
    { name: "Shire", lat: 14.10, lon: 38.28 },
    { name: "Dire Dawa", lat: 9.60, lon: 41.85 },
    { name: "Harar", lat: 9.31, lon: 42.12 },
    { name: "Jijiga", lat: 9.35, lon: 42.80 },
    { name: "Gode", lat: 5.95, lon: 43.55 },
    { name: "Semera", lat: 11.79, lon: 41.00 },
    { name: "Assosa", lat: 10.07, lon: 34.53 },
    { name: "Gambella", lat: 8.25, lon: 34.59 },
    { name: "Wolaita Sodo", lat: 6.86, lon: 37.76 },
    { name: "Hosaena", lat: 7.55, lon: 37.85 },
    { name: "Debre Birhan", lat: 9.68, lon: 39.53 },
    { name: "Ambo", lat: 8.98, lon: 37.85 },
    { name: "Bule Hora", lat: 5.59, lon: 38.24 },
    { name: "Moyale", lat: 3.54, lon: 39.05 },
    { name: "Metu", lat: 8.30, lon: 35.58 }
];

// ADD TOWN MARKERS
towns.forEach(town => {

    const marker = L.circleMarker(
        [town.lat, town.lon],
        {
            radius: 5,
            color: "#FFFFFF",
            weight: 2,
            fillColor: "#059669",
            fillOpacity: 1
        }
    );

    marker.bindTooltip(town.name, {
        permanent: false,
        direction: "top",
        className: "town-label"
    });

    marker.bindPopup(
        `<strong>${town.name}</strong><br>City / town in Ethiopia`
    );

    townLayer.addLayer(marker);
});

// ==========================================
// SHOW TOWN NAMES WHEN ZOOMED IN
// ==========================================

map.on("zoomend", function () {

    const zoom = map.getZoom();

    townLayer.eachLayer(marker => {

        if (zoom >= 8) {
            marker.openTooltip();
        } else {
            marker.closeTooltip();
        }

    });

});

// ==========================================
// GEOCODING - SEARCH ETHIOPIAN PLACES
// ==========================================

let lastGeocodeTime = 0;

async function findPlace(placeName) {

    const now = Date.now();
    const wait = Math.max(0, 1100 - (now - lastGeocodeTime));

    if (wait > 0) {
        await new Promise(resolve => setTimeout(resolve, wait));
    }

    lastGeocodeTime = Date.now();

    const url =
        "https://nominatim.openstreetmap.org/search?" +
        new URLSearchParams({
            q: placeName + ", Ethiopia",
            countrycodes: "et",
            format: "jsonv2",
            limit: "1"
        });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Location search is unavailable.");
    }

    const results = await response.json();

    if (!results.length) {
        throw new Error("Location not found. Try another town name.");
    }

    return {
        lat: Number(results[0].lat),
        lon: Number(results[0].lon),
        name: results[0].display_name
    };
}

// SEARCH LOCATION
document.getElementById("searchPlace")
    .addEventListener("click", async () => {

        const input =
            document.getElementById("placeSearch").value.trim();

        const message =
            document.getElementById("routeMessage");

        if (!input) {
            message.textContent = "Enter a town or location.";
            return;
        }

        message.textContent = "Searching...";

        try {

            const place = await findPlace(input);

            map.setView([place.lat, place.lon], 13);

            L.marker([place.lat, place.lon])
                .addTo(map)
                .bindPopup(place.name)
                .openPopup();

            message.textContent = "Location found.";

        } catch (error) {
            message.textContent = error.message;
        }

    });

// PRESS ENTER TO SEARCH
document.getElementById("placeSearch")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            document.getElementById("searchPlace").click();
        }

    });

// ==========================================
// GET DIRECTIONS USING OSRM
// ==========================================

document.getElementById("getDirections")
    .addEventListener("click", async () => {

        const start =
            document.getElementById("startPlace").value.trim();

        const destination =
            document.getElementById("endPlace").value.trim();

        const message =
            document.getElementById("routeMessage");

        const directions =
            document.getElementById("directionsList");

        if (!start || !destination) {
            message.textContent =
                "Enter both starting point and destination.";
            return;
        }

        message.textContent = "Finding your route...";
        directions.replaceChildren();

        try {

            const origin = await findPlace(start);
            const target = await findPlace(destination);

            const routeURL =
                "https://router.project-osrm.org/route/v1/driving/" +
                `${origin.lon},${origin.lat};${target.lon},${target.lat}` +
                "?overview=full&geometries=geojson&steps=true";

            const response = await fetch(routeURL);

            if (!response.ok) {
                throw new Error("Routing service is unavailable.");
            }

            const data = await response.json();

            if (
                data.code !== "Ok" ||
                !data.routes ||
                !data.routes.length
            ) {
                throw new Error("No driving route was found.");
            }

            const route = data.routes[0];

            // REMOVE OLD ROUTE
            clearRoute();

            // DRAW NEW ROUTE
            routeLayer = L.geoJSON(route.geometry, {
                style: {
                    color: "#059669",
                    weight: 6,
                    opacity: 0.85
                }
            }).addTo(map);

            startMarker = L.marker(
                [origin.lat, origin.lon]
            ).addTo(map).bindPopup("Starting point: " + start);

            endMarker = L.marker(
                [target.lat, target.lon]
            ).addTo(map).bindPopup("Destination: " + destination);

            map.fitBounds(routeLayer.getBounds(), {
                padding: [40, 40]
            });

            // DISTANCE AND DURATION
            const distance = (route.distance / 1000).toFixed(1);
            const duration = Math.round(route.duration / 60);

            message.textContent =
                `Distance: ${distance} km | Estimated driving time: ${duration} minutes`;

            // DISPLAY DIRECTIONS
            const steps = route.legs[0].steps;

            steps.forEach((step, index) => {

                const item = document.createElement("div");
                item.className = "direction-step";

                const road = step.name || "Unnamed road";

                const instruction =
                    step.maneuver.type +
                    (step.maneuver.modifier
                        ? " " + step.maneuver.modifier
                        : "");

                item.textContent =
                    `${index + 1}. ${instruction} — ${road}`;

                directions.appendChild(item);

            });

        } catch (error) {

            message.textContent = error.message;

        }

    });

// ==========================================
// CLEAR ROUTE
// ==========================================

function clearRoute() {

    if (routeLayer) {
        map.removeLayer(routeLayer);
        routeLayer = null;
    }

    if (startMarker) {
        map.removeLayer(startMarker);
        startMarker = null;
    }

    if (endMarker) {
        map.removeLayer(endMarker);
        endMarker = null;
    }

}

document.getElementById("clearRoute")
    .addEventListener("click", () => {

        clearRoute();

        document.getElementById("routeMessage").textContent =
            "Route cleared.";

        document.getElementById("directionsList").replaceChildren();

    });

// ==========================================
// SHOW WHOLE ETHIOPIA
// ==========================================

document.getElementById("showEthiopia")
    .addEventListener("click", () => {

        map.setView([9.145, 40.489], 6);

    });

// ==========================================
// GET MY LOCATION
// ==========================================

document.getElementById("myLocation")
    .addEventListener("click", () => {

        if (!navigator.geolocation) {
            alert("Location is not supported by your browser.");
            return;
        }

        map.locate({
            setView: true,
            maxZoom: 14,
            enableHighAccuracy: true
        });

    });

map.on("locationfound", event => {

    L.marker(event.latlng)
        .addTo(map)
        .bindPopup("Your current location")
        .openPopup();

});

map.on("locationerror", () => {

    alert("Could not access your location. Check browser permission.");

});

// ==========================================
// SELECT LOCATION FOR ECO-TRACK REPORT
// ==========================================

document.getElementById("selectMapLocation")
    .addEventListener("click", () => {

        selectingReportLocation = true;

        alert("Click the map to select your report location.");

    });

map.on("click", event => {

    if (!selectingReportLocation) return;

    const lat = event.latlng.lat;
    const lon = event.latlng.lng;

    const latitudeInput = document.getElementById("latitude");
    const longitudeInput = document.getElementById("longitude");

    if (latitudeInput && longitudeInput) {

        latitudeInput.value = lat;
        longitudeInput.value = lon;

    }

    L.popup()
        .setLatLng(event.latlng)
        .setContent(
            "Report location selected.<br>" +
            "Latitude: " + lat.toFixed(5) +
            "<br>Longitude: " + lon.toFixed(5)
        )
        .openOn(map);

    selectingReportLocation = false;

});

// ==========================================
// LOAD ECO-TRACK POLLUTION REPORTS
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}

async function loadReports() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not load environmental reports.");
        }

        const reports = await response.json();

        reportLayer.clearLayers();

        reports.forEach(report => {

            const lat = Number(report.latitude);
            const lon = Number(report.longitude);

            if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lon)
            ) return;

            const marker = L.circleMarker([lat, lon], {
                radius: 8,
                color: "#FFFFFF",
                weight: 2,
                fillColor: "#F59E0B",
                fillOpacity: 1
            });

            marker.bindPopup(`
                <strong>Eco-Track Report</strong>
                <br>
                Type: ${escapeHTML(report.pollutionType)}
                <br>
                Location: ${escapeHTML(report.location)}
                <br>
                Description: ${escapeHTML(report.description)}
            `);

            reportLayer.addLayer(marker);

        });

    } catch (error) {

        console.error("Report loading error:", error);

    }

}

// ==========================================
// MAP LAYER CONTROL
// ==========================================

L.control.layers(
    {
        "OpenStreetMap": osm
    },
    {
        "Ethiopian Towns": townLayer,
        "Pollution Reports": reportLayer
    }
).addTo(map);

L.control.scale({
    imperial: false,
    metric: true
}).addTo(map);

// INITIALIZE
loadReports();


// Prevent submitted text from being interpreted as HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Get the user's location
const locationBtn = document.getElementById("locationBtn");

locationBtn.addEventListener("click", () => {
    const status = document.getElementById("locationStatus");

    if (!navigator.geolocation) {
        status.textContent = "Location is not supported by this browser.";
        return;
    }

    status.textContent = "Requesting location permission...";

    navigator.geolocation.getCurrentPosition(
        position => {
            document.getElementById("latitude").value =
                position.coords.latitude;

            document.getElementById("longitude").value =
                position.coords.longitude;

            status.textContent = "Location added successfully.";
        },
        () => {
            status.textContent =
                "Could not get location. You can still submit your report.";
        }
    );
});

// Submit a pollution report
const reportForm = document.getElementById("reportForm");

reportForm.addEventListener("submit", async event => {
    event.preventDefault();

    const message = document.getElementById("formMessage");
    const submitButton = reportForm.querySelector(
        'button[type="submit"]'
    );

    const formData = new FormData(reportForm);

    submitButton.disabled = true;
    message.textContent = "Submitting your report...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Report submission failed.");
        }

        message.textContent = "Your report was submitted successfully!";
        reportForm.reset();

        await loadReports();

    } catch (error) {
        message.textContent = error.message;
    } finally {
        submitButton.disabled = false;
    }
});

// Load reports when the page opens
loadReports();
