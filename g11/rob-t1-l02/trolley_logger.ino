// CAPS Revealed · Robotics & Coding Lab 2 · Trolley accelerometer logger
// SVD STEM Institute · Grade 11 · data for the Newton's second law formal practical
//
// Hardware: Arduino Uno (or compatible) + MPU-6050 accelerometer module (GY-521).
// Wiring:   GY-521 VCC -> 5V (the module has its own 3.3 V regulator)
//           GY-521 GND -> GND
//           GY-521 SDA -> A4
//           GY-521 SCL -> A5
// Mounting: x-arrow on the module pointing DOWN the ramp, module flat on the trolley.
// Use:      place the trolley at rest on the friction-compensated ramp, press RESET
//           (the sketch tares for 1 s), then release the trolley. Open the Serial Monitor
//           at 115200 baud, or the Serial Plotter, and copy the lines into Excel.

#include <Wire.h>

const int   MPU = 0x68;          // I2C address of the MPU-6050 (AD0 pin low)
const float LSB_PER_G = 16384.0; // sensitivity in the default ±2 g range
const float G = 9.8;             // m/s^2, the CAPS value
const unsigned long DT_MS = 20;  // 20 ms between samples = 50 samples per second

float offset = 0;                // tare value: removes g sin(theta) and the sensor bias
unsigned long t0;

int16_t readAx() {               // raw x acceleration, registers 0x3B (high) and 0x3C (low)
  Wire.beginTransmission(MPU);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU, 2, true);
  int16_t hi = Wire.read();      // read the bytes in two statements: the order is then guaranteed
  int16_t lo = Wire.read();
  return (hi << 8) | lo;
}

float accel() {                  // acceleration along the track in m/s^2
  return readAx() / LSB_PER_G * G;
}

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Wire.beginTransmission(MPU);   // wake the sensor (it starts in sleep mode)
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission(true);
  delay(100);

  float sum = 0;                 // tare: average 200 readings with the trolley at rest on the ramp
  for (int i = 0; i < 200; i++) {
    sum += accel();
    delay(5);
  }
  offset = sum / 200;

  Serial.println("t_ms,a_ms2");  // CSV header
  t0 = millis();
}

void loop() {
  static unsigned long next = 0;
  unsigned long now = millis();
  if (now >= next) {             // one sample every 20 ms
    next = now + DT_MS;
    Serial.print(now - t0);
    Serial.print(',');
    Serial.println(accel() - offset, 3);
  }
}
