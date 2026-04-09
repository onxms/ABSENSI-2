import * as Device from 'expo-device';
import * as Application from 'expo-application';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

export const useSecurity = () => {
  const getDeviceId = async () => {
    if (Platform.OS === 'android') {
      return Application.getAndroidId();
    } else {
      return await Application.getIosIdForVendorAsync();
    }
  };

  const getLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return { success: false, error: 'Izin lokasi ditolak' };
      }

      let location = await Location.getCurrentPositionAsync({});
      return { 
        success: true, 
        coords: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        }
      };
    } catch (error) {
      return { success: false, error: 'Gagal mengambil lokasi GPS' };
    }
  };

  const authenticateWithBiometrics = async (reason = 'Verifikasi keaslian Anda') => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        return { success: false, error: 'Biometric tidak tersedia atau belum didaftarkan.' };
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: reason,
        fallbackLabel: 'Gunakan passcode',
        disableDeviceFallback: false,
        cancelLabel: 'Batal',
      });

      return { success: result.success, error: result.success ? undefined : 'Gagal verifikasi biometric.' };
    } catch (error) {
      return { success: false, error: 'Terjadi kesalahan sistem biometric.' };
    }
  };

  // Mock embedding generator (128-d vector)
  // Improved mock embedding generator (stable for the same device/user)
  const generateFaceEmbedding = async (photoUri: string): Promise<number[]> => {
    // In a real app, this would use a TFLite model or API.
    // For this demonstration, we use a hash and device info to remain stable.
    const id = await getDeviceId() || 'unknown';
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = (hash << 5) - hash + id.charCodeAt(i);
        hash |= 0;
    }
    
    // Add minor variation based on quantized photo length
    const jitter = Math.floor(photoUri.length / 5000); 

    const embedding = Array.from({ length: 128 }, (_, i) => {
       return Math.sin(hash + jitter + i);
    });
    return embedding;
  };

  return {
    getDeviceId,
    getLocation,
    authenticateWithBiometrics,
    generateFaceEmbedding,
    deviceName: Device.deviceName,
    deviceModel: Device.modelName,
  };
};
