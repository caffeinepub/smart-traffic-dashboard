import { useState } from "react";

const ARDUINO_CODE = `// Arduino Uno Traffic Light Controller
// Receives serial commands from Node.js backend
// Format: "N:G,E:R,W:R\\n" (North=Green, East=Red, West=Red)

#define N_RED 2
#define N_YELLOW 3
#define N_GREEN 4
#define E_RED 5
#define E_YELLOW 6
#define E_GREEN 7
#define W_RED 8
#define W_YELLOW 9
#define W_GREEN 10

void setup() {
  Serial.begin(9600);
  for (int i = 2; i <= 10; i++) {
    pinMode(i, OUTPUT);
    digitalWrite(i, LOW);
  }
  // Default: all red
  setSignal('N', 'R');
  setSignal('E', 'R');
  setSignal('W', 'R');
}

void loop() {
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\\n');
    parseAndExecute(cmd);
  }
}

void parseAndExecute(String cmd) {
  // Expected: "N:G,E:R,W:R"
  int n = cmd.indexOf("N:");
  int e = cmd.indexOf("E:");
  int w = cmd.indexOf("W:");
  if (n >= 0) setSignal('N', cmd.charAt(n + 2));
  if (e >= 0) setSignal('E', cmd.charAt(e + 2));
  if (w >= 0) setSignal('W', cmd.charAt(w + 2));
}

void setSignal(char dir, char color) {
  int rPin, yPin, gPin;
  if (dir == 'N') { rPin = N_RED; yPin = N_YELLOW; gPin = N_GREEN; }
  else if (dir == 'E') { rPin = E_RED; yPin = E_YELLOW; gPin = E_GREEN; }
  else { rPin = W_RED; yPin = W_YELLOW; gPin = W_GREEN; }
  digitalWrite(rPin, color == 'R' ? HIGH : LOW);
  digitalWrite(yPin, color == 'Y' ? HIGH : LOW);
  digitalWrite(gPin, color == 'G' ? HIGH : LOW);
}`;

const ESP32_CODE = `// ESP32 Sensor Node for Traffic Management
// Reads sound sensor (ambulance siren detection)
// Sends data to backend via HTTP POST

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverURL = "http://YOUR_SERVER_IP:3001/esp32/data";

// Sound sensor pin
#define SOUND_SENSOR_PIN 34
// Threshold for siren detection (analog)
#define SIREN_THRESHOLD 2800

void setup() {
  Serial.begin(115200);
  pinMode(SOUND_SENSOR_PIN, INPUT);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nConnected! IP: " + WiFi.localIP().toString());
}

void loop() {
  int soundLevel = analogRead(SOUND_SENSOR_PIN);
  bool sirenDetected = soundLevel > SIREN_THRESHOLD;
  sendData(soundLevel, sirenDetected);
  delay(2000); // Send every 2 seconds
}

void sendData(int soundLevel, bool sirenDetected) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverURL);
    http.addHeader("Content-Type", "application/json");
    StaticJsonDocument<200> doc;
    doc["soundLevel"] = soundLevel;
    doc["sirenDetected"] = sirenDetected;
    doc["deviceId"] = "ESP32-001";
    doc["timestamp"] = millis();
    String body;
    serializeJson(doc, body);
    int responseCode = http.POST(body);
    Serial.println("POST response: " + String(responseCode));
    http.end();
  }
}`;

const NODEJS_CODE = `// Node.js + Express + Socket.IO Backend
// Handles traffic control, ESP32 data, Arduino serial communication
// npm install express socket.io serialport cors

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
// const { SerialPort } = require('serialport'); // Uncomment for hardware

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// Global state
let state = {
  signals: { north: 'green', east: 'red', west: 'red' },
  emergency: { active: false, lane: null, type: null },
  density: { north: 'medium', east: 'low', west: 'high' },
  violations: [],
  esp32Online: false,
};

// Arduino serial (simulation fallback)
let arduino = null;
// Uncomment for real hardware:
// arduino = new SerialPort({ path: 'COM3', baudRate: 9600 });

function sendArduinoCommand(signals) {
  const cmd = \`N:\${signals.north[0].toUpperCase()},E:\${signals.east[0].toUpperCase()},W:\${signals.west[0].toUpperCase()}\\n\`;
  if (arduino) arduino.write(cmd);
  else console.log('[SIMULATION] Arduino command:', cmd);
  io.emit('signal_update', signals);
}

// REST API
app.get('/traffic/status', (req, res) => res.json(state));

app.post('/traffic/control', (req, res) => {
  const { signals } = req.body;
  state.signals = { ...state.signals, ...signals };
  sendArduinoCommand(state.signals);
  res.json({ success: true, signals: state.signals });
});

app.post('/violation/log', (req, res) => {
  const v = { id: Date.now(), ...req.body, timestamp: new Date().toISOString() };
  state.violations.unshift(v);
  if (state.violations.length > 50) state.violations.pop();
  io.emit('violation', v);
  res.json({ success: true, violation: v });
});

app.post('/emergency/trigger', (req, res) => {
  const { lane, type } = req.body;
  state.emergency = { active: true, lane, type };
  const signals = { north: 'red', east: 'red', west: 'red' };
  signals[lane] = 'green';
  state.signals = signals;
  sendArduinoCommand(signals);
  io.emit('emergency', state.emergency);
  res.json({ success: true, emergency: state.emergency });
});

app.delete('/emergency/trigger', (req, res) => {
  state.emergency = { active: false, lane: null, type: null };
  io.emit('emergency_cleared', {});
  res.json({ success: true });
});

app.post('/esp32/data', (req, res) => {
  state.esp32Online = true;
  const { sirenDetected } = req.body;
  io.emit('esp32_data', req.body);
  if (sirenDetected && !state.emergency.active) {
    state.emergency = { active: true, lane: 'north', type: 'sound' };
    const signals = { north: 'green', east: 'red', west: 'red' };
    state.signals = signals;
    sendArduinoCommand(signals);
    io.emit('emergency', state.emergency);
  }
  res.json({ success: true, received: req.body });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.emit('state_sync', state);
});

server.listen(3001, () => console.log('Backend running on http://localhost:3001'));`;

const SETUP_STEPS = [
  {
    step: 1,
    title: "Clone / Download Project",
    desc: "Download all project files to your local machine.",
  },
  {
    step: 2,
    title: "Install Backend Dependencies",
    code: "cd backend && npm install",
  },
  {
    step: 3,
    title: "Run Backend Server",
    code: "node server.js",
    desc: "Runs on http://localhost:3001",
  },
  {
    step: 4,
    title: "Install Frontend Dependencies",
    code: "cd frontend && npm install",
  },
  {
    step: 5,
    title: "Run Frontend Dev Server",
    code: "npm run dev",
    desc: "Opens at http://localhost:5173",
  },
  {
    step: 6,
    title: "Upload Arduino Code",
    desc: "Open traffic_controller.ino in Arduino IDE. Select Board: Arduino Uno. Click Upload.",
  },
  {
    step: 7,
    title: "Upload ESP32 Code",
    desc: "Update WiFi credentials in esp32_sensor.ino. Select Board: ESP32 Dev Module. Click Upload.",
  },
  {
    step: 8,
    title: "Hardware Wiring",
    desc: "North LEDs → pins 2/3/4, East → 5/6/7, West → 8/9/10 (R/Y/G order).",
  },
  {
    step: 9,
    title: "Connect Arduino via USB",
    desc: "Update COM port in server.js. Uncomment SerialPort lines.",
  },
  {
    step: 10,
    title: "System Live!",
    desc: "Open http://localhost:5173 — switch to LIVE mode in the dashboard.",
  },
];

type TabId = "arduino" | "esp32" | "nodejs" | "setup";

const TABS: { id: TabId; label: string }[] = [
  { id: "arduino", label: "Arduino .ino" },
  { id: "esp32", label: "ESP32 .ino" },
  { id: "nodejs", label: "Node.js API" },
  { id: "setup", label: "Setup Guide" },
];

export function IoTCodeViewer() {
  const [activeTab, setActiveTab] = useState<TabId>("arduino");

  const codeMap: Record<Exclude<TabId, "setup">, string> = {
    arduino: ARDUINO_CODE,
    esp32: ESP32_CODE,
    nodejs: NODEJS_CODE,
  };

  return (
    <div className="flex flex-col gap-4">
      <h3
        className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase"
        style={{ fontFamily: "Orbitron, sans-serif" }}
      >
        IoT Hardware Reference
      </h3>

      {/* Tab bar */}
      <div
        className="flex gap-1 p-1 rounded-xl"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="flex-1 py-2 px-3 rounded-lg text-[10px] font-bold tracking-widest transition-all duration-200"
            style={{
              fontFamily: "Orbitron, sans-serif",
              color:
                activeTab === tab.id ? "#22d3ee" : "rgba(255,255,255,0.35)",
              background:
                activeTab === tab.id ? "rgba(34,211,238,0.12)" : "transparent",
              border:
                activeTab === tab.id
                  ? "1px solid rgba(34,211,238,0.3)"
                  : "1px solid transparent",
              boxShadow:
                activeTab === tab.id
                  ? "0 0 12px rgba(34,211,238,0.15)"
                  : "none",
            }}
            onClick={() => setActiveTab(tab.id)}
            data-ocid={`iot.${tab.id}.tab`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Code block */}
      {activeTab !== "setup" ? (
        <div
          className="relative overflow-auto rounded-xl p-4"
          style={{
            background: "#0d1117",
            border: "1px solid rgba(255,255,255,0.08)",
            maxHeight: 420,
          }}
        >
          <pre
            style={{
              fontFamily: "JetBrains Mono, 'Courier New', monospace",
              fontSize: 12,
              lineHeight: 1.7,
              color: "#c9d1d9",
              margin: 0,
              whiteSpace: "pre",
            }}
          >
            {codeMap[activeTab]}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SETUP_STEPS.map((s) => (
            <div
              key={s.step}
              className="flex gap-3 p-3 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div
                className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  background: "rgba(34,211,238,0.15)",
                  border: "1px solid rgba(34,211,238,0.4)",
                  fontFamily: "Orbitron, sans-serif",
                  color: "#22d3ee",
                }}
              >
                {s.step}
              </div>
              <div className="flex flex-col gap-1">
                <span
                  className="text-xs font-bold"
                  style={{
                    fontFamily: "Orbitron, sans-serif",
                    color: "rgba(255,255,255,0.8)",
                    letterSpacing: "0.05em",
                  }}
                >
                  {s.title}
                </span>
                {s.code && (
                  <code
                    className="text-[11px] px-2 py-0.5 rounded"
                    style={{
                      fontFamily: "JetBrains Mono, monospace",
                      color: "#22d3ee",
                      background: "rgba(34,211,238,0.08)",
                      border: "1px solid rgba(34,211,238,0.2)",
                    }}
                  >
                    {s.code}
                  </code>
                )}
                {s.desc && (
                  <span
                    className="text-[11px]"
                    style={{
                      fontFamily: "Share Tech Mono, monospace",
                      color: "rgba(255,255,255,0.4)",
                    }}
                  >
                    {s.desc}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
