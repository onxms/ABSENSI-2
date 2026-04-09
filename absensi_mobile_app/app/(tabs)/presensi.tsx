import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Dimensions, Modal, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useSecurity } from '../../hooks/useSecurity';
import { FaceVerification } from '../../components/FaceVerification';
import { LogbookModal } from '../../components/LogbookModal';
import { API_URL } from '../../constants/Config';

const { width } = Dimensions.get('window');

export default function PresensiScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [showLogbookModal, setShowLogbookModal] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [user, setUser] = useState<any>(null);
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false);
  const [hasCheckedOutToday, setHasCheckedOutToday] = useState(false);
  const [hasFilledLogbookToday, setHasFilledLogbookToday] = useState(false);
  const [actualCheckInTime, setActualCheckInTime] = useState<Date | null>(null);
  const hasInited = useRef(false);
  
  const { getDeviceId, authenticateWithBiometrics, getLocation, generateFaceEmbedding } = useSecurity();

  useEffect(() => {
    if (hasInited.current) return;
    hasInited.current = true;

    async function init() {
       const id = await getDeviceId();
       setDeviceId(id || '');
       if (id) {
          try {
            const res = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(id)}`);
            const data = await res.json();
            if (data.registered) {
               setUser(data.user);
               
               const today = new Date().toISOString().split('T')[0];

                try {
                  const attnRes = await fetch(`${API_URL}/attendance?userId=${data.user.id}`);
                  const attnData = await attnRes.json();
                  
                  // For night shifts (M), check yesterday's record if currently in early morning
                  const now = new Date();
                  const today = now.toISOString().split('T')[0];
                  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                  
                  let activeRecord = attnData.find((a: any) => a.date === today);
                  
                  // If night shift and no today record, check yesterday
                  if (!activeRecord && data.user.currentShift === 'M' && now.getHours() < 12) {
                    activeRecord = attnData.find((a: any) => a.date === yesterday);
                  }

                  if (activeRecord) {
                    if (activeRecord.checkInTime) {
                      setHasCheckedInToday(true);
                      setActualCheckInTime(new Date(activeRecord.checkInTime));
                    }
                    if (activeRecord.checkOutTime) setHasCheckedOutToday(true);
                  }

                  // Check logbook (use date from activeRecord if available, otherwise today)
                  const lbDate = activeRecord ? activeRecord.date : today;
                  const lbRes = await fetch(`${API_URL}/logbook?userId=${data.user.id}&date=${lbDate}`);
                  const lbData = await lbRes.json();
                  if (lbData && lbData.id) {
                     setHasFilledLogbookToday(true);
                  }
                } catch (e) {
                  console.error('Presensi data fetch failed:', e);
                }
            }
          } catch (e) {
            console.error('Presensi init failed:', e);
          }
       }
    }
    init();
  }, [getDeviceId]);

  const OFFICE_LAT = -8.57088489329079;
  const OFFICE_LNG = 116.08176861336148;
  const ALLOWED_RADIUS = 50;

  const SHIFT_MAP: { [key: string]: { label: string; start: string; startTime: string } } = {
    P: { label: 'Pagi', start: '07:30 AM', startTime: '07:30' },
    S: { label: 'Sore', start: '15:30 PM', startTime: '15:30' },
    M: { label: 'Malam', start: '23:30 PM', startTime: '23:30' },
  };

  const [locationStatus, setLocationStatus] = useState<'idle' | 'checking' | 'success' | 'fail'>('idle');
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [tooLate, setTooLate] = useState(false);
  const [tooEarly, setTooEarly] = useState(false);
  const isOffDay = user?.currentShift === 'OFF';
  const [currentDistance, setCurrentDistance] = useState<number | null>(null);
  const [lastCoords, setLastCoords] = useState<{lat: number, lng: number} | null>(null);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const p1 = lat1 * Math.PI / 180;
    const p2 = lat2 * Math.PI / 180;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(p1) * Math.cos(p2) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const [isCheckOutTime, setIsCheckOutTime] = useState(false);
  const [isCheckOutExpired, setIsCheckOutExpired] = useState(false);
  const [graceWarningShown, setGraceWarningShown] = useState(false);
  const [outOfAreaReason, setOutOfAreaReason] = useState('');
  const [showReasonModal, setShowReasonModal] = useState(false);

  useEffect(() => {
    const checkTimeConstraints = () => {
      if (!user?.currentShift || user.currentShift === 'OFF') return;
      const shift = SHIFT_MAP[user.currentShift];
      if (!shift) return;

      const [sHour, sMin] = shift.startTime.split(':').map(Number);
      const now = new Date();
      const shiftDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), sHour, sMin);
      
      if (user.currentShift === 'M' && now.getHours() < 12) {
        shiftDate.setDate(shiftDate.getDate() - 1);
      }

      const diffMins = (now.getTime() - shiftDate.getTime()) / (1000 * 60);
      setTooEarly(diffMins < -30);
      setTooLate(diffMins > 120);

      // Check-out logic: 8h shift (480m) to 13h (780m)
      // ALSO consider actual check-in time if available (match dashboard logic)
      let checkOutReady = diffMins >= 480 && diffMins <= 780;
      
      if (actualCheckInTime) {
        const eightHoursLater = new Date(actualCheckInTime.getTime() + 8 * 60 * 60 * 1000);
        if (new Date() >= eightHoursLater) {
          checkOutReady = true;
        }
      }

      setIsCheckOutTime(checkOutReady);
      setIsCheckOutExpired(diffMins > 780);

      if (diffMins > 720 && diffMins <= 780 && !graceWarningShown && hasCheckedInToday && !hasCheckedOutToday) {
         Alert.alert("Pengingat!", "Batas waktu absen pulang Anda tinggal 1 jam lagi.");
         setGraceWarningShown(true);
      }
    };

    checkTimeConstraints();
    const timer = setInterval(checkTimeConstraints, 10000);
    return () => clearInterval(timer);
  }, [user, hasCheckedInToday, hasCheckedOutToday, graceWarningShown]);

  const handleCheckLocation = async () => {
    // Constraint logic is handled by UI locking, but as a safeguard:
    if (tooEarly) {
      Alert.alert("Belum Dibuka", "Absensi belum dibuka. Silakan absen 30 menit sebelum jadwal kerja");
      return;
    }

    setLocationStatus('checking');
    const location = await getLocation();

    if (!location.success) {
      Alert.alert('Lokasi Error', location.error);
      setLocationStatus('fail');
      return;
    }

    const dist = calculateDistance(
      location.coords?.latitude || 0, 
      location.coords?.longitude || 0, 
      OFFICE_LAT, 
      OFFICE_LNG
    );
    
    setCurrentDistance(dist);
    setLastCoords({ 
      lat: location.coords?.latitude || 0, 
      lng: location.coords?.longitude || 0 
    });

    if (dist <= ALLOWED_RADIUS) {
      setLocationStatus('success');
      setBiometricVerified(false);
    } else {
      if (hasCheckedInToday && isCheckOutTime) {
         setLocationStatus('success');
         setBiometricVerified(false);
         setShowReasonModal(true);
      } else {
        setLocationStatus('fail');
        Alert.alert(
          'Di Luar Jangkauan', 
          `Anda berada ${Math.round(dist)} meter dari kantor. Absen masuk hanya bisa di area kantor.`
        );
      }
    }
  };

  const handleBiometricAuth = async () => {
    if (hasCheckedInToday && isCheckOutTime && currentDistance && currentDistance > ALLOWED_RADIUS && !outOfAreaReason) {
       Alert.alert("Alasan Diperlukan", "Mohon isi alasan absen pulang di luar area kantor.");
       setShowReasonModal(true);
       return;
    }
    const auth = await authenticateWithBiometrics('Konfirmasi Identitas Sidik Jari');
    if (auth.success) {
      setBiometricVerified(true);
    } else {
      Alert.alert('Gagal Verifikasi', auth.error || 'Terjadi kesalahan pada sidik jari.');
    }
  };

  const handleStartFaceAuth = async () => {
    if (!user) {
      Alert.alert('Status', 'Perangkat belum terdaftar.');
      return;
    }

    if (tooLate && !hasCheckedInToday) {
      Alert.alert('Batas Toleransi Terlampaui', 'Anda terlambat lebih dari 2 jam. Silakan ajukan izin terlambat atau tukar hari libur.');
      return;
    }

    // MANDATORY LOGBOOK CHECK for Pulang
    if (hasCheckedInToday && !hasFilledLogbookToday) {
       Alert.alert(
         'Logbook Belum Diisi', 
         'Sesuai ketentuan, Anda wajib mengisi logbook kegiatan harian sebelum melakukan absensi pulang.',
         [
           { text: 'Nanti Saja', style: 'cancel' },
           { text: 'Isi Sekarang', onPress: () => setShowLogbookModal(true) }
         ]
       );
       return;
    }

    setShowFaceModal(true);
  };

  const handleIzinRequest = async (type: 'LATE' | 'SWAP_OFF') => {
    if (!user) return;
    setLoading(true);
    const now = new Date().toISOString();
    try {
      const res = await fetch(`${API_URL}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          type: type === 'LATE' ? 'PERMISSION' : 'DAY_SWAP',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
          reason: type === 'LATE' ? 'Keterlambatan melebihi 2 jam' : 'Tukar hari libur karena terlambat',
          status: 'PENDING',
          checkInTime: type === 'LATE' ? now : null
        })
      });

      if (res.ok) {
        Alert.alert('Permintaan Terkirim', 'Permintaan Anda telah dikirim ke Admin untuk disetujui.');
      } else {
        Alert.alert('Gagal', 'Terjadi kesalahan saat mengirim permintaan.');
      }
    } catch (e) {
      Alert.alert('Error', 'Koneksi gagal.');
    } finally {
      setLoading(false);
    }
  };

  const onFaceVerified = async (photoUri: string) => {
    setShowFaceModal(false);
    setLoading(true);
    
    try {
      if (!lastCoords) {
        Alert.alert('Error', 'Data lokasi hilang. Silakan cek lokasi ulang.');
        setLoading(false);
        return;
      }

      const embedding = await generateFaceEmbedding(photoUri);

      const res = await fetch(`${API_URL}/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id, 
          type: hasCheckedInToday ? 'CHECK_OUT' : 'CHECK_IN', 
          location: currentDistance && currentDistance > ALLOWED_RADIUS ? 'Luar Area' : 'Markas Besar Nustech',
          deviceId: deviceId,
          photo: photoUri,
          embedding: embedding,
          latitude: lastCoords.lat,
          longitude: lastCoords.lng,
          checkOutReason: outOfAreaReason
        })
      });

      const data = await res.json();

      if (res.ok) {
        Alert.alert('Berhasil', 'Presensi Anda telah tercatat dan identitas terverifikasi.');
        setLocationStatus('idle'); // Reset after success
        setBiometricVerified(false); // Reset biometrics
        setTooLate(false);
        if (hasCheckedInToday) {
          setHasCheckedOutToday(true);
        } else {
          setHasCheckedInToday(true);
        }
      } else {
        Alert.alert('Verifikasi Gagal', data.error || 'Identitas tidak cocok.');
      }
    } catch(err) {
      Alert.alert('Error', 'Kegagalan koneksi ke server presensi.');
    } finally {
      setLoading(false);
    }
  };

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'GOOD MORNING,';
    if (hour < 15) return 'GOOD AFTERNOON,';
    if (hour < 18) return 'GOOD EVENING,';
    return 'GOOD NIGHT,';
  })();

  return (
    <SafeAreaView className="flex-1 bg-[#f8fbff]">
      <StatusBar style="dark" />
      
      <FaceVerification 
        isVisible={showFaceModal} 
        onClose={() => setShowFaceModal(false)} 
        onVerified={onFaceVerified} 
      />

      <LogbookModal
        isVisible={showLogbookModal}
        onClose={() => setShowLogbookModal(false)}
        userId={user?.id}
        onSuccess={() => {
          setShowLogbookModal(false);
          setHasFilledLogbookToday(true);
        }}
      />

      {/* Out of Area Reason Modal */}
      <Modal visible={showReasonModal} animationType="fade" transparent={true}>
         <View className="flex-1 bg-black/40 justify-center p-8">
            <View className="bg-white rounded-[2.5rem] p-8 shadow-2xl">
               <Text className="text-xl font-black text-[#0040a1] mb-2 uppercase tracking-tight">Alasan Di Luar Area</Text>
               <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6 leading-4">
                  Anda berada di luar radius kantor. Mohon berikan keterangan alasan (Sakit, Site Visit, Tugas Luar, dll).
               </Text>
               <TextInput 
                  placeholder="Isi alasan di sini..."
                  value={outOfAreaReason}
                  onChangeText={setOutOfAreaReason}
                  className="bg-slate-50 border border-slate-100 p-5 rounded-3xl text-sm font-bold text-slate-700 min-h-[100px]"
                  multiline
                  textAlignVertical="top"
               />
               <TouchableOpacity 
                  onPress={() => {
                     if (!outOfAreaReason.trim()) {
                        Alert.alert("Error", "Alasan tidak boleh kosong.");
                        return;
                     }
                     setShowReasonModal(false);
                  }}
                  className="bg-blue-600 p-5 rounded-3xl mt-6 items-center shadow-lg shadow-blue-500/30"
               >
                  <Text className="text-white font-black uppercase tracking-widest text-xs">Simpan Keterangan</Text>
               </TouchableOpacity>
            </View>
         </View>
      </Modal>

      {/* 1. HEADER */}
      <View className="flex-row justify-between items-center px-8 pt-12 pb-6">
        <TouchableOpacity onPress={() => router.back()} className="w-12 h-12 items-center justify-center -ml-2">
           <Ionicons name="arrow-back" size={28} color="#0040a1" />
        </TouchableOpacity>
        <Text className="text-2xl font-black text-[#0040a1] tracking-tight">Attendance</Text>
        <TouchableOpacity className="relative">
           <Image 
              source={{ uri: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?q=80&w=150&auto=format&fit=crop" }}
              className="w-12 h-12 rounded-2xl bg-white border-2 border-white shadow-sm" 
           />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        
        {/* 2. GREETINGS */}
        <View className="items-center mt-6 mb-10">
           <Text className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em] mb-1">{greeting}</Text>
           <Text className="text-3xl font-black text-[#0040a1] uppercase tracking-tight text-center px-10">
              {user?.name || 'Andri Pratama'}
           </Text>
        </View>

        {/* 3. CLOCK SECTION */}
        <View className="px-8 mb-16">
           <View className="bg-[#eef2ff] py-10 rounded-[4rem] items-center justify-center relative overflow-hidden border border-white shadow-sm">
              <View className="absolute top-0 right-0 w-24 h-24 bg-indigo-200/20 rounded-full -mr-10 -mt-10" />
              <View className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-200/20 rounded-full -ml-10 -mb-10" />
              
              <Text className="text-7xl font-black text-blue-600 tracking-tighter mb-4">13:42</Text>
              
              <View className="bg-[#ccfbf1] px-4 py-2.5 rounded-full flex-row items-center gap-2 border border-emerald-100 shadow-sm shadow-emerald-400/10">
                 <Ionicons name="time" size={14} color="#059669" />
                 <Text className="text-[10px] font-black text-[#059669] uppercase tracking-widest">Zona Waktu WIB</Text>
              </View>
           </View>
        </View>

        {/* 4. MAIN ACTION BUTTON (Flow: Location -> Face) */}
        <View className="items-center mb-10">
           <View className="relative items-center justify-center">
              {/* Outer Ring Effect */}
              <View 
                className={`absolute w-[240px] h-[240px] rounded-full border ${isOffDay ? 'border-amber-100' : tooEarly ? 'border-slate-200' : locationStatus === 'success' ? 'border-emerald-100' : 'border-blue-100/50'}`} 
              />
              <View 
                className={`absolute w-[220px] h-[220px] rounded-full border ${hasCheckedOutToday ? 'border-slate-200' : hasCheckedInToday ? 'border-emerald-50' : isOffDay ? 'border-amber-50' : tooEarly ? 'border-slate-100' : locationStatus === 'success' ? 'border-emerald-50' : 'border-blue-50'}`} 
              />
              
              {hasCheckedOutToday ? (
                <View 
                  className="w-48 h-48 bg-[#1e293b] rounded-full items-center justify-center shadow-2xl shadow-slate-900/30"
                >
                    <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3">
                       <Ionicons name="home" size={32} color="white" />
                    </View>
                    <Text className="text-white text-lg font-black tracking-tight text-center px-4 leading-tight">
                      Sudah Absen\nPulang!
                    </Text>
                </View>
              ) : (hasCheckedInToday && isCheckOutExpired) ? (
                <View 
                  className="w-48 h-48 bg-rose-600 rounded-full items-center justify-center shadow-2xl shadow-rose-600/30"
                >
                    <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3">
                       <Ionicons name="alert-circle" size={32} color="white" />
                    </View>
                    <Text className="text-white text-lg font-black tracking-tight text-center px-4 leading-tight">
                      Terlambat\nAbsen Pulang
                    </Text>
                </View>
              ) : (hasCheckedInToday && !isCheckOutTime && !isCheckOutExpired) ? (
                <View 
                  className="w-48 h-48 bg-emerald-500 rounded-full items-center justify-center shadow-2xl shadow-emerald-500/30"
                >
                    <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3">
                       <Ionicons name="briefcase" size={32} color="white" />
                    </View>
                    <Text className="text-white text-lg font-black tracking-tight text-center px-4 leading-tight">
                      Selamat\nBekerja!
                    </Text>
                </View>
              ) : isOffDay ? (
                <View 
                  className="w-48 h-48 bg-amber-500 rounded-full items-center justify-center shadow-2xl shadow-amber-500/30"
                >
                    <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3">
                       <Ionicons name="sunny" size={32} color="white" />
                    </View>
                    <Text className="text-white text-lg font-black tracking-tight text-center px-4 leading-tight">
                      Selamat\nLibur!
                    </Text>
                </View>
              ) : tooEarly ? (
                <TouchableOpacity 
                  onPress={() => Alert.alert("Belum Dibuka", "Absensi belum dibuka. Silakan absen 30 menit sebelum jadwal kerja")}
                  activeOpacity={0.9}
                  className="w-48 h-48 bg-slate-200 rounded-full items-center justify-center shadow-xl shadow-slate-200/50"
                >
                    <View className="w-16 h-16 bg-white/50 rounded-full items-center justify-center mb-3">
                       <Ionicons name="time" size={32} color="#94a3b8" />
                    </View>
                    <Text className="text-slate-500 text-lg font-black tracking-tight text-center px-4 leading-tight">
                      Belum\nWaktunya
                    </Text>
                </TouchableOpacity>
              ) : (!hasCheckedInToday && tooLate && locationStatus === 'success') ? (
                <View className="gap-4 w-full px-10">
                   <TouchableOpacity 
                    onPress={() => handleIzinRequest('LATE')}
                    className="bg-amber-500 py-6 rounded-[2rem] shadow-lg shadow-amber-500/30 items-center"
                   >
                      <Text className="text-white font-black uppercase tracking-widest text-xs">Ajukan Izin Terlambat</Text>
                   </TouchableOpacity>
                   <TouchableOpacity 
                    onPress={() => handleIzinRequest('SWAP_OFF')}
                    className="bg-indigo-500 py-6 rounded-[2rem] shadow-lg shadow-indigo-500/30 items-center"
                   >
                      <Text className="text-white font-black uppercase tracking-widest text-xs">Tukar Hari Libur</Text>
                   </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity 
                  activeOpacity={0.9} 
                  onPress={
                    locationStatus === 'success' 
                      ? (biometricVerified ? handleStartFaceAuth : handleBiometricAuth)
                      : handleCheckLocation
                  }
                  disabled={locationStatus === 'checking' || loading}
                  className={`w-48 h-48 rounded-full items-center justify-center shadow-2xl ${
                    locationStatus === 'success' ? (biometricVerified ? 'bg-emerald-500 shadow-emerald-500/30' : 'bg-indigo-500 shadow-indigo-500/30') : 
                    locationStatus === 'fail' ? 'bg-rose-500 shadow-rose-500/30' : 
                    'bg-[#3b82f6] shadow-blue-500/30'
                  }`}
                >
                  {locationStatus === 'checking' || loading ? (
                    <ActivityIndicator size="large" color="white" />
                  ) : (
                    <>
                      <View className="w-16 h-16 bg-white/20 rounded-full items-center justify-center mb-3">
                         <MaterialIcons 
                           name={
                             locationStatus === 'success' 
                              ? (biometricVerified ? "face" : "fingerprint") 
                              : "my-location"
                           } 
                           size={32} 
                           color="white" 
                         />
                      </View>
                      <Text className="text-white text-lg font-black tracking-tight text-center px-4 leading-tight">
                        {
                          locationStatus === 'success' 
                          ? (biometricVerified 
                              ? (hasCheckedInToday ? 'Verifikasi\nWajah Pulang' : 'Verifikasi\nWajah Masuk') 
                              : (hasCheckedInToday ? 'Verifikasi\nSidik Jari Pulang' : 'Verifikasi\nSidik Jari Masuk')
                            ) 
                          : locationStatus === 'fail' ? 'Cek Lokasi\nUlang' : 'Cek Lokasi'
                        }
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
           </View>

           <View className="mt-8 px-14 items-center">
               {hasCheckedOutToday ? (
                 <View className="bg-slate-50 px-6 py-4 rounded-[2rem] border border-slate-200 flex-col items-center gap-2">
                    <View className="flex-row items-center gap-2">
                       <Ionicons name="moon" size={18} color="#64748b" />
                       <Text className="text-slate-600 text-xs font-black uppercase tracking-tight">Sudah Absen Pulang</Text>
                    </View>
                    <Text className="text-[10px] text-slate-500 font-bold text-center leading-4">
                       Anda telah melakukan absen pulang. Selamat beristirahat!
                    </Text>
                 </View>
               ) : (hasCheckedInToday && isCheckOutExpired) ? (
                  <View className="bg-rose-50 px-6 py-4 rounded-[2rem] border border-rose-100 flex-col items-center gap-2">
                     <View className="flex-row items-center gap-2">
                        <Ionicons name="warning" size={18} color="#e11d48" />
                        <Text className="text-rose-700 text-xs font-black uppercase tracking-tight">Terlambat Absen Pulang</Text>
                     </View>
                     <Text className="text-[10px] text-rose-600 font-bold text-center leading-4">
                        Anda melewati batas 5 jam waktu absen pulang. Shift ditutup otomatis.
                     </Text>
                  </View>
                ) : hasCheckedInToday && !isCheckOutTime ? (
                 <View className="bg-emerald-50 px-6 py-4 rounded-[2rem] border border-emerald-100 flex-col items-center gap-2">
                    <View className="flex-row items-center gap-2">
                       <Ionicons name="shield-checkmark" size={18} color="#059669" />
                       <Text className="text-emerald-700 text-xs font-black uppercase tracking-tight">Presensi Masuk Selesai</Text>
                    </View>
                    <Text className="text-[10px] text-emerald-600 font-bold text-center leading-4">
                       Absensi masuk terverifikasi. Silakan bekerja dan lakukan absen pulang jika waktu sudah terpenuhi.
                    </Text>
                 </View>
               ) : isOffDay ? (
                <View className="bg-amber-50 px-6 py-4 rounded-[2rem] border border-amber-100 flex-col items-center gap-2">
                   <View className="flex-row items-center gap-2">
                      <Ionicons name="cafe" size={18} color="#d97706" />
                      <Text className="text-amber-700 text-xs font-black uppercase tracking-tight">Hari Libur Terdeteksi</Text>
                   </View>
                   <Text className="text-[10px] text-amber-600 font-bold text-center leading-4">
                      Hari ini adalah jadwal hari libur Anda. Istirahatlah dengan tenang, absensi dinonaktifkan.
                   </Text>
                </View>
              ) : tooEarly ? (
                <View className="bg-slate-50 px-6 py-4 rounded-[2rem] border border-slate-200 flex-col items-center gap-2">
                   <View className="flex-row items-center gap-2">
                      <Ionicons name="lock-closed" size={18} color="#64748b" />
                      <Text className="text-slate-600 text-xs font-black uppercase tracking-tight">Kunci Waktu Aktif</Text>
                   </View>
                   <Text className="text-[10px] text-slate-500 font-bold text-center leading-4">
                      Absensi belum dibuka. Silakan absen 30 menit sebelum jadwal kerja ({SHIFT_MAP[user?.currentShift || 'P']?.start}).
                   </Text>
                </View>
              ) : (!hasCheckedInToday && tooLate && locationStatus === 'success') ? (
                <View className="bg-amber-50 px-6 py-4 rounded-[2rem] border border-amber-100 flex-col items-center gap-2">
                   <View className="flex-row items-center gap-2">
                      <Ionicons name="warning" size={18} color="#d97706" />
                      <Text className="text-amber-700 text-xs font-black uppercase tracking-tight">Batas Toleransi Terlampaui</Text>
                   </View>
                   <Text className="text-[10px] text-amber-600 font-bold text-center leading-4">
                      Anda terlambat lebih dari 2 jam dari jadwal ({SHIFT_MAP[user?.currentShift || 'P']?.start}). Absensi masuk dikunci.
                   </Text>
                </View>
              ) : (hasCheckedInToday && !isCheckOutTime) ? (
                <View className="bg-emerald-50 px-6 py-4 rounded-[2rem] border border-emerald-100 flex-col items-center gap-2">
                   <View className="flex-row items-center gap-2">
                      <Ionicons name="shield-checkmark" size={18} color="#059669" />
                      <Text className="text-emerald-700 text-xs font-black uppercase tracking-tight">Presensi Masuk Selesai</Text>
                   </View>
                   <Text className="text-[10px] text-emerald-600 font-bold text-center leading-4">
                      Absensi masuk terverifikasi. Tombol absen pulang akan aktif otomatis {SHIFT_MAP[user?.currentShift || 'P']?.start ? '8 jam setelah mulai' : 'saat jam pulang'}.
                   </Text>
                </View>
              ) : locationStatus === 'success' ? (
                <View className={`px-6 py-4 rounded-[2rem] border flex-col items-center gap-2 ${biometricVerified ? 'bg-emerald-50 border-emerald-100' : 'bg-indigo-50 border-indigo-100'}`}>
                   <View className="flex-row items-center gap-2">
                      <Ionicons name={biometricVerified ? "checkmark-circle" : "finger-print"} size={18} color={biometricVerified ? "#059669" : "#4f46e5"} />
                      <Text className={`text-xs font-black uppercase tracking-tight ${biometricVerified ? 'text-emerald-700' : 'text-indigo-700'}`}>
                         {biometricVerified ? 'Sidik Jari Terverifikasi' : 'Siap Verifikasi Sidik Jari'}
                      </Text>
                   </View>
                   <Text className={`text-[10px] font-bold text-center leading-4 ${biometricVerified ? 'text-emerald-600' : 'text-indigo-600'}`}>
                      {biometricVerified 
                        ? 'Langkah terakhir: Verifikasi wajah untuk menyelesaikan presensi.' 
                        : 'Lokasi OK. Silakan tempelkan jari Anda pada sensor biometric perangkat.'}
                   </Text>
                </View>
              ) : locationStatus === 'fail' ? (
                <View className="bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100 flex-row items-center gap-2">
                   <Ionicons name="close-circle" size={18} color="#e11d48" />
                   <Text className="text-rose-700 text-xs font-black uppercase tracking-tight">Di Luar Zona Absensi</Text>
                </View>
              ) : (
                <Text className="text-slate-400 text-xs font-bold text-center leading-[20px]">
                   Ketuk tombol di atas untuk memverifikasi lokasi GPS Anda saat ini.
                </Text>
              )}
           </View>
        </View>

        {/* 5. LOCATION CARD */}
        <View className="px-8 mt-4">
           <View className="bg-white p-6 rounded-[3rem] shadow-xl shadow-slate-200/50 border border-slate-50 flex-row items-center justify-between">
              <View className="flex-row items-center gap-4 flex-1">
                 <View className="w-14 h-14 bg-indigo-50 rounded-2xl items-center justify-center border border-indigo-100">
                    <MaterialIcons name="business" size={26} color="#4f46e5" />
                 </View>
                 <View className="flex-1">
                    <Text className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Current Office</Text>
                    <Text className="text-xl font-black text-[#1e293b] leading-tight mb-1" numberOfLines={1}>Markas Besar Nustech</Text>
                    <View className="flex-row items-center gap-1.5">
                       <View className="w-2 h-2 bg-emerald-500 rounded-full" />
                       <Text className="text-[10px] font-bold text-emerald-600">Verified Location</Text>
                    </View>
                 </View>
              </View>
              <View className="w-12 h-12 bg-slate-50 rounded-2xl items-center justify-center border border-slate-100 ml-2">
                 <Ionicons name="map" size={20} color="#0040a1" />
              </View>
           </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function SafeAreaView({ children, className }: any) {
  return <View className={`${className} flex-1`} style={{ paddingTop: 0 }}>{children}</View>;
}
