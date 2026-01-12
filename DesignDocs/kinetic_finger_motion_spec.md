r# Kinetic Finger Motion Dataset --- Data Collection & Metadata Specification (v1.1)

**Scope:** Finger-mounted IMU data capture only, using a wearable ring
device with ESP32‑C3 + MPU6050 sensor.

------------------------------------------------------------------------

## 1. Purpose & Intent

Kinetic aims to create the world's cleanest, ethically sourced
**finger-motion dataset for AI**, using standardized hardware,
controlled mounting, consistent metadata, and provable contributor
attribution.

This dataset supports:

-   gesture-controlled interfaces
-   XR/VR interaction models
-   fine‑motor analytics
-   robotic tele‑operation
-   rehabilitation
-   music/art tech

------------------------------------------------------------------------

## 2. System Components

### 2.1 Hardware Options

#### Option A: Wearable Ring (Primary)
-   ESP32‑C3
-   MPU6050 (Accel + Gyro)
-   BLE link

#### Option B: Phone IMU (Alternative)
-   Built-in accelerometer & gyroscope
-   Direct sensor access via Expo APIs
-   No additional hardware required

### 2.2 Mobile App

-   IMU streaming & visualization (both hardware and phone)
-   Wallet authentication (Privy)
-   Session metadata collection
-   Recording source selection

### 2.3 Cloud (Phase‑2)

-   secure ingestion
-   dataset indexing

------------------------------------------------------------------------

## 3. Core Data Model

**Entities**

  Entity    Description
  --------- ----------------------------------
  User      Wallet‑authenticated contributor
  Session   One continuous recording event
  Frame     One IMU sample

**Session = Metadata + Frames**

------------------------------------------------------------------------

## 4. Required Session Metadata (Finger‑Only)

### 4.1 Identity

  Field         Type     Source         Purpose
  ------------- -------- -------------- ------------------
  session_id    UUID     app            unique reference
  user_wallet   string   Privy          attribution
  device_id     string   firmware/app   traceability
  app_version   string   app            reproducibility
  data_source   string   app            'ring' or 'phone'

------------------------------------------------------------------------

### 4.2 Timing

  Field              Type            Description
  ------------------ --------------- -------------------------
  start_time         ISO timestamp   when session starts
  end_time           ISO timestamp   when session ends
  sampling_rate_hz   number          measured/estimated rate

**Target:** 100 Hz preferred

------------------------------------------------------------------------

### 4.3 Finger Placement

#### Hand

    left
    right

#### Finger

    thumb
    index
    middle
    ring
    pinky

#### Mount Position (optional)

    proximal
    middle
    distal
    unknown

------------------------------------------------------------------------

### 4.4 Session Intent

    gesture
    exercise
    free‑motion
    other

------------------------------------------------------------------------

### 4.5 Consent

  Field            Type
  ---------------- ---------
  user_consented   boolean
  license          string
  revocable        true

------------------------------------------------------------------------

## 5. IMU Frame Schema (Required)

  Field          Type     Meaning
  -------------- -------- ------------------------
  timestamp_ms   number   ms since session start
  ax             float    accel‑x
  ay             float    accel‑y
  az             float    accel‑z
  gx             float    gyro‑x
  gy             float    gyro‑y
  gz             float    gyro‑z

Units must remain consistent.

------------------------------------------------------------------------

## 6. Premium Optional Metadata

### 6.1 Dominance

    left
    right
    unknown

### 6.2 Experience Level

    beginner
    intermediate
    expert

### 6.3 Tags & Notes

Free‑form context labels

### 6.4 Signal Quality (auto)

-   dropped_packets
-   snr
-   static_calibration_ok
-   avg_accel_magnitude

------------------------------------------------------------------------

## 7. Data Collection Protocol

### Step 1 --- Setup

1.  Login (wallet)
2.  **Choose data source: Ring or Phone**
3.  Select hand + finger
4.  If Ring: Confirm BLE connection
5.  If Phone: Grant motion sensor permissions

### Step 2 --- Calibration

Hold still for **3 seconds**

### Step 3 --- Recording

Perform natural movement

### Step 4 --- Save

Store metadata + frames

Optional: - tags - notes

------------------------------------------------------------------------

## 8. Quality Standards

  Requirement          Target
  -------------------- ------------------------
  Sampling frequency   ≥ 50 Hz (100 Hz ideal)
  Packet loss          \< 3%
  Session length       ≥ 2 seconds

------------------------------------------------------------------------

## 9. Privacy & Ethics

-   pseudonymous wallet identity
-   explicit consent
-   revocation allowed
-   no biometric identity stored

------------------------------------------------------------------------

## 10. Example JSON

``` json
{
  "session_id": "sess-001",
  "user_wallet": "0xabc123",
  "device_id": "esp32c3-ring-01",
  "app_version": "1.1.0",
  "data_source": "ring",
  "start_time": "2025-12-26T04:10:00Z",
  "end_time": "2025-12-26T04:10:10Z",
  "sampling_rate_hz": 100,
  "hand": "right",
  "finger": "index",
  "mount_position": "distal",
  "activity_type": "gesture",
  "dominant_hand": "right",
  "user_consented": true,
  "frames": [
    { "timestamp_ms": 0, "ax": 0.1, "ay": 0.2, "az": 9.7, "gx": 0, "gy": 1, "gz": 2 }
  ]
}
```

### Phone IMU Example

``` json
{
  "session_id": "sess-002",
  "user_wallet": "0xabc123",
  "device_id": "iphone-15-pro",
  "app_version": "1.1.0",
  "data_source": "phone",
  "start_time": "2025-12-26T04:15:00Z",
  "end_time": "2025-12-26T04:15:08Z",
  "sampling_rate_hz": 60,
  "hand": "right",
  "finger": "index",
  "activity_type": "swipe",
  "user_consented": true,
  "frames": [
    { "timestamp_ms": 0, "ax": 0.2, "ay": 0.3, "az": 9.8, "gx": 0.1, "gy": 0.2, "gz": 0.1 }
  ]
}
```

------------------------------------------------------------------------

## 11. Versioning

**Protocol Version:** FM‑1.0 (Finger Motion)

Future versions may include multi‑finger and hand‑level capture.

------------------------------------------------------------------------

## 12. Summary

This specification defines a **focused, finger‑only motion dataset
standard** that is:

-   ML‑ready
-   reproducible
-   ethically sourced
-   privacy‑respecting
-   contributor‑owned

Kinetic enables the first **finger‑motion AI dataset network** powered
by wearable hardware and wallet‑based identity.

------------------------------------------------------------------------

© Kinetic --- Motion Intelligence Platform
