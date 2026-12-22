# SMART-FARM-TANK
User can receive an alert message to switch on the motor if the water level goes below threshold and also they can monitor live water level status and switch on/off the motor via the app,also the motor automatically switches off if the tank is full
# 🌱 Smart Farm Tank
### IoT-Based Smart Water Monitoring and Pump Management System

**KPRIET – Fusion Hackathon**

> **Project Theme:** Farm Tanks Run Dry While the Farmer Is Away

## 📌 About the Project

Smart Farm Tank is an IoT-based water monitoring and pump management system developed to help farmers monitor the water level in their storage tanks remotely.

The system uses an **ESP32 Dev Module** and an **ultrasonic sensor** to measure the water level inside a tank. The collected sensor readings are sent to a Flask-based backend and displayed on a web dashboard.

The dashboard provides water-level information, tank status, pump management and system notifications, helping users monitor their water storage more conveniently.

## 🎯 Problem Statement

**"FARM TANKS RUN DRY WHILE THE FARMER IS AWAY"**

Farmers may not always be physically present near their water storage tanks. This can make it difficult to monitor water levels and manage water availability.

Our project aims to address this problem through IoT-based monitoring and a web-based management interface.

## 🚀 Key Features

- **Real-Time Water Monitoring:** Displays the measured water depth inside the tank.
- **Tank Capacity Monitoring:** Shows the estimated filling percentage.
- **Low-Water Detection:** Identifies when the water level reaches the configured low-water threshold.
- **Tank-Full Detection:** Identifies when the tank reaches its configured full-water threshold.
- **Pump Management:** Provides a dashboard interface for pump requests and command management.
- **ESP32 Communication:** Exchanges sensor readings and pump commands with the backend.
- **Acknowledgement System:** Tracks responses received from the ESP32.
- **Notifications & Reports:** Displays system events and recent monitoring information.
- **Automatic Dashboard Updates:** Refreshes the displayed information periodically.

## 🛠️ Hardware Components

| Component | Purpose |
|---|---|
| ESP32 Dev Module | Main microcontroller |
| Ultrasonic Sensor | Measures the distance between the sensor and water surface |
| Motor Driver Module | Supports DC motor control |
| Small DC Motor | Demonstrates the motor operation |
| Breadboard | Supports prototype connections |
| Jumper Wires | Component connections |
| Small Water Bottle (15 cm) | Used as the demonstration tank |
| Laptop | Backend execution and dashboard access |

## 💻 Software and Technologies

| Technology | Application |
|---|---|
| Python | Backend programming |
| Flask | Web server and REST API |
| HTML | Dashboard structure |
| CSS | Dashboard styling |
| JavaScript | Dashboard interaction and live updates |
| Arduino IDE | ESP32 programming |
| ESP32 Wi-Fi | Wireless communication |
| JSON | Data exchange |
| HTTP | Client-server communication |

## 🏗️ System Architecture

```text
       ULTRASONIC SENSOR
               |
               v
         ESP32 DEV MODULE
               |
          Wi-Fi / HTTP
               |
               v
        FLASK BACKEND
               |
        REST API / JSON
               |
               v
        WEB DASHBOARD
               |
     ---------------------
     |         |         |
     v         v         v
   WATER     PUMP     NOTIFICATIONS
 MONITORING MANAGEMENT  & REPORTS
```

## 📊 Dashboard Modules

### 1. Water Monitoring

- Displays the current water depth.
- Shows estimated tank filling percentage.
- Displays ultrasonic sensor distance.
- Provides tank status information.
- Indicates ESP32 connectivity.

### 2. Pump Management

- Provides pump request controls.
- Displays the current pump request status.
- Shows ESP32 command acknowledgement.
- Displays pump-related information.

### 3. Notifications & Reports

- Displays recorded system notifications.
- Shows recent sensor readings.
- Displays the latest update time.
- Helps review system activity.

## ⚙️ Project Configuration

The demonstration tank uses the following configured parameters:

| Parameter | Value |
|---|---:|
| Tank height | 15 cm |
| Usable water depth | 10 cm |
| Empty distance | 18 cm |
| Low-water threshold | 2 cm |
| Full-water threshold | 9.5 cm |
| Sensor upload interval | 4 seconds |
| Pump command polling interval | 1 second |
| Dashboard refresh interval | 2 seconds |

## 📁 Project Structure

```text
Smart-Farm-Tank/
│
├── backend/
│   ├── app.py
│   ├── esp32_api.py
│   └── database.py
│
├── templates/
│   └── index.html
│
├── static/
│   ├── css/
│   │   └── style.css
│   │
│   └── js/
│       └── script.js
│
├── data/
│
├── requirements.txt
├── README.md
└── .env
```

## 🔧 Installation and Setup

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Open the Project Directory

```bash
cd Smart-Farm-Tank
```

### Step 3: Install Python Dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Configure the ESP32

1. Open the ESP32 source code in Arduino IDE.
2. Select the appropriate ESP32 development board.
3. Configure your Wi-Fi credentials locally.
4. Set the Flask server address to your computer's current network IP address.
5. Upload the program to the ESP32.

**Important:** Do not upload Wi-Fi passwords, private credentials or other secrets to GitHub.

### Step 5: Start the Flask Backend

Run the following command from the project root directory:

```bash
python backend/app.py
```

### Step 6: Open the Dashboard

Open your browser and visit:

```text
http://127.0.0.1:5000
```

The dashboard will display the available monitoring and management information.

## 🔗 Backend API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/` | GET | Loads the dashboard |
| `/api/sensor` | POST | Receives sensor readings |
| `/api/pump/approve` | POST | Processes pump requests |
| `/api/pump/stop` | POST | Stops a software pump request |
| `/api/pump/command` | GET | Provides commands to ESP32 |
| `/api/pump/ack` | POST | Receives ESP32 acknowledgement |
| `/api/data` | GET | Provides current system data |

## 🔍 Working Principle

1. The ultrasonic sensor measures the distance between itself and the water surface.
2. The ESP32 calculates the usable water depth using the configured tank measurements.
3. Sensor information is transmitted to the Flask backend through Wi-Fi.
4. The backend validates and processes the received information.
5. The web dashboard displays the latest water-level and tank-status information.
6. Users can access the pump management interface to submit pump requests.
7. The backend communicates the relevant command information to the ESP32.
8. The ESP32 acknowledgement is recorded by the backend.
9. The dashboard displays system events and monitoring updates.

## 🔐 Safety and Monitoring

The project includes software-side checks for:

- Low-water conditions.
- Tank-full conditions.
- Invalid sensor readings.
- Sensor communication timeouts.
- ESP32 communication timeouts.
- Pump request validation.
- Command acknowledgement tracking.

These checks help prevent incorrect monitoring information and unsafe software requests.

## 👨‍💻 Team Members

Developed as a team project for the **KPRIET Fusion Hackathon**.

| S. No. | Name | Roll Number |
|---:|---|---|
| 1 | Shindia S | 26IT153 |
| 2 | Sairam S | 26IT135 |
| 3 | Dipak Yadav | 26CS452 |
| 4 | Ankush Kumar | 26EC378 |
| 5 | Prince Sah | 26CS465 |

## 🏫 Institution

**KPR Institute of Engineering and Technology (KPRIET)**  
Coimbatore, Tamil Nadu, India.

**Event:** Fusion Hackathon

## 🔮 Future Enhancements

- Cloud-based monitoring and data storage.
- Mobile application integration.
- Historical water-level graphs.
- Multiple tank monitoring.
- Improved notification delivery.
- Enhanced pump automation and monitoring.
- Remote access from different locations.

## 🏁 Conclusion

Smart Farm Tank demonstrates how IoT technology can be used to improve water-level monitoring and pump management.

By combining an ESP32, ultrasonic sensing, a Flask backend and a web dashboard, the project provides a practical prototype for monitoring farm water storage and helping farmers make informed water-management decisions.

---

**Smart Farm Tank – Smarter Monitoring, Better Water Management.** 🌱

*Developed for KPRIET Fusion Hackathon.*
