// Enable USB CDC Serial on ESP32-C3
#define USB_CDC_ON_BOOT 1

#include <WiFi.h>
#include <ArduinoOTA.h>

#include <Wire.h>
#include <MPU6050.h>

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

/* ================== WIFI CONFIG ================== */
const char* ssid     = "YOUR_SSID";
const char* password = "YOUR_PASSWORD";
/* ================================================ */

MPU6050 mpu;

// BLE UUIDs
#define SERVICE_UUID        "12345678-1234-1234-1234-1234567890ab"
#define CHARACTERISTIC_UUID "abcd1234-5678-90ab-cdef-1234567890ab"

BLECharacteristic *pCharacteristic;
bool deviceConnected = false;

/* ================= BLE CALLBACK ================= */
class MyServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer *server) {
    deviceConnected = true;
    Serial.println("BLE Connected!");
  }
  void onDisconnect(BLEServer *server) {
    deviceConnected = false;
    Serial.println("BLE Disconnected!");
  }
};
/* ================================================ */

void setup() {
  Serial.begin(115200);
  delay(1500);
  Serial.println("ESP32-C3 BLE + MPU6050 + OTA STARTING...");

  /* ================= WIFI ================= */
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());

  /* ================= OTA ================= */
  ArduinoOTA.setHostname("ESP32C3-MPU-OTA");

  ArduinoOTA.onStart([]() {
    Serial.println("OTA Update Start");
  });

  ArduinoOTA.onEnd([]() {
    Serial.println("\nOTA Update End");
  });

  ArduinoOTA.onProgress([](unsigned int progress, unsigned int total) {
    Serial.printf("OTA Progress: %u%%\r", (progress * 100) / total);
  });

  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("OTA Error[%u]\n", error);
  });

  ArduinoOTA.begin();
  Serial.println("OTA Ready");

  /* ================= I2C ================= */
  Wire.begin(6, 5);  // SDA = 6, SCL = 5 (ESP32-C3 SuperMini)
  Serial.println("I2C initialized");

  mpu.initialize();
  delay(200);

  if (mpu.testConnection()) {
    Serial.println("MPU6050 Connected Successfully!");
  } else {
    Serial.println("ERROR: MPU6050 NOT detected!");
  }

  /* ================= BLE ================= */
  BLEDevice::init("ESP32C3_MPU6050");
  BLEServer *server = BLEDevice::createServer();
  server->setCallbacks(new MyServerCallbacks());

  BLEService *service = server->createService(SERVICE_UUID);

  pCharacteristic = service->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_NOTIFY
                    );

  pCharacteristic->addDescriptor(new BLE2902());
  service->start();

  server->getAdvertising()->start();
  Serial.println("BLE Advertising Started!");
}

void loop() {
  ArduinoOTA.handle();   // 🔴 REQUIRED FOR OTA

  int16_t ax, ay, az;
  int16_t gx, gy, gz;

  mpu.getMotion6(&ax, &ay, &az, &gx, &gy, &gz);

  Serial.print("ACC: ");
  Serial.print(ax); Serial.print(",");
  Serial.print(ay); Serial.print(",");
  Serial.print(az);
  Serial.print(" | GYRO: ");
  Serial.print(gx); Serial.print(",");
  Serial.print(gy); Serial.print(",");
  Serial.println(gz);

  if (deviceConnected) {
    char buffer[64];
    sprintf(buffer, "%d,%d,%d,%d,%d,%d\n",
            ax, ay, az, gx, gy, gz);

    pCharacteristic->setValue(buffer);
    pCharacteristic->notify();

    Serial.print("BLE SENT: ");
    Serial.println(buffer);
  }

  delay(150);   // Safe delay (OTA still works)
}