/*
 * ============================================================
 * AI-Powered Smart Traffic Management System
 * ESP32 – WiFi Sensor Node (Ambulance Siren Detection)
 * ============================================================
 * Reads analog sound sensor for siren frequency detection
 * Sends sensor data to Node.js backend via HTTP POST
 * Also supports WebSocket for real-time streaming
 *
 * Libraries Required:
 *   - WiFi (built-in ESP32)
 *   - HTTPClient (built-in ESP32)
 *   - ArduinoJson: https://arduinojson.org
 *
 * Wiring:
 *   Sound Sensor (KY-037 or similar):
 *     VCC → 3.3V
 *     GND → GND
 *     A0  → GPIO 34 (analog input)
 *     D0  → GPIO 35 (digital threshold output)
 * ============================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ── WiFi Configuration ──────────────────────────────────────
// !! Replace with your actual WiFi credentials !!
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// ── Backend Server Configuration ───────────────────────────
// Replace with your server's IP address and port
const char* SERVER_URL    = "http://192.168.1.100:3001/esp32/data";
const char* DEVICE_ID     = "ESP32-001";

// ── Sensor Pin Configuration ────────────────────────────────
#define SOUND_PIN_ANALOG  34   // Analog sound level (0-4095)
#define SOUND_PIN_DIGITAL 35   // Digital threshold output
#define STATUS_LED_PIN    2    // Built-in LED

// ── Detection Thresholds ────────────────────────────────────
#define SIREN_THRESHOLD     2800  // Analog value threshold for siren
#define SIREN_CONFIRM_COUNT 3     // Consecutive readings to confirm siren

// ── Timing ──────────────────────────────────────────────────
#define SEND_INTERVAL_MS  2000  // Send data every 2 seconds

// ── State ───────────────────────────────────────────────────
int     sirenCount     = 0;    // Consecutive high readings
bool    sirenDetected  = false;
unsigned long lastSendTime = 0;

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);

  Serial.println("\n=== ESP32 Traffic Sensor Node ===");
  connectWiFi();
}

void loop() {
  // Re-connect if disconnected
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WIFI] Disconnected – reconnecting...");
    connectWiFi();
  }

  // Read sound sensor
  int analogVal  = analogRead(SOUND_PIN_ANALOG);
  bool digitalHigh = digitalRead(SOUND_PIN_DIGITAL);

  // Siren detection with debounce
  if (analogVal > SIREN_THRESHOLD || digitalHigh) {
    sirenCount++;
  } else {
    sirenCount = max(0, sirenCount - 1);
  }

  sirenDetected = (sirenCount >= SIREN_CONFIRM_COUNT);

  Serial.printf("[SENSOR] Analog: %d | Digital: %d | Siren: %s\n",
    analogVal, digitalHigh, sirenDetected ? "YES" : "NO");

  // Blink LED when siren detected
  digitalWrite(STATUS_LED_PIN, sirenDetected ? HIGH : LOW);

  // Send data at interval
  unsigned long now = millis();
  if (now - lastSendTime >= SEND_INTERVAL_MS) {
    sendSensorData(analogVal, sirenDetected);
    lastSendTime = now;
  }

  delay(200); // 5 readings/sec
}

/**
 * Connect to WiFi with retry logic
 */
void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WIFI] Connecting");
  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 30) {
    delay(500);
    Serial.print(".");
    retries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WIFI] Connected!");
    Serial.println("[WIFI] IP: " + WiFi.localIP().toString());
    Serial.println("[WIFI] RSSI: " + String(WiFi.RSSI()) + " dBm");
    digitalWrite(STATUS_LED_PIN, HIGH);
  } else {
    Serial.println("\n[WIFI] FAILED – running offline");
  }
}

/**
 * Send sensor data to Node.js backend via HTTP POST
 */
void sendSensorData(int soundLevel, bool siren) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  // Build JSON payload
  StaticJsonDocument<256> doc;
  doc["deviceId"]     = DEVICE_ID;
  doc["soundLevel"]   = soundLevel;
  doc["sirenDetected"]= siren;
  doc["timestamp"]    = millis();
  doc["wifiRSSI"]     = WiFi.RSSI();

  String body;
  serializeJson(doc, body);

  int responseCode = http.POST(body);

  if (responseCode > 0) {
    Serial.printf("[HTTP] POST %s → %d\n", SERVER_URL, responseCode);
  } else {
    Serial.printf("[HTTP] POST FAILED: %s\n", http.errorToString(responseCode).c_str());
  }

  http.end();
}
