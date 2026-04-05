# AI-Powered Smart Traffic Management System
## IoT & Backend Reference Files

---

## 📁 Folder Structure

```
iot/
├── arduino/
│   └── traffic_controller.ino    # Arduino Uno LED controller
├── esp32/
│   └── esp32_sensor.ino          # ESP32 WiFi + siren detection
└── backend/
    └── server.js                 # Node.js + Express + Socket.IO
```

---

## 🏗️ System Architecture

```
Browser (React Dashboard)
       ↕ WebSocket / REST
Node.js Backend (server.js)
       ↕ Serial (USB)
Arduino Uno (traffic_controller.ino)
       ↕ HTTP POST
ESP32 (esp32_sensor.ino)
```

---

## 🔌 Hardware Wiring

### Arduino Uno – LED Pin Mapping
| Direction | RED | YELLOW | GREEN |
|-----------|-----|--------|-------|
| North     |  2  |   3    |   4   |
| East      |  5  |   6    |   7   |
| West      |  8  |   9    |  10   |

### ESP32 – Sensor Pin Mapping
| Component     | Pin  | Notes                   |
|---------------|------|-------------------------|
| Sound Sensor (A0) | GPIO 34 | Analog input (0–4095) |
| Sound Sensor (D0) | GPIO 35 | Digital threshold      |
| Status LED    | GPIO 2  | Built-in LED            |

---

## 🔧 Setup Instructions

### 1. Backend
```bash
cd iot/backend
npm init -y
npm install express socket.io cors
# For hardware Arduino: npm install serialport
node server.js
# → Running on http://localhost:3001
```

### 2. Arduino Uno
1. Open `arduino/traffic_controller.ino` in Arduino IDE
2. Select: Tools → Board → Arduino Uno
3. Select: Tools → Port → (your Arduino COM port)
4. Click Upload
5. Open Serial Monitor (9600 baud) – should see "READY"

### 3. ESP32
1. Open `esp32/esp32_sensor.ino` in Arduino IDE
2. Update `WIFI_SSID` and `WIFI_PASSWORD`
3. Update `SERVER_URL` with your backend IP (e.g. `http://192.168.1.100:3001/esp32/data`)
4. Select: Tools → Board → ESP32 Dev Module
5. Select: Tools → Port → (your ESP32 COM port)
6. Click Upload
7. Open Serial Monitor (115200 baud) – should show WiFi connection and sensor readings

### 4. Frontend
```bash
npm install
npm run dev
# → Running on http://localhost:5173
```

---

## 📡 REST API Reference

### GET /traffic/status
Returns current full system state.

**Response:**
```json
{
  "signals": { "north": "green", "east": "red", "west": "red" },
  "emergency": { "active": false, "lane": null, "type": null },
  "density": { "north": "medium", "east": "low", "west": "high" },
  "violations": [],
  "esp32Online": true,
  "arduinoOnline": true,
  "uptime": 3600,
  "stats": { "violationsToday": 5, "emergenciesToday": 1 }
}
```

### POST /traffic/control
**Body:**
```json
{ "signals": { "north": "green", "east": "red", "west": "red" } }
```

### POST /emergency/trigger
**Body:**
```json
{ "lane": "north", "type": "camera" }
```

### DELETE /emergency/trigger
Clears emergency mode.

### POST /esp32/data
**Body:**
```json
{ "deviceId": "ESP32-001", "soundLevel": 3200, "sirenDetected": true }
```

### POST /violation/log
**Body:**
```json
{ "direction": "EAST", "plate": "AB-1234-CD", "type": "SIGNAL_JUMP" }
```

---

## ⚡ Serial Command Protocol

Backend → Arduino over USB Serial:
```
N:G,E:R,W:R\n   → North=Green, East=Red, West=Red
N:R,E:G,W:R\n   → East priority
N:Y,E:Y,W:Y\n   → All yellow (caution)
```

Arduino → Backend (acknowledgment):
```
ACK:N:G,E:R,W:R
READY
```
