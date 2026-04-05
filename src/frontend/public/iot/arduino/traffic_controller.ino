/*
 * ============================================================
 * AI-Powered Smart Traffic Management System
 * Arduino Uno – Traffic Light Controller
 * ============================================================
 * Receives serial commands from Node.js backend
 * Command Format: "N:G,E:R,W:R\n"
 *   N/E/W = North/East/West
 *   R=Red, Y=Yellow, G=Green
 *
 * Wiring:
 *   North: RED=2, YELLOW=3, GREEN=4
 *   East:  RED=5, YELLOW=6, GREEN=7
 *   West:  RED=8, YELLOW=9, GREEN=10
 * ============================================================
 */

// Pin Definitions – North
#define N_RED    2
#define N_YELLOW 3
#define N_GREEN  4

// Pin Definitions – East
#define E_RED    5
#define E_YELLOW 6
#define E_GREEN  7

// Pin Definitions – West
#define W_RED    8
#define W_YELLOW 9
#define W_GREEN  10

// Status LED (optional – pin 13 built-in)
#define STATUS_LED 13

// Serial baud rate must match backend server.js
#define BAUD_RATE 9600

void setup() {
  Serial.begin(BAUD_RATE);

  // Initialize all LED pins as OUTPUT
  for (int i = 2; i <= 10; i++) {
    pinMode(i, OUTPUT);
    digitalWrite(i, LOW);
  }
  pinMode(STATUS_LED, OUTPUT);

  // Default state: all red (safe default)
  setSignal('N', 'R');
  setSignal('E', 'R');
  setSignal('W', 'R');

  // Indicate ready
  digitalWrite(STATUS_LED, HIGH);
  Serial.println("READY");
}

void loop() {
  // Check for incoming serial command
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd.length() > 0) {
      parseAndExecute(cmd);
      Serial.println("ACK:" + cmd);
    }
  }
}

/**
 * Parse command string like "N:G,E:R,W:R"
 * and apply each direction's signal color
 */
void parseAndExecute(String cmd) {
  int nPos = cmd.indexOf("N:");
  int ePos = cmd.indexOf("E:");
  int wPos = cmd.indexOf("W:");

  if (nPos >= 0 && nPos + 2 < cmd.length()) {
    setSignal('N', cmd.charAt(nPos + 2));
  }
  if (ePos >= 0 && ePos + 2 < cmd.length()) {
    setSignal('E', cmd.charAt(ePos + 2));
  }
  if (wPos >= 0 && wPos + 2 < cmd.length()) {
    setSignal('W', cmd.charAt(wPos + 2));
  }
}

/**
 * Set a traffic light direction to a specific color
 * @param dir  Direction: 'N', 'E', or 'W'
 * @param color Color: 'R' (Red), 'Y' (Yellow), 'G' (Green)
 */
void setSignal(char dir, char color) {
  int rPin, yPin, gPin;

  // Resolve pins based on direction
  switch (dir) {
    case 'N': rPin = N_RED; yPin = N_YELLOW; gPin = N_GREEN; break;
    case 'E': rPin = E_RED; yPin = E_YELLOW; gPin = E_GREEN; break;
    case 'W': rPin = W_RED; yPin = W_YELLOW; gPin = W_GREEN; break;
    default: return; // Unknown direction, skip
  }

  // Turn all off first
  digitalWrite(rPin, LOW);
  digitalWrite(yPin, LOW);
  digitalWrite(gPin, LOW);

  // Turn on the requested color
  switch (color) {
    case 'R': digitalWrite(rPin, HIGH); break;
    case 'Y': digitalWrite(yPin, HIGH); break;
    case 'G': digitalWrite(gPin, HIGH); break;
  }
}
