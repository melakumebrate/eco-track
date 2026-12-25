
const reportsList = document.getElementById("reportsList");
const adminMessage = document.getElementById("adminMessage");

document.getElementById("loadButton").addEventListener("click", loadAdminReports);

async function loadAdminReports() {
    const token = document.getElementById("adminToken").value;

    if (!token) {
        adminMessage.textContent = "Enter your admin token first.";
        return;
    }

    adminMessage.textContent = "Loading reports...";
    reportsList.replaceChildren();

    try {
        const response = await fetch("/api/reports", {
            headers: {
                "x-admin-token": token
            }
        });

        if (!response.ok) {
            throw new Error("Could not load reports. Check your token.");
        }

        const reports = await response.json();

        if (reports.length === 0) {
            adminMessage.textContent = "No reports found.";
            return;
        }

        adminMessage.textContent = `${reports.length} reports found.`;

        reports.forEach(report => {
            const card = document.createElement("article");
            card.className = "feature-card";

            const heading = document.createElement("h3");
            heading.textContent = report.pollutionType;

            const location = document.createElement("p");
            location.textContent = `Location: ${report.location}`;

            const description = document.createElement("p");
            description.textContent = report.description;

            const status = document.createElement("p");
            status.textContent = `Status: ${report.status || "New"}`;

            const select = document.createElement("select");

            ["New", "Under review", "Resolved"].forEach(value => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = value;
                option.selected = value === (report.status || "New");
                select.appendChild(option);
            });

            const button = document.createElement("button");
            button.className = "btn";
            button.textContent = "Update Status";

            button.addEventListener("click", async () => {
                await updateReportStatus(report.id, select.value, token);
            });

            card.append(heading, location, description, status, select, button);
            reportsList.appendChild(card);
        });

    } catch (error) {
        adminMessage.textContent = error.message;
    }
}

async function updateReportStatus(id, status, token) {
    try {
        const response = await fetch(`/api/reports/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "x-admin-token": token
            },
            body: JSON.stringify({ status })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Status update failed.");
        }

        adminMessage.textContent = "Report status updated.";
        await loadAdminReports();

    } catch (error) {
        adminMessage.textContent = error.message;
    }
}
