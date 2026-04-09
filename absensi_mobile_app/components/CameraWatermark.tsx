import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, ActivityIndicator, Image, Platform, useWindowDimensions, TextInput, KeyboardAvoidingView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as ScreenOrientation from 'expo-screen-orientation';
import MapView, { Marker } from 'react-native-maps';
import ViewShot from 'react-native-view-shot';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { format } from 'date-fns';

interface CameraWatermarkProps {
  isVisible: boolean;
  onClose: () => void;
  onCapture: (photoUri: string) => void;
}

export const CameraWatermark = ({ isVisible, onClose, onCapture }: CameraWatermarkProps) => {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [permission, requestPermission] = useCameraPermissions();
  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [tempPhotoUri, setTempPhotoUri] = useState<string | null>(null);
  const [location, setLocation] = useState<any>(null);
  const [heading, setHeading] = useState<number>(0);
  const [customLocation, setCustomLocation] = useState<string>('');
  const [isSettingOpen, setIsSettingOpen] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const viewShotRef = useRef<any>(null);

  useEffect(() => {
    if (isVisible && !permission?.granted) {
      requestPermission();
    }
    
    let headingSubscription: any;
    
    if (isVisible) {
      setTempPhotoUri(null);
      setIsReady(false);
      
      // Force orientation to allow all rotations regardless of OS lock
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL);

      (async () => {
         let { status } = await Location.requestForegroundPermissionsAsync();
         if (status === 'granted') {
           const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
           setLocation(loc);
           
           const address = await Location.reverseGeocodeAsync({
             latitude: loc.coords.latitude,
             longitude: loc.coords.longitude
           });
           
           if (address.length > 0) {
              const item = address[0];
              setLocation((prev: any) => ({
                ...prev,
                address: [item.street, item.city, item.region].filter(Boolean).join(', ') || item.name
              }));
           }

           headingSubscription = await Location.watchHeadingAsync((h) => {
             setHeading(h.trueHeading);
           });
         }
      })();
    }

    return () => {
      if (headingSubscription) headingSubscription.remove();
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    };
  }, [isVisible]);

  const handleCameraReady = () => {
    setIsReady(true);
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;
    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.9,
        base64: false,
      });
      if (photo?.uri) {
        setTempPhotoUri(photo.uri);
      }
    } catch (e) {
      console.error('Capture failed', e);
    } finally {
      setIsCapturing(false);
    }
  };

  const confirmCapture = async () => {
    if (!viewShotRef.current) return;
    setIsCapturing(true);
    try {
      // 4K Resolution based on orientation
      const finalWidth = isLandscape ? 3264 : 1836;
      const finalHeight = isLandscape ? 1836 : 3264;
      
      const uri = await viewShotRef.current.capture({
        width: finalWidth,
        height: finalHeight,
        quality: 1.0,
        result: 'tmpfile'
      });
      onCapture(uri);
      setTempPhotoUri(null);
    } catch (e) {
      console.error('Final capture failed', e);
    } finally {
      setIsCapturing(false);
    }
  };

  const getHeadingDirection = (deg: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
  };

  const timestamp = format(new Date(), 'd MMM yyyy HH:mm:ss');

  const renderWatermarkContent = () => (
    <View style={styles.watermarkContainer}>
      <Text style={styles.watermarkTextMain}>{timestamp}</Text>
      <Text style={styles.watermarkTextMain}>
        {location?.coords?.latitude?.toFixed(6)}S {location?.coords?.longitude?.toFixed(6)}E
      </Text>
      <Text style={styles.watermarkTextMain}>{Math.round(heading)}° {getHeadingDirection(heading)}</Text>
      <Text style={styles.watermarkTextMain}>{location?.address || 'Detecting Location...'}</Text>
      <Text style={styles.watermarkTextMain}>Altitude: {location?.coords?.altitude?.toFixed(1) || '0.0'}msnm</Text>
      {customLocation ? <Text style={styles.watermarkTextCustom}>{customLocation}</Text> : null}
    </View>
  );

  const renderMapSnippet = () => (
    location?.coords && (
      <View style={styles.topRightContainer}>
        <MapView
          pointerEvents="none"
          style={styles.mapSnippet}
          initialRegion={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.005,
            longitudeDelta: 0.005,
          }}
        >
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
          />
        </MapView>
      </View>
    )
  );

  const renderCompass = () => (
    <View style={styles.compassContainer}>
      <View style={[styles.compassCircle, { transform: [{ rotate: `${-heading}deg` }] }]}>
        <Text style={[styles.compassText, { top: -8, transform: [{ rotate: '0deg' }] }]}>N</Text>
        <Text style={[styles.compassText, { right: -8, transform: [{ rotate: '90deg' }] }]}>E</Text>
        <Text style={[styles.compassText, { bottom: -8, transform: [{ rotate: '180deg' }] }]}>S</Text>
        <Text style={[styles.compassText, { left: -8, transform: [{ rotate: '270deg' }] }]}>W</Text>
        <View style={styles.compassNeedle} />
      </View>
    </View>
  );

  if (!permission) return null;

  return (
    <Modal 
      visible={isVisible} 
      animationType="slide" 
      transparent={false} 
      supportedOrientations={['portrait', 'portrait-upside-down', 'landscape', 'landscape-left', 'landscape-right']}
    >
      <View style={styles.container}>
        {!permission.granted ? (
          <View style={styles.permissionView}>
            <Text style={styles.permissionTitle}>Akses Kamera Diperlukan</Text>
            <TouchableOpacity onPress={requestPermission} style={styles.grantBtn}>
              <Text style={styles.grantBtnText}>Izinkan Kamera</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtnAlt}>
              <Text style={styles.cancelBtnAltText}>Kembali</Text>
            </TouchableOpacity>
          </View>
        ) : tempPhotoUri ? (
           <View style={{ flex: 1 }}>
              <ViewShot ref={viewShotRef} options={{ format: 'jpg', quality: 0.9 }} style={{ flex: 1 }}>
                 <Image source={{ uri: tempPhotoUri }} style={styles.previewImage} resizeMode="cover" />
                 <View style={styles.overlay}>
                    {renderCompass()}
                    {renderMapSnippet()}
                    {renderWatermarkContent()}
                 </View>
              </ViewShot>
              
              <View style={styles.previewControls}>
                <TouchableOpacity onPress={() => setTempPhotoUri(null)} style={styles.retakeBtn}>
                   <Ionicons name="refresh" size={24} color="white" />
                   <Text style={styles.previewBtnText}>ULANGI</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmCapture} style={styles.confirmBtn}>
                   <Ionicons name="checkmark-circle" size={24} color="white" />
                   <Text style={styles.previewBtnText}>SIMPAN</Text>
                </TouchableOpacity>
             </View>
             {isCapturing && (
               <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="white" />
               </View>
            )}
           </View>
        ) : (
          <View style={{ flex: 1 }}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
              onCameraReady={handleCameraReady}
            />
            <View style={styles.overlay}>
              {renderCompass()}
              {renderMapSnippet()}
              {renderWatermarkContent()}
            </View>

            <View style={[styles.controls, isLandscape ? styles.controlsLandscape : null]}>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>

              <TouchableOpacity 
                onPress={takePicture} 
                disabled={!isReady || isCapturing}
                style={[styles.captureBtn, (!isReady || isCapturing) ? styles.btnDisabled : null]}
              >
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setIsSettingOpen(true)} style={styles.settingsBtn}>
                <Ionicons name="settings-outline" size={24} color="white" />
              </TouchableOpacity>
            </View>

            {/* Custom Location Setting Modal */}
            <Modal
              visible={isSettingOpen}
              transparent={true}
              animationType="fade"
              onRequestClose={() => setIsSettingOpen(false)}
            >
              <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.settingsModalOverlay}
              >
                <View style={styles.settingsModalContent}>
                  <View style={styles.settingsHeader}>
                    <Text style={styles.settingsTitle}>SET NAMA LOKASI</Text>
                    <TouchableOpacity onPress={() => setIsSettingOpen(false)}>
                      <Ionicons name="close" size={24} color="#64748b" />
                    </TouchableOpacity>
                  </View>
                  
                  <TextInput
                    style={styles.settingsInput}
                    placeholder="Contoh: Site Site A / Kantor Cabang"
                    placeholderTextColor="#94a3b8"
                    value={customLocation}
                    onChangeText={setCustomLocation}
                    autoFocus
                  />
                  
                  <TouchableOpacity 
                    style={styles.settingsSaveBtn}
                    onPress={() => setIsSettingOpen(false)}
                  >
                    <Text style={styles.settingsSaveBtnText}>TERAPKAN</Text>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            </Modal>

            {isCapturing && (
               <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="white" />
               </View>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  compassContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  compassCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 10,
    borderColor: 'rgba(50,50,50,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  compassText: {
    position: 'absolute',
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
  },
  compassNeedle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 35,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#00adef',
    position: 'absolute',
    top: 5,
  },
  topRightContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 140,
    height: 140,
    borderRadius: 0,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: '#eee',
    opacity: 0.5,
  },
  mapSnippet: {
    ...StyleSheet.absoluteFillObject,
  },
  watermarkContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    padding: 0,
  },
  watermarkTextMain: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginBottom: 2,
    lineHeight: 20,
  },
  controls: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    zIndex: 10,
  },
  controlsLandscape: {
    bottom: 0,
    top: 0,
    right: 30,
    left: undefined,
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 40,
    width: 100,
  },
  closeBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  captureBtnInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  previewImage: {
    ...StyleSheet.absoluteFillObject,
  },
  previewControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 30,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 24,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0040a1',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 24,
  },
  previewBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
  permissionView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#000',
  },
  permissionTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 30,
  },
  grantBtn: {
    backgroundColor: '#0040a1',
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 24,
    marginBottom: 10,
  },
  grantBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
  cancelBtnAlt: {
    padding: 20,
  },
  cancelBtnAltText: {
    color: '#64748b',
    fontWeight: 'bold',
  },
  settingsBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkTextCustom: {
    color: '#fff',
    fontSize: 20, // Slightly larger for emphasis as it's custom
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    marginTop: 2,
    lineHeight: 24,
    textTransform: 'uppercase',
  },
  settingsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  settingsModalContent: {
    backgroundColor: '#fff',
    width: '100%',
    maxWidth: 400,
    borderRadius: 32,
    padding: 24,
  },
  settingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingsTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1e293b',
    letterSpacing: 1,
  },
  settingsInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 20,
  },
  settingsSaveBtn: {
    backgroundColor: '#0040a1',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  settingsSaveBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
