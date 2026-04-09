import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSecurity } from '../hooks/useSecurity';
import { FaceVerification } from '../components/FaceVerification';
import { StatusBar } from 'expo-status-bar';
import { API_URL } from '../constants/Config';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [verifyingBiometric, setVerifyingBiometric] = useState(false);
  
  const router = useRouter();
  const { getDeviceId, generateFaceEmbedding, authenticateWithBiometrics } = useSecurity();

  useEffect(() => {
    getDeviceId().then(id => setDeviceId(id || ''));
  }, []);

  const handleStartFaceCapture = () => {
    if (!name || !email) {
      Alert.alert('Error', 'Silakan isi Nama dan Email terlebih dahulu.');
      return;
    }
    setShowFaceModal(true);
  };

  const onFaceCaptured = (uri: string) => {
    setPhotos([...photos, uri]);
    if (photos.length + 1 < 3) {
      Alert.alert('Lanjut', `Foto ke-${photos.length + 2} diperlukan (Total 3-5).`);
    } else {
      setShowFaceModal(false);
      Alert.alert('Selesai', 'Data wajah telah diambil. Silakan Verifikasi Sidik Jari Anda.');
    }
  };

  const handleBiometricVerify = async () => {
    setVerifyingBiometric(true);
    const res = await authenticateWithBiometrics('Verifikasi untuk registrasi perangkat');
    if (res.success) {
      setBiometricVerified(true);
      Alert.alert('Sukses', 'Biometrik berhasil diverifikasi!');
    } else {
      Alert.alert('Gagal', res.error || 'Gagal verifikasi biometrik.');
    }
    setVerifyingBiometric(false);
  };

  const handleRegister = async () => {
    if (photos.length < 3) {
      Alert.alert('Error', 'Minimal ambil 3 foto wajah untuk pendaftaran.');
      return;
    }

    if (!biometricVerified) {
      Alert.alert('Error', 'Silakan verifikasi sidik jari terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      // Average the embeddings of 3 photos
      const embeddings = await Promise.all(photos.map(p => generateFaceEmbedding(p)));
      const avgEmbedding = embeddings[0].map((_, i) => 
        embeddings.reduce((acc, curr) => acc + curr[i], 0) / embeddings.length
      );

      const res = await fetch(`${API_URL}/auth/register-device`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          deviceId,
          faceEmbedding: avgEmbedding,
        })
      });

      const data = await res.json();
      if (res.ok) {
        Alert.alert('Sukses', 'Perangkat berhasil terdaftar!');
        router.replace('/(tabs)');
      } else {
        Alert.alert('Gagal', data.error || 'Terjadi kesalahan saat registrasi.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Gagal menghubungkan ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />
      <FaceVerification 
        isVisible={showFaceModal} 
        onClose={() => setShowFaceModal(false)} 
        onVerified={onFaceCaptured} 
      />

      <ScrollView className="flex-1 p-6">
        <View className="mt-20 mb-10">
          <Text className="text-4xl font-black text-[#0040a1]">Registrasi Perangkat</Text>
          <Text className="text-slate-400 font-medium mt-2">Daftarkan device ini ke akun karyawan Anda.</Text>
        </View>

        <View className="space-y-4 gap-4">
          <View>
            <Text className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nama Lengkap</Text>
            <TextInput 
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChangeText={setName}
              className="bg-slate-50 p-5 rounded-2xl border border-slate-100 text-slate-800 font-bold"
            />
          </View>

          <View>
            <Text className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Email Perusahaan</Text>
            <TextInput 
              placeholder="name@company.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              className="bg-slate-50 p-5 rounded-2xl border border-slate-100 text-slate-800 font-bold"
            />
          </View>

          <View className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 mb-4">
            <Text className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Device ID</Text>
            <Text className="text-xs font-mono text-slate-600">{deviceId || 'Mengambil ID...'}</Text>
          </View>

          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-black text-slate-400 uppercase tracking-widest">Face Recognition</Text>
            <Text className="text-xs font-bold text-blue-600">{photos.length}/3 Foto</Text>
          </View>

          <TouchableOpacity 
            onPress={handleStartFaceCapture}
            className="w-full bg-slate-100 p-8 rounded-[2rem] border-2 border-dashed border-slate-200 items-center justify-center gap-2"
          >
            <Text className="text-3xl">📸</Text>
            <Text className="text-slate-600 font-black uppercase text-xs tracking-widest">Ambil Foto Wajah</Text>
          </TouchableOpacity>

          <View className="flex-row items-center justify-between mt-4">
            <Text className="text-xs font-black text-slate-400 uppercase tracking-widest">Biometric Security</Text>
            <Text className={`text-xs font-bold ${biometricVerified ? 'text-emerald-600' : 'text-rose-500'}`}>
              {biometricVerified ? 'TERVERIFIKASI' : 'BELUM VERIFIKASI'}
            </Text>
          </View>

          <TouchableOpacity 
            onPress={handleBiometricVerify}
            disabled={verifyingBiometric || photos.length < 3}
            className={`w-full p-6 rounded-[2rem] border-2 border-dashed items-center justify-center gap-2 ${
              biometricVerified ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'
            } ${photos.length < 3 ? 'opacity-50' : 'opacity-100'}`}
          >
            {verifyingBiometric ? (
              <ActivityIndicator color="#64748b" />
            ) : (
              <>
                <Text className="text-3xl">{biometricVerified ? '✅' : '☝️'}</Text>
                <Text className={`font-black uppercase text-xs tracking-widest ${biometricVerified ? 'text-emerald-600' : 'text-slate-600'}`}>
                  {biometricVerified ? 'Sidik Jari Oke' : 'Verifikasi Sidik Jari'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={handleRegister}
            disabled={loading || !deviceId || photos.length < 3 || !biometricVerified}
            className={`w-full ${loading || photos.length < 3 || !biometricVerified ? 'bg-slate-300' : 'bg-[#0040a1]'} p-6 rounded-3xl items-center mt-6 shadow-xl shadow-blue-900/20`}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-black text-lg uppercase tracking-tight">Daftarkan Sekarang</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
