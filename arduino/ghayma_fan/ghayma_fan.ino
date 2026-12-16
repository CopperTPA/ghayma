// Ghayma fan controller for Arduino Uno
// Wiring: relay S -> pin 7, relay + -> 5V, relay - -> GND
// No libraries needed.
//
// Commands over USB serial (9600 baud), one character each:
//   '1' = fan on, '0' = fan off
// The laptop bridge sends one every second. If nothing arrives for 10 s the fan
// is switched off by the Uno itself (failsafe).
// Every 2 s the Uno reports what the relay is doing: "F,1" (on) or "F,0" (off).

const int RELAY_PIN = 7;
const int ON_LEVEL = HIGH;                 // use LOW if your relay board switches on with LOW
const unsigned long FAILSAFE_MS = 10000;

unsigned long lastCmd = 0, lastReport = 0;
bool fanOn = false;

void setFan(bool on) {
  fanOn = on;
  digitalWrite(RELAY_PIN, on ? ON_LEVEL : (ON_LEVEL == HIGH ? LOW : HIGH));
}

void setup() {
  pinMode(RELAY_PIN, OUTPUT);
  setFan(false);
  Serial.begin(9600);
}

void loop() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '1') { setFan(true);  lastCmd = millis(); }
    else if (c == '0') { setFan(false); lastCmd = millis(); }
  }

  if (fanOn && millis() - lastCmd > FAILSAFE_MS) setFan(false);

  if (millis() - lastReport >= 2000) {
    lastReport = millis();
    Serial.print("F,"); Serial.println(fanOn ? 1 : 0);
  }
}
