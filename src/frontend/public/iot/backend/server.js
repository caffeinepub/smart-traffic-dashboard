/**
 * ============================================================
 * AI-Powered Smart Traffic Management System
 * Node.js + Express + Socket.IO Backend Server
 * ============================================================
 *
 * Prerequisites:
 *   npm install express socket.io serialport cors
 *
 * Optional (hardware serial to Arduino):
 *   npm install serialport
 *   Update ARDUINO_PORT below with your COM/tty port
 *
 * Endpoints:
 *   GET  /traffic/status        → Current system state
 *   POST /traffic/control       → Set signal colors
 *   POST /violation/log         → Log a violation
 *   POST /emergency/trigger     → Activate emergency mode
 *   DELETE /emergency/trigger   → Clear emergency mode
 *   POST /esp32/data            → Receive ESP32 sensor data
 *
 * WebSocket events emitted:
 *   signal_update   → { north, east, west } signal colors
 *   violation       → new violation object
 *   emergency       → emergency state
 *   emergency_cleared
 *   esp32_data      → raw sensor data from ESP32
 *   state_sync      → full state on connect
 * ============================================================
 */

const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const cors    = require('cors');

// Uncomment for hardware Arduino:
// const { SerialPort } = require('serialport');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'DELETE'] }
});

app.use(cors());
app.use(express.json());

// ── Configuration ───────────────────────────────────────────
const PORT          = process.env.PORT || 3001;
const ARDUINO_PORT  = process.env.ARDUINO_PORT || 'COM3'; // Windows: 'COM3', Linux: '/dev/ttyUSB0'
const BAUD_RATE     = 9600;

// ── Arduino Serial Setup ────────────────────────────────────
let arduino = null;
try {
  // Uncomment to enable real Arduino hardware:
  // arduino = new SerialPort({ path: ARDUINO_PORT, baudRate: BAUD_RATE });
  // arduino.on('open',  () => console.log(`[ARDUINO] Connected on ${ARDUINO_PORT}`));
  // arduino.on('error', (err) => console.error('[ARDUINO] Error:', err.message));
  // arduino.on('data',  (data) => console.log('[ARDUINO] →', data.toString()));
  console.log('[ARDUINO] Simulation mode (no hardware connected)');
} catch (err) {
  console.warn('[ARDUINO] Could not open serial port:', err.message);
}

// ── Global State ─────────────────────────────────────────────
let state = {
  signals: {
    north: 'green',
    east:  'red',
    west:  'red',
  },
  emergency: {
    active: false,
    lane:   null,
    type:   null,    // 'camera' | 'sound' | 'both'
  },
  density: {
    north: 'medium',
    east:  'low',
    west:  'high',
  },
  violations: [],
  esp32Online:  false,
  arduinoOnline: !!arduino,
  lastUpdated:  new Date().toISOString(),
};

// Stats counters
let stats = {
  violationsToday:  0,
  emergenciesToday: 0,
  startTime:        Date.now(),
};

// ── Helper: Send command to Arduino ─────────────────────────
function sendArduinoCommand(signals) {
  const cmd = [
    `N:${signals.north[0].toUpperCase()}`,
    `E:${signals.east[0].toUpperCase()}`,
    `W:${signals.west[0].toUpperCase()}`,
  ].join(',') + '\n';

  if (arduino && arduino.isOpen) {
    arduino.write(cmd, (err) => {
      if (err) console.error('[ARDUINO] Write error:', err);
    });
  } else {
    // Simulation fallback
    console.log('[SIMULATION] Arduino command:', cmd.trim());
  }

  // Broadcast to all connected WebSocket clients
  io.emit('signal_update', signals);
  state.lastUpdated = new Date().toISOString();
}

// ── REST: GET /traffic/status ────────────────────────────────
app.get('/traffic/status', (req, res) => {
  res.json({
    ...state,
    uptime: Math.floor((Date.now() - stats.startTime) / 1000),
    stats,
  });
});

// ── REST: POST /traffic/control ──────────────────────────────
app.post('/traffic/control', (req, res) => {
  const { signals } = req.body;
  if (!signals) return res.status(400).json({ error: 'Missing signals' });

  // Validate values
  const valid = ['red', 'yellow', 'green'];
  for (const [dir, color] of Object.entries(signals)) {
    if (!valid.includes(color)) {
      return res.status(400).json({ error: `Invalid color '${color}' for '${dir}'` });
    }
  }

  state.signals = { ...state.signals, ...signals };
  sendArduinoCommand(state.signals);
  console.log('[TRAFFIC] Signals updated:', state.signals);
  res.json({ success: true, signals: state.signals });
});

// ── REST: POST /violation/log ─────────────────────────────────
app.post('/violation/log', (req, res) => {
  const { direction, plate, type } = req.body;
  if (!direction || !type) {
    return res.status(400).json({ error: 'Missing direction or type' });
  }

  const violation = {
    id:        Date.now().toString(),
    timestamp: new Date().toISOString(),
    direction: direction.toUpperCase(),
    plate:     plate || generatePlate(),
    type:      type.toUpperCase(),  // 'SIGNAL_JUMP' | 'WRONG_DIRECTION'
    status:    'PENDING',
  };

  state.violations.unshift(violation);
  if (state.violations.length > 100) state.violations.pop();
  stats.violationsToday++;

  io.emit('violation', violation);
  console.log('[VIOLATION]', violation.type, 'at', violation.direction, '–', violation.plate);
  res.json({ success: true, violation });
});

// ── REST: POST /emergency/trigger ────────────────────────────
app.post('/emergency/trigger', (req, res) => {
  const { lane, type } = req.body;
  if (!lane) return res.status(400).json({ error: 'Missing lane' });

  state.emergency = { active: true, lane, type: type || 'camera' };

  // Set priority lane to green, others red
  const signals = { north: 'red', east: 'red', west: 'red' };
  signals[lane.toLowerCase()] = 'green';
  state.signals = signals;

  sendArduinoCommand(state.signals);
  stats.emergenciesToday++;

  io.emit('emergency', state.emergency);
  console.log(`[EMERGENCY] Activated – Lane: ${lane}, Type: ${type}`);
  res.json({ success: true, emergency: state.emergency, signals: state.signals });
});

// ── REST: DELETE /emergency/trigger ──────────────────────────
app.delete('/emergency/trigger', (req, res) => {
  state.emergency = { active: false, lane: null, type: null };
  io.emit('emergency_cleared', {});
  console.log('[EMERGENCY] Cleared');
  res.json({ success: true });
});

// ── REST: POST /esp32/data ────────────────────────────────────
app.post('/esp32/data', (req, res) => {
  const { sirenDetected, soundLevel, deviceId } = req.body;

  state.esp32Online = true;
  io.emit('esp32_data', { ...req.body, receivedAt: new Date().toISOString() });

  console.log(`[ESP32] ${deviceId} – Sound: ${soundLevel}, Siren: ${sirenDetected}`);

  // Auto-trigger emergency if siren detected and not already active
  if (sirenDetected && !state.emergency.active) {
    state.emergency = { active: true, lane: 'north', type: 'sound' };
    const signals = { north: 'green', east: 'red', west: 'red' };
    state.signals = signals;
    sendArduinoCommand(signals);
    io.emit('emergency', state.emergency);
    console.log('[EMERGENCY] Auto-triggered by ESP32 siren detection');
  }

  res.json({ success: true, received: req.body });
});

// ── WebSocket ─────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('[SOCKET] Client connected:', socket.id);

  // Send full state on connect
  socket.emit('state_sync', {
    ...state,
    uptime: Math.floor((Date.now() - stats.startTime) / 1000),
    stats,
  });

  socket.on('disconnect', () => {
    console.log('[SOCKET] Client disconnected:', socket.id);
  });
});

// ── ESP32 Heartbeat (mark offline if no data for 10s) ────────
let esp32Timer = null;
function resetEsp32Timer() {
  clearTimeout(esp32Timer);
  esp32Timer = setTimeout(() => {
    if (state.esp32Online) {
      state.esp32Online = false;
      io.emit('esp32_offline', {});
      console.log('[ESP32] Marked OFFLINE – no data received');
    }
  }, 10000);
}

// ── Helper ────────────────────────────────────────────────────
function generatePlate() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const L = () => letters[Math.floor(Math.random() * letters.length)];
  const N = () => Math.floor(Math.random() * 10);
  return `${L()}${L()}-${N()}${N()}${N()}${N()}-${L()}${L()}`;
}

// ── Start Server ──────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════╗`);
  console.log(`║  Smart Traffic Backend  –  PORT ${PORT}     ║`);
  console.log(`╚══════════════════════════════════════════╝`);
  console.log(`API:  http://localhost:${PORT}/traffic/status`);
  console.log(`WS:   ws://localhost:${PORT}`);
  console.log(`Mode: ${arduino ? 'HARDWARE' : 'SIMULATION'}\n`);
});
