import React, { useEffect, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  View,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Geolocation from 'react-native-geolocation-service';
import {
  accelerometer,
  setUpdateIntervalForType,
  SensorTypes,
} from 'react-native-sensors';

// Типи для GPS даних
interface LocationData {
  latitude: number;
  longitude: number;
  speed: number | null;
  accuracy: number;
}

// Типи для даних акселерометра
interface AccelerometerData {
  x: number;
  y: number;
  z: number;
  magnitude: number;
}

function App() {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [accelerometerData, setAccelerometerData] =
    useState<AccelerometerData | null>(null);
  const [locationError, setLocationError] = useState<string>('');

  // Запит дозволів для Android та iOS
  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Дозвіл на геолокацію',
            message: 'Додатку потрібен доступ до вашого місцезнаходження',
            buttonPositive: 'OK',
            buttonNegative: 'Скасувати',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          return true;
        } else {
          setLocationError('Дозвіл на геолокацію не надано');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    } else {
      // Для iOS запитуємо дозвіл явно
      try {
        const result = await Geolocation.requestAuthorization('whenInUse');
        if (result === 'granted') {
          return true;
        } else {
          setLocationError('Дозвіл на геолокацію не надано');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
  };

  // Отримання GPS даних
  useEffect(() => {
    let watchId: number | null = null;

    const startLocationTracking = async () => {
      const hasLocationPermission = await requestLocationPermission();

      if (!hasLocationPermission) {
        return;
      }

      watchId = Geolocation.watchPosition(
        position => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            speed: position.coords.speed,
            accuracy: position.coords.accuracy,
          });
          setLocationError('');
        },
        error => {
          console.log('Location error:', error);
          setLocationError(`Помилка GPS: ${error.message}`);
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 0,
          interval: 1000,
          fastestInterval: 500,
        },
      );
    };

    startLocationTracking();

    return () => {
      if (watchId !== null) {
        Geolocation.clearWatch(watchId);
      }
    };
  }, []);

  // Отримання даних акселерометра
  useEffect(() => {
    // Встановлюємо інтервал оновлення (100ms = 10Hz)
    setUpdateIntervalForType(SensorTypes.accelerometer, 100);

    const subscription = accelerometer.subscribe(({ x, y, z }) => {
      // Розраховуємо загальну величину руху (magnitude)
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      setAccelerometerData({
        x: x,
        y: y,
        z: z,
        magnitude: magnitude,
      });
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>📍 Базовий трекер</Text>
        </View>

        <View style={styles.content}>
          {/* GPS секція */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GPS Координати</Text>
            {locationError ? (
              <Text style={styles.errorText}>{locationError}</Text>
            ) : location ? (
              <View style={styles.dataContainer}>
                <Text style={styles.dataText}>
                  Широта: {location.latitude.toFixed(6)}°
                </Text>
                <Text style={styles.dataText}>
                  Довгота: {location.longitude.toFixed(6)}°
                </Text>
                <Text style={styles.dataText}>
                  Швидкість:{' '}
                  {location.speed !== null
                    ? `${(location.speed * 3.6).toFixed(2)} км/год`
                    : 'Н/Д'}
                </Text>
                <Text style={styles.dataText}>
                  Точність: {location.accuracy.toFixed(2)} м
                </Text>
              </View>
            ) : (
              <Text style={styles.loadingText}>Отримання GPS даних...</Text>
            )}
          </View>

          {/* Акселерометр секція */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Акселерометр (Активність руху)
            </Text>
            {accelerometerData ? (
              <View style={styles.dataContainer}>
                <Text style={styles.dataText}>
                  X: {accelerometerData.x.toFixed(3)} m/s²
                </Text>
                <Text style={styles.dataText}>
                  Y: {accelerometerData.y.toFixed(3)} m/s²
                </Text>
                <Text style={styles.dataText}>
                  Z: {accelerometerData.z.toFixed(3)} m/s²
                </Text>
                <Text style={[styles.dataText, styles.magnitudeText]}>
                  Загальна активність: {accelerometerData.magnitude.toFixed(3)}{' '}
                  m/s²
                </Text>
              </View>
            ) : (
              <Text style={styles.loadingText}>
                Отримання даних акселерометра...
              </Text>
            )}
          </View>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4a90e2',
    paddingVertical: 20,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 10,
  },
  dataContainer: {
    gap: 8,
  },
  dataText: {
    fontSize: 16,
    color: '#555',
    marginBottom: 5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  magnitudeText: {
    fontWeight: '600',
    color: '#4a90e2',
    marginTop: 5,
  },
  loadingText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: 14,
    color: '#e74c3c',
  },
});

export default App;
