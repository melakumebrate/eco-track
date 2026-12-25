
const API_URL = "/api/reports";

// Initialize the map
const map = L.map("map").setView([9.03, 38.74], 6);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

// Load reports from the backend
async function loadReports() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not load reports.");
        }

        const reports = await response.json();

        reports.forEach(report => {
            if (
                Number.isFinite(Number(report.latitude)) &&
                Number.isFinite(Number(report.longitude))
            ) {
                L.marker([
                    Number(report.latitude),
                    Number(report.longitude)
                ])
                .addTo(map)
                .bindPopup(`
                    <strong>${escapeHTML(report.pollutionType)}</strong>
                    <br>
                    ${escapeHTML(report.location)}
                    <br>
                    ${escapeHTML(report.description)}
                `);
            }
        });
    } catch (error) {
        console.error(error);
    }
}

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
