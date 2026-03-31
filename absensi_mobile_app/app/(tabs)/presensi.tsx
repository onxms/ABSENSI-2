import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect, useRef } from 'react';
import { useSecurity } from '../../hooks/useSecurity';
import { FaceVerification } from '../../components/FaceVerification';
import { API_URL } from '../../constants/Config';

export default function PresensiScreen() {
  const [loading, setLoading] = useState(false);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [user, setUser] = useState<any>(null);
  const hasInited = useRef(false);
  
  const { getDeviceId, authenticateWithBiometrics, getLocation, generateFaceEmbedding } = useSecurity();

  useEffect(() => {
    if (hasInited.current) return;
    hasInited.current = true;

    async function init() {
       if (user) return; // avoid duplicate
       const id = await getDeviceId();
       setDeviceId(id || '');
       if (id) {
          try {
            const res = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(id)}`);
            const data = await res.json();
            if (data.registered) setUser(data.user);
          } catch (e) {
            console.error('Presensi init failed:', e);
          }
       }
    }
    init();
  }, []);

  const handleStartPresensi = async () => {
    if (!user) {
      Alert.alert('Status', 'Perangkat belum terdaftar.');
      return;
    }
    // 1. Biometric Auth (Local)
    const auth = await authenticateWithBiometrics('Konfirmasi Identitas');
    if (!auth.success) {
      Alert.alert('Gagal', auth.error);
      return;
    }

    // 2. Open Face Capture
    setShowFaceModal(true);
  };

  const onFaceVerified = async (photoUri: string) => {
    setShowFaceModal(false);
    setLoading(true);
    
    try {
      // 3. Get GPS Location
      const location = await getLocation();
      if (!location.success) {
        Alert.alert('Lokasi Error', location.error);
        setLoading(false);
        return;
      }

      // 4. Generate Embedding
      const embedding = await generateFaceEmbedding(photoUri);

      // 5. Submit to Backend
      const res = await fetch(`${API_URL}/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id, 
          type: 'CHECK_IN', 
          location: 'Kantor Pusat',
          deviceId: deviceId,
          photo: photoUri,
          embedding: embedding,
          latitude: location.coords?.latitude,
          longitude: location.coords?.longitude
        })
      });

      const data = await res.json();

      if (res.ok) {
        Alert.alert('Berhasil', 'Presensi Anda telah tercatat dan identitas terverifikasi.');
      } else {
        Alert.alert('Verifikasi Gagal', data.error || 'Identitas tidak cocok.');
      }
    } catch(err) {
      Alert.alert('Error', 'Kegagalan koneksi ke server presensi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-[#f7f9fb]">
      <StatusBar style="dark" />
      
      <FaceVerification 
        isVisible={showFaceModal} 
        onClose={() => setShowFaceModal(false)} 
        onVerified={onFaceVerified} 
      />

      <View className="flex-row justify-between items-center px-6 h-28 w-full bg-white/90 pb-4 pt-12 border-b border-gray-200">
        <View className="flex-row items-center gap-3">
          <Image 
            source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuCLmVN10yZRmiAX6JScxuga-OTz1jC97OecJdrI3pXqRMxUQqOdjO1Mcb8fiQI4NhHxaGcSTUpUONu4bAOSNFmn_ACiWbxxCIRqAmrZxRUeDAOs2ERhB-FvTZh1eIecU3Vp0eIzaqfIPf5nRjlfIGtaXlG9CALLompO2fClDbQ35ZYtypTm8iOWCNkLu4ldBf-B7yqv8SVr6mZ0nJCCv3qB5D8569jxe5mp9PlOu8wIDjVPfkiMTFBixN94BZjCcCK7OtUKzPuKzPqq" }}
            className="w-11 h-11 rounded-xl bg-slate-100" 
          />
          <View>
            <Text className="text-xl font-black text-[#0040a1]">NUSTECH</Text>
            <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Security Absensi</Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Device ID Info */}
        <View className="bg-blue-50/50 p-4 rounded-3xl border border-blue-100 mb-8 flex-row items-center gap-4">
           <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center">
              <Text className="text-blue-600 font-bold">📱</Text>
           </View>
           <View className="flex-1">
              <Text className="text-[10px] font-black text-blue-400 uppercase tracking-widest">
                {user ? `User: ${user.name}` : 'Device ID Belum Terdaftar'}
              </Text>
              <Text className="text-xs font-bold text-slate-600 font-mono" numberOfLines={1}>{deviceId || 'Mengambil ID...'}</Text>
           </View>
        </View>

        <View className="items-center mb-10">
          <Text className="text-6xl font-black tracking-tighter text-[#0040a1]">13:42</Text>
          <Text className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-2 italic">Zona Waktu WIB</Text>
        </View>

        <View className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 mb-10">
            <Text className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-4">Lokasi & Keamanan</Text>
            <View className="flex-row items-center gap-4 mb-6">
               <View className="w-12 h-12 bg-green-50 rounded-2xl items-center justify-center">
                  <Text className="text-green-500 font-bold">📍</Text>
               </View>
               <View>
                  <Text className="text-lg font-black text-slate-800 uppercase leading-none">Validasi GPS</Text>
                  <Text className="text-xs font-medium text-slate-400">Markas Besar Nustech</Text>
               </View>
            </View>
            <View className="h-[1px] bg-slate-50 w-full mb-6" />
            <Text className="text-xs text-slate-500 font-medium leading-relaxed">
              * Verifikasi wajah otomatis (Threshold 0.8) digunakan untuk memastikan kehadiran fisik di lokasi kantor.
            </Text>
        </View>

        <TouchableOpacity 
          onPress={handleStartPresensi} 
          disabled={loading || !deviceId || !user} 
          className={`w-full ${loading || !user ? 'bg-slate-400' : 'bg-[#0040a1]'} p-8 rounded-[3rem] flex-col items-center justify-center gap-2 shadow-2xl shadow-blue-900/30 active:scale-95 transition-all`}
        >
          {loading ? (
             <ActivityIndicator color="white" />
          ) : (
             <>
               <View className="w-20 h-20 bg-white/10 rounded-full items-center justify-center mb-2 border border-white/20">
                  <Text className="text-white text-4xl">👤</Text>
               </View>
               <Text className="text-white text-2xl font-black tracking-tight uppercase">Verifikasi Wajah</Text>
               <Text className="text-blue-200 text-[10px] font-black tracking-widest uppercase opacity-70">Identitas: {user?.name || '---'}</Text>
             </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
