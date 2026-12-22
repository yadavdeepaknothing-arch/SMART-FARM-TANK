/* ==========================================
   SMART FARM TANK - DASHBOARD JAVASCRIPT
========================================== */

const API = {
    data: "/api/data",
    approve: "/api/pump/approve",
    stop: "/api/pump/stop"
};

const TANK_CAPACITY_CM = 10;
const LOW_WATER_LIMIT_CM = 2;
const FULL_WATER_LIMIT_CM = 9.5;

let previousConnection = null;
let previousTankStatus = null;
let previousPumpRequest = null;
let previousAcknowledgement = null;
let previousPumpStatus = null;

const notifications = [];
const readings = [];

let lastReadingKey = "";


/* ==========================================
   ELEMENT HELPERS
========================================== */

function element(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const el = element(id);

    if (el) {
        el.textContent = value;
    }
}

function safeNumber(value) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
}

function formatTime(value) {

    if (!value) {
        return new Date().toLocaleTimeString();
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleTimeString();
}

function formatDateTime(value) {

    if (!value) {
        return new Date().toLocaleString();
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString();
}


/* ==========================================
   DASHBOARD NAVIGATION
========================================== */

const pageInformation = {

    monitoring: {
        title: "Water Monitoring",
        subtitle: "Real-time water level monitoring and tank status"
    },

    pump: {
        title: "Pump Management",
        subtitle: "Manage and review pump motor requests"
    },

    reports: {
        title: "Notifications & Reports",
        subtitle: "Review system activity and recent readings"
    }

};

document.querySelectorAll(".nav-link").forEach(button => {

    button.addEventListener("click", () => {

        const target = button.dataset.page;

        if (!pageInformation[target]) {
            return;
        }

        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        button.classList.add("active");

        const targetPage = element(target);

        if (targetPage) {
            targetPage.classList.add("active");
        }

        setText("pageTitle", pageInformation[target].title);
        setText("pageSubtitle", pageInformation[target].subtitle);

    });

});


/* ==========================================
   NOTIFICATIONS
========================================== */

function addNotification(message) {

    const time = new Date().toLocaleTimeString();

    notifications.unshift({
        message,
        time
    });

    if (notifications.length > 30) {
        notifications.pop();
    }

    renderNotifications();
}

function renderNotifications() {

    const list = element("notificationList");

    setText("notificationCount", notifications.length);

    if (!list) {
        return;
    }

    if (notifications.length === 0) {

        list.innerHTML = `
            <li class="empty-item">No notifications yet.</li>
        `;

        return;
    }

    list.innerHTML = notifications.map(item => `
        <li>
            <strong>${escapeHTML(item.time)}</strong>
            <br>
            ${escapeHTML(item.message)}
        </li>
    `).join("");
}


/* ==========================================
   READING HISTORY
========================================== */

function addReading(waterDepth, distance) {

    const key = `${waterDepth}-${distance}`;

    if (key === lastReadingKey) {
        return;
    }

    lastReadingKey = key;

    readings.unshift({
        waterDepth,
        distance,
        time: new Date().toLocaleTimeString()
    });

    if (readings.length > 20) {
        readings.pop();
    }

    renderReadings();
}

function renderReadings() {

    const list = element("readingHistory");

    setText("readingCount", readings.length);

    if (!list) {
        return;
    }

    if (readings.length === 0) {

        list.innerHTML = `
            <li class="empty-item">
                Waiting for the first reading...
            </li>
        `;

        return;
    }

    list.innerHTML = readings.map(item => `
        <li>
            <strong>${escapeHTML(item.time)}</strong>
            <br>
            Water depth: ${escapeHTML(item.waterDepth)} cm
            &nbsp; | &nbsp;
            Sensor distance: ${escapeHTML(item.distance)} cm
        </li>
    `).join("");
}


/* ==========================================
   HTML ESCAPING
========================================== */

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


/* ==========================================
   CONNECTION STATUS
========================================== */

function updateConnection(isConnected) {

    const badge = element("connectionBadge");
    const badgeDot = badge?.querySelector(".status-dot");

    const sidebarDot = element("sidebarDot");

    const text = isConnected
        ? "ESP32 Connected"
        : "ESP32 Offline";

    setText("connectionText", text);

    setText(
        "sidebarConnection",
        isConnected ? "Connected" : "Disconnected"
    );

    setText(
        "sensorStatus",
        isConnected ? "Online" : "Offline"
    );

    setText(
        "pumpConnection",
        isConnected ? "ONLINE" : "OFFLINE"
    );

    if (badgeDot) {

        badgeDot.classList.toggle("online", isConnected);
        badgeDot.classList.toggle("offline", !isConnected);

    }

    if (sidebarDot) {

        sidebarDot.classList.toggle("online", isConnected);
        sidebarDot.classList.toggle("offline", !isConnected);

    }

    if (
        previousConnection !== null &&
        previousConnection !== isConnected
    ) {

        addNotification(
            isConnected
                ? "ESP32 connection restored."
                : "ESP32 connection lost."
        );

    }

    previousConnection = isConnected;

}


/* ==========================================
   TANK STATUS
========================================== */

function getTankStatus(waterDepth) {

    if (waterDepth === null) {
        return "Waiting";
    }

    if (waterDepth < LOW_WATER_LIMIT_CM) {
        return "Low Water";
    }

    if (waterDepth >= FULL_WATER_LIMIT_CM) {
        return "Nearly Full";
    }

    return "Normal";
}

function updateTank(waterDepth, distance) {

    const percentage = waterDepth === null
        ? null
        : Math.max(
            0,
            Math.min(
                100,
                (waterDepth / TANK_CAPACITY_CM) * 100
            )
        );

    setText(
        "waterLevel",
        waterDepth === null
            ? "-- cm"
            : `${waterDepth.toFixed(2)} cm`
    );

    setText(
        "waterPercentage",
        percentage === null
            ? "--%"
            : `${percentage.toFixed(0)}%`
    );

    setText(
        "sensorDistance",
        distance === null
            ? "-- cm"
            : `${distance.toFixed(2)} cm`
    );

    setText(
        "tankPercentage",
        percentage === null
            ? "--%"
            : `${percentage.toFixed(0)}%`
    );

    const water = element("tankWater");

    if (water && percentage !== null) {
        water.style.height = `${percentage}%`;
    }

    const status = getTankStatus(waterDepth);

    setText("tankStatus", status);

    if (
        previousTankStatus !== null &&
        previousTankStatus !== status
    ) {

        addNotification(
            `Tank status changed to: ${status}.`
        );

    }

    previousTankStatus = status;

    if (waterDepth !== null && distance !== null) {

        addReading(
            waterDepth.toFixed(2),
            distance.toFixed(2)
        );

    }

}


/* ==========================================
   PUMP STATUS
========================================== */

function updatePumpStatus(data) {

    const requested = data.pump_requested === true;
    const acknowledged = data.pump_acknowledged === true;

    const requestText = requested
        ? "REQUESTED"
        : "NOT REQUESTED";

    setText("pumpRequestStatus", requestText);
    setText("pumpCurrentStatus", requestText);

    let acknowledgementText = "NOT ACKNOWLEDGED";

    if (acknowledged) {

        acknowledgementText = "ACKNOWLEDGED";

    } else if (requested) {

        acknowledgementText = "WAITING FOR ESP32";

    }

    setText(
        "pumpAcknowledgement",
        acknowledgementText
    );

    setText(
        "physicalStatus",
        data.physical_enabled === true
            ? "ENABLED"
            : "DISABLED"
    );

    setText(
        "physicalPumpStatus",
        data.physical_pump_status || "OFF"
    );

    setText(
        "pumpCommandId",
        data.command_id ?? "--"
    );

    setText(
        "pumpBackendStatus",
        data.pump_status || "UNKNOWN"
    );

    if (
        previousPumpRequest !== null &&
        previousPumpRequest !== requested
    ) {

        addNotification(
            requested
                ? "Pump start request activated."
                : "Pump stop request sent."
        );

    }

    if (
        previousAcknowledgement !== null &&
        previousAcknowledgement !== acknowledged &&
        acknowledged
    ) {

        addNotification(
            "ESP32 acknowledged the pump command."
        );

    }

    if (
        previousPumpStatus !== null &&
        previousPumpStatus !== data.pump_status &&
        data.pump_status
    ) {

        addNotification(
            `Pump status updated: ${data.pump_status}`
        );

    }

    previousPumpRequest = requested;
    previousAcknowledgement = acknowledged;
    previousPumpStatus = data.pump_status;

}


/* ==========================================
   LIVE DASHBOARD DATA
========================================== */

async function fetchDashboardData() {

    try {

        const response = await fetch(API.data, {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                `Server error: ${response.status}`
            );
        }

        const data = await response.json();

        const connectionValue = data.esp32_connection;

        const connected =
            connectionValue === true ||
            String(connectionValue).toLowerCase() === "true" ||
            String(connectionValue).toLowerCase() === "online" ||
            String(connectionValue).toLowerCase() === "connected";

        updateConnection(connected);

        const waterDepth = safeNumber(data.water_depth);
        const distance = safeNumber(data.distance);

        updateTank(waterDepth, distance);

        updatePumpStatus(data);

        setText(
            "lastUpdated",
            formatDateTime(data.timestamp)
        );

        setText(
            "reportLastUpdate",
            formatTime(data.timestamp)
        );

    } catch (error) {

        console.error(
            "Dashboard data error:",
            error
        );

        updateConnection(false);

        setText(
            "tankStatus",
            "Connection Error"
        );

    }

}


/* ==========================================
   PUMP COMMANDS
========================================== */

async function sendPumpCommand(url, buttonId, message) {

    const button = element(buttonId);

    if (!button) {
        return;
    }

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Sending...";

    setText(
        "pumpMessage",
        "Sending pump command..."
    );

    try {

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({})
        });

        let result = {};

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {

            throw new Error(
                result.message ||
                `Request failed (${response.status})`
            );

        }

        const successMessage = result.message || message;

        setText(
            "pumpMessage",
            successMessage
        );

        addNotification(successMessage);

        await fetchDashboardData();

    } catch (error) {

        console.error(
            "Pump command error:",
            error
        );

        setText(
            "pumpMessage",
            `Command failed: ${error.message}`
        );

        addNotification(
            `Pump command failed: ${error.message}`
        );

    } finally {

        button.disabled = false;
        button.textContent = originalText;

    }

}


/* ==========================================
   PUMP BUTTON EVENTS
========================================== */

element("approvePump")?.addEventListener("click", () => {

    sendPumpCommand(
        API.approve,
        "approvePump",
        "Pump start request approved."
    );

});

element("stopPump")?.addEventListener("click", () => {

    sendPumpCommand(
        API.stop,
        "stopPump",
        "Pump stop request sent."
    );

});


/* ==========================================
   START DASHBOARD
========================================== */

addNotification(
    "Smart Farm Tank dashboard initialized."
);

fetchDashboardData();

setInterval(
    fetchDashboardData,
    2000
);