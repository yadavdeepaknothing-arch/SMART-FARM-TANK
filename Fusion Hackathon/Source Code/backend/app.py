from flask import Flask, render_template, request, jsonify
from datetime import datetime, timezone

app = Flask(
    __name__,
    template_folder="../templates",
    static_folder="../static"
)

# =====================================
# TANK SETTINGS - UNCHANGED
# =====================================

MAX_WATER_DEPTH = 10.0
LOW_THRESHOLD = 2.0
FULL_THRESHOLD = 9.5

SENSOR_TIMEOUT = 8
ESP32_TIMEOUT = 5


# =====================================
# TIME HELPER
# =====================================

def current_time():
    return datetime.now(timezone.utc)


def timestamp():
    return current_time().isoformat()


def is_fresh(last_update, timeout):

    if last_update is None:
        return False

    try:
        last = datetime.fromisoformat(last_update)

        age = (
            current_time() - last
        ).total_seconds()

        return 0 <= age <= timeout

    except (ValueError, TypeError):
        return False


# =====================================
# SENSOR DATA
# =====================================

latest_data = {
    "distance": None,
    "water_depth": None,
    "status": "WAITING FOR ESP32",
    "timestamp": None
}


# =====================================
# ESP32 CONNECTION
# =====================================

esp32_last_seen = None


def sensor_is_fresh():
    return is_fresh(
        latest_data["timestamp"],
        SENSOR_TIMEOUT
    )


def esp32_is_fresh():
    return is_fresh(
        esp32_last_seen,
        ESP32_TIMEOUT
    )


# =====================================
# PUMP CONTROL
# =====================================

pump_control = {
    "requested": False,
    "status": "OFF",
    "physical_enabled": True,
    "command_id": 0,
    "acknowledged": False,
    "last_ack": None,
    "last_command_time": None
}


def stop_pump_internal(reason):

    if pump_control["requested"]:

        pump_control["requested"] = False
        pump_control["command_id"] += 1
        pump_control["acknowledged"] = False
        pump_control["last_command_time"] = timestamp()

    pump_control["status"] = reason


# =====================================
# DASHBOARD
# =====================================

@app.route("/")
def dashboard():
    return render_template("index.html")


# =====================================
# RECEIVE SENSOR DATA
# =====================================

@app.route("/api/sensor", methods=["POST"])
def receive_sensor_data():

    global latest_data

    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "success": False,
            "error": "Invalid JSON"
        }), 400

    try:
        distance = float(data["distance"])
        water_depth = float(data["water_depth"])

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid sensor readings"
        }), 400

    if not (
        0 <= distance <= 400
        and 0 <= water_depth <= MAX_WATER_DEPTH
    ):
        return jsonify({
            "success": False,
            "error": "Reading outside allowed range"
        }), 400

    if water_depth < LOW_THRESHOLD:
        status = "LOW WATER"

    elif water_depth >= FULL_THRESHOLD:
        status = "TANK FULL"

    else:
        status = "NORMAL"

    latest_data = {
        "distance": distance,
        "water_depth": water_depth,
        "status": status,
        "timestamp": timestamp()
    }

    if water_depth >= FULL_THRESHOLD:

        stop_pump_internal("AUTO STOP - TANK FULL")

        print("AUTOMATIC STOP: TANK FULL")

    print("SENSOR DATA:", latest_data)

    return jsonify({
        "success": True,
        "message": "Sensor data received",
        "status": status
    })


# =====================================
# VALIDATE PUMP REQUEST
# =====================================

def validate_pump_request():

    if not sensor_is_fresh():
        return False, "Sensor disconnected."

    if not esp32_is_fresh():
        return False, "ESP32 is not connected."

    if latest_data["water_depth"] is None:
        return False, "Waiting for sensor reading."

    if latest_data["water_depth"] >= FULL_THRESHOLD:
        return False, "Tank is full."

    return True, "Ready"


# =====================================
# WEBSITE APPROVES START REQUEST
# =====================================

@app.route("/api/pump/approve", methods=["POST"])
def approve_pump():

    valid, message = validate_pump_request()

    if not valid:

        stop_pump_internal(
            "SAFE OFF - " + message.upper()
        )

        return jsonify({
            "success": False,
            "message": message
        }), 409

    if pump_control["requested"]:

        return jsonify({
            "success": True,
            "message": "Pump request is already active.",
            "command_id": pump_control["command_id"]
        })

    pump_control["requested"] = True
    pump_control["command_id"] += 1
    pump_control["acknowledged"] = False
    pump_control["last_command_time"] = timestamp()

    pump_control["status"] = (
        "START REQUEST SENT - WAITING FOR ESP32"
    )

    print(
        "PUMP START REQUEST:",
        pump_control["command_id"]
    )

    return jsonify({
        "success": True,
        "message": "Start request sent to ESP32.",
        "command_id": pump_control["command_id"]
    })


# =====================================
# WEBSITE STOPS PUMP
# =====================================

@app.route("/api/pump/stop", methods=["POST"])
def stop_pump():

    stop_pump_internal("STOP REQUESTED")

    print("PUMP STOP REQUESTED")

    return jsonify({
        "success": True,
        "message": "Stop request sent.",
        "command_id": pump_control["command_id"]
    })


# =====================================
# ESP32 REQUESTS COMMAND
# =====================================

@app.route("/api/pump/command", methods=["GET"])
def get_pump_command():

    global esp32_last_seen

    esp32_last_seen = timestamp()

    reason = "NORMAL"

    if not sensor_is_fresh():

        stop_pump_internal(
            "SAFE OFF - SENSOR DISCONNECTED"
        )

        reason = "SENSOR_DISCONNECTED"

    elif latest_data["water_depth"] >= FULL_THRESHOLD:

        stop_pump_internal(
            "AUTO STOP - TANK FULL"
        )

        reason = "TANK_FULL"

    return jsonify({
        "pump_requested": pump_control["requested"],
        "command_id": pump_control["command_id"],
        "physical_enabled": pump_control["physical_enabled"],
        "reason": reason
    })


# =====================================
# ESP32 ACKNOWLEDGES COMMAND
# =====================================

@app.route("/api/pump/ack", methods=["POST"])
def acknowledge_command():

    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "success": False,
            "error": "Invalid JSON"
        }), 400

    try:
        received_id = int(data["command_id"])
        received_state = data["pump_requested"]

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "success": False,
            "error": "Invalid acknowledgement"
        }), 400

    if not isinstance(received_state, bool):

        return jsonify({
            "success": False,
            "error": "Invalid pump state"
        }), 400

    if received_id != pump_control["command_id"]:

        return jsonify({
            "success": False,
            "message": "Outdated command acknowledgement"
        }), 409

    if received_state != pump_control["requested"]:

        return jsonify({
            "success": False,
            "message": "Command state mismatch"
        }), 409

    pump_control["acknowledged"] = True
    pump_control["last_ack"] = timestamp()

    if received_state:

        pump_control["status"] = (
            "START REQUEST ACKNOWLEDGED - MOTOR ON"
        )

    else:

        pump_control["status"] = (
            "STOP REQUEST ACKNOWLEDGED - MOTOR OFF"
        )

    print("ESP32 ACKNOWLEDGED:", received_id)

    return jsonify({
        "success": True,
        "message": "Command acknowledged"
    })


# =====================================
# DASHBOARD DATA
# =====================================

@app.route("/api/data", methods=["GET"])
def get_sensor_data():

    if not sensor_is_fresh():

        if pump_control["requested"]:

            stop_pump_internal(
                "SAFE OFF - SENSOR DISCONNECTED"
            )

    if not esp32_is_fresh():

        if pump_control["requested"]:

            stop_pump_internal(
                "SAFE OFF - ESP32 DISCONNECTED"
            )

    data = latest_data.copy()

    data["connection"] = (
        "CONNECTED" if sensor_is_fresh()
        else "DISCONNECTED"
    )

    data["esp32_connection"] = (
        "CONNECTED" if esp32_is_fresh()
        else "DISCONNECTED"
    )

    data["pump_status"] = pump_control["status"]
    data["pump_requested"] = pump_control["requested"]

    data["pump_acknowledged"] = (
        pump_control["acknowledged"]
    )

    data["command_id"] = pump_control["command_id"]

    data["physical_enabled"] = pump_control["physical_enabled"]
    data["physical_pump_status"] = (
        "ON"
        if (pump_control["requested"] and pump_control["acknowledged"])
        else "OFF"
    )

    return jsonify(data)


# =====================================
# SERVER START
# =====================================

if __name__ == "__main__":

    print("================================")
    print("     SMART FARM TANK SYSTEM")
    print("================================")

    print("Flask server starting...")
    print("Sensor monitoring: ENABLED")
    print("ESP32 communication: ENABLED")
    print("Command acknowledgement: ENABLED")
    print("Physical motor output: ENABLED")

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )