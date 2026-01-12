# 🔧 Kinetic Hardware

This folder contains the hardware design files and documentation for the Kinetic motion capture wearable device.

## 📸 Hardware Gallery

### Device Overview
![Hardware Overview](Screenshot%202026-01-13%20030526.png)
*Complete Kinetic wearable device showing the assembled form factor*

### Component Layout & Wiring
![Component Layout](Screenshot%202026-01-13%20030657.png)
*ESP32-C3 and MPU6050 sensor wiring configuration*

### Sensor Placement
![Sensor Placement](Screenshot%202026-01-13%20030746.png)
*IMU sensor positioning and orientation within the device*

### Final Assembly
![Final Assembly](Screenshot%202026-01-13%20030822.png)
*Completed wearable device ready for motion capture*

## 📁 Contents

### Design Files
- **`kinetic.step`** - 3D CAD model in STEP format for manufacturing and modification
- **`kinetic.stl`** - 3D printable STL file for prototyping and custom builds
- **`kinetic Drawing v1.pdf`** - Technical drawing with dimensions and specifications

### Documentation Images
- **`Screenshot 2026-01-13 030526.png`** - Hardware overview and assembly
- **`Screenshot 2026-01-13 030657.png`** - Component layout and wiring diagram
- **`Screenshot 2026-01-13 030746.png`** - Sensor placement and orientation
- **`Screenshot 2026-01-13 030822.png`** - Final assembled device

*See the [Hardware Gallery](#-hardware-gallery) section above for visual documentation of each component and assembly step.*

## 🛠️ Hardware Specifications

### Core Components
- **Microcontroller**: ESP32-C3 SuperMini
- **IMU Sensor**: MPU6050 6-axis (accelerometer + gyroscope)
- **Connectivity**: Bluetooth Low Energy (BLE)
- **Power**: 3.3V operation

### Wiring Configuration
```
MPU6050    ESP32-C3 SuperMini
VCC    →   3.3V
GND    →   GND
SDA    →   GPIO 6 (I2C Data)
SCL    →   GPIO 5 (I2C Clock)
```

### Physical Design
- **Form Factor**: Wearable ring/finger device
- **Material**: 3D printable plastic housing
- **Mounting**: Secure finger attachment mechanism
- **Size**: Optimized for comfortable extended wear

## 🏭 Manufacturing

### 3D Printing
1. Use the `kinetic.stl` file for 3D printing
2. Recommended settings:
   - Layer height: 0.2mm
   - Infill: 20-30%
   - Material: PLA or PETG for prototyping
   - Support: May be required depending on design

### Professional Manufacturing
- Use `kinetic.step` file for CNC machining or injection molding
- Refer to `kinetic Drawing v1.pdf` for precise dimensions and tolerances
- Consider biocompatible materials for extended skin contact

## 🔌 Assembly Instructions

1. **Prepare Components**
   - ESP32-C3 SuperMini board
   - MPU6050 IMU sensor module
   - Connecting wires (22-26 AWG recommended)
   - 3D printed housing

2. **Wiring**
   - Solder connections according to wiring diagram
   - Use short, flexible wires to minimize bulk
   - Ensure secure connections for wearable use

3. **Programming**
   - Upload firmware from `../contracts/sketch.ino`
   - Test BLE connectivity before final assembly

4. **Final Assembly**
   - Fit components into 3D printed housing
   - Secure all connections
   - Test fit and comfort on finger

## 📊 Sensor Specifications

### MPU6050 IMU
- **Accelerometer Range**: ±2g, ±4g, ±8g, ±16g (configurable)
- **Gyroscope Range**: ±250°/s, ±500°/s, ±1000°/s, ±2000°/s
- **Sample Rate**: Up to 1kHz
- **Communication**: I2C interface
- **Operating Voltage**: 2.375V - 3.46V

### ESP32-C3 SuperMini
- **CPU**: 32-bit RISC-V single-core processor, up to 160MHz
- **Memory**: 400KB SRAM, 384KB ROM
- **Wireless**: Wi-Fi 802.11 b/g/n + Bluetooth 5 (LE)
- **GPIO**: 22 programmable GPIOs
- **Power**: Ultra-low power consumption

## 🔋 Power Considerations

- **Operating Voltage**: 3.3V
- **Current Consumption**: ~50-100mA during active BLE transmission
- **Battery Life**: Depends on usage pattern and battery capacity
- **Power Management**: ESP32-C3 supports deep sleep modes for extended battery life

## 🧪 Testing & Validation

### Functional Tests
- BLE connectivity and data transmission
- IMU sensor accuracy and calibration
- Power consumption measurement
- Mechanical durability and comfort

### Safety Considerations
- Biocompatible materials for skin contact
- Secure attachment to prevent loss
- No sharp edges or pinch points
- Appropriate size for target users

## 🔧 Troubleshooting

### Common Issues
- **No BLE signal**: Check power connections and firmware upload
- **Inaccurate readings**: Verify MPU6050 wiring and orientation
- **Poor fit**: Adjust 3D model or print settings
- **Connection drops**: Ensure stable power supply and antenna placement

### Debug Tools
- Serial monitor for firmware debugging
- Multimeter for electrical testing
- BLE scanner apps for connectivity testing

## 🚀 Future Improvements

### Hardware Enhancements
- Integrated battery and charging circuit
- Smaller form factor with custom PCB
- Additional sensors (magnetometer, pressure)
- Improved ergonomics and materials

### Software Features
- Over-the-air firmware updates
- Advanced power management
- Multi-device synchronization
- Enhanced sensor fusion algorithms

## 📞 Support

For hardware-related questions:
- Check the main project [README](../README.md) for general setup
- Review the [BLE integration guide](../kineticV1/BLE_README.md)
- Open an issue on GitHub for specific hardware problems

---

**Ready to build your own Kinetic device?** Start with the 3D printable files and follow the assembly guide above.