import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface FaceVerificationProps {
  isVisible: boolean;
  onClose: () => void;
  onVerified: (photoUri: string) => void;
}

export const FaceVerification = ({ isVisible, onClose, onVerified }: FaceVerificationProps) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [countdownActive, setCountdownActive] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (isVisible && !permission?.granted) {
      requestPermission();
    }
    // Reset state when modal opens
    if (isVisible) {
      setIsReady(false);
      setCountdown(3);
      setCountdownActive(false);
    }
  }, [isVisible]);

  // Auto countdown when camera is ready
  useEffect(() => {
    if (!countdownActive) return;
    if (countdown <= 0) {
      takePicture();
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, countdownActive]);

  const handleCameraReady = () => {
    setIsReady(true);
  };

  const startCapture = () => {
    setCountdown(3);
    setCountdownActive(true);
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;
    setIsCapturing(true);
    setCountdownActive(false);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: true,
      });
      if (photo?.base64) {
        onVerified(`data:image/jpeg;base64,${photo.base64}`);
      } else if (photo?.uri) {
        onVerified(photo.uri); // fallback
      }
    } catch (e) {
      console.error('Capture failed', e);
    } finally {
      setIsCapturing(false);
    }
  };

  if (!permission) return null;

  return (
    <Modal visible={isVisible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {!permission.granted ? (
          <View style={styles.permissionView}>
            <Text style={styles.permissionTitle}>Akses Kamera Diperlukan</Text>
            <Text style={styles.permissionText}>
              Kamera diperlukan untuk verifikasi wajah saat presensi.
            </Text>
            <TouchableOpacity onPress={requestPermission} style={styles.grantBtn}>
              <Text style={styles.grantBtnText}>Izinkan Kamera</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtnAlt}>
              <Text style={styles.cancelBtnAltText}>Kembali</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="front"
            onCameraReady={handleCameraReady}
          >
            <View style={styles.overlay}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.headerTitle}>VERIFIKASI WAJAH</Text>
                <Text style={styles.headerSub}>Posisikan wajah di dalam bingkai</Text>
              </View>

              {/* Face guide oval */}
              <View style={[styles.faceGuide, isReady ? styles.faceGuideReady : null]}>
                {countdownActive && countdown > 0 && (
                  <Text style={styles.countdownText}>{countdown}</Text>
                )}
                {isCapturing && (
                  <ActivityIndicator color="white" size="large" />
                )}
              </View>

              {/* Bottom controls */}
              <View style={styles.controls}>
                <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
                  <Text style={styles.btnText}>Batal</Text>
                </TouchableOpacity>

                {isReady && !countdownActive && !isCapturing && (
                  <TouchableOpacity onPress={startCapture} style={styles.captureBtn}>
                    <Text style={styles.captureBtnText}>AMBIL FOTO</Text>
                  </TouchableOpacity>
                )}

                {!isReady && (
                  <View style={styles.loadingBtn}>
                    <ActivityIndicator color="white" size="small" />
                    <Text style={styles.btnText}>Memuat Kamera...</Text>
                  </View>
                )}
              </View>
            </View>
          </CameraView>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  header: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 30,
    paddingVertical: 16,
    borderRadius: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  faceGuide: {
    width: 260,
    height: 340,
    borderWidth: 3,
    borderRadius: 130,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuideReady: {
    borderColor: '#4ade80',
    borderStyle: 'solid',
  },
  countdownText: {
    color: '#fff',
    fontSize: 72,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  controls: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  cancelBtn: {
    paddingHorizontal: 28,
    paddingVertical: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24,
  },
  btnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
  captureBtn: {
    paddingHorizontal: 40,
    paddingVertical: 18,
    backgroundColor: '#0040a1',
    borderRadius: 24,
    minWidth: 180,
    alignItems: 'center',
    shadowColor: '#0040a1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  captureBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 2,
  },
  loadingBtn: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 28,
    paddingVertical: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 24,
    alignItems: 'center',
  },
  // Permission screen styles
  permissionView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#0e1d2a',
  },
  permissionTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  grantBtn: {
    backgroundColor: '#0040a1',
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 24,
    marginBottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  grantBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
  cancelBtnAlt: {
    paddingHorizontal: 40,
    paddingVertical: 14,
  },
  cancelBtnAltText: {
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    fontSize: 14,
  },
});
