import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, ActivityIndicator, Alert, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSecurity } from '@/hooks/useSecurity';
import { API_URL } from '@/constants/Config';
import { useColorScheme } from 'nativewind';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';

export default function ProfileScreen() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const { getDeviceId } = useSecurity();
  const [deviceId, setDeviceId] = useState<string | null>(null);
  
  const [name, setName] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const id = await getDeviceId();
      if (!id) return;
      setDeviceId(id);

      const res = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (res.ok && data.user) {
        setName(data.user.name || '');
        setOriginalName(data.user.name || '');
        setPhone(data.user.phone || '');
        setAvatar(data.user.avatar || null);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Gagal', 'Tidak dapat mengambil profil pengguna');
    } finally {
      setLoading(false);
    }
  };

  const pickAvatar = async () => {
    try {
      // Request permissions
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.granted === false) {
        Alert.alert('Akses Ditolak', 'Izin untuk mengakses galeri diperlukan untuk mengubah foto.');
        return;
      }

      // Launch picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets[0].uri) {
        const localUri = result.assets[0].uri;
        setNewAvatarUri(localUri);
        setAvatar(localUri); // Show instantly in UI
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Gagal memilih foto profil.');
    }
  };

  const handleSave = async () => {
    if (!deviceId) return;
    if (!name.trim()) {
      Alert.alert('Peringatan', 'Nama tidak boleh kosong');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('deviceId', deviceId);
      formData.append('name', name.trim());
      formData.append('phone', phone.trim());

      if (newAvatarUri) {
        const filename = newAvatarUri.split('/').pop() || 'avatar.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        formData.append('avatar', {
          uri: newAvatarUri,
          name: filename,
          type
        } as any);
      }

      const res = await fetch(`${API_URL}/auth/update-profile`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        Alert.alert('Berhasil', 'Profil berhasil diperbarui');
        setOriginalName(data.user.name);
        if (data.user.avatar) {
          setAvatar(data.user.avatar);
        }
        setNewAvatarUri(null); // Clear pending update state
      } else {
        const err = await res.json();
        Alert.alert('Gagal', err.error || 'Gagal menyimpan profil');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Gagal', 'Terjadi kesalahan jaringan');
    } finally {
      setSaving(false);
    }
  };

  const toggleTheme = () => {
    const newTheme = colorScheme === 'dark' ? 'light' : 'dark';
    setColorScheme(newTheme);
  };

  const [riwayatModalVisible, setRiwayatModalVisible] = useState(false);

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-slate-50 dark:bg-slate-900">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  const isChanged = name.trim() !== originalName || (phone.trim() !== ''); // Simplified logic

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-900">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
          
          <View className="items-center mt-6 mb-8">
            <TouchableOpacity 
              onPress={pickAvatar}
              className="w-24 h-24 bg-blue-100 dark:bg-blue-900 rounded-full items-center justify-center mb-4 border-4 border-white dark:border-slate-800 shadow-sm overflow-hidden relative"
            >
              {avatar ? (
                <Image 
                  source={{ uri: avatar.startsWith('file:') || avatar.startsWith('content:') ? avatar : `${API_URL.replace(/\/api$/, '')}${avatar}` }} 
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                />
              ) : (
                <Ionicons name="person" size={48} color="#3b82f6" />
              )}
              <View className="absolute bottom-0 w-full bg-black/40 py-1 items-center justify-center">
                <Ionicons name="camera" size={14} color="#ffffff" />
              </View>
            </TouchableOpacity>
            <Text className="text-2xl font-bold text-slate-800 dark:text-white">{originalName || 'Pengguna'}</Text>
            <Text className="text-slate-500 dark:text-slate-400 mt-1">NUSTECH Field Team</Text>
          </View>

          <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm mb-6">
            <Text className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-4 px-2 uppercase tracking-wider">Pengaturan Profil</Text>
            
            <View className="mb-4">
              <Text className="text-sm text-slate-600 dark:text-slate-300 ml-2 mb-1">Nama Lengkap</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Masukkan nama lengkap"
                placeholderTextColor="#94a3b8"
                className="bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600"
              />
            </View>

            <View className="mb-2">
              <Text className="text-sm text-slate-600 dark:text-slate-300 ml-2 mb-1">Nomor Telepon</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Masukkan nomor telepon"
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
                className="bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-white px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600"
              />
            </View>
          </View>

          <View className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm mb-8">
            <Text className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2 uppercase tracking-wider">Lainnya</Text>
            
            <View className="flex-row items-center justify-between px-2 py-3 border-b border-slate-100 dark:border-slate-700">
              <View className="flex-row items-center">
                <Ionicons name={colorScheme === 'dark' ? "moon" : "sunny"} size={22} color={colorScheme === 'dark' ? "#818cf8" : "#f59e0b"} />
                <Text className="text-slate-700 dark:text-slate-200 ml-3 font-medium">Mode {colorScheme === 'dark' ? 'Gelap' : 'Terang'} (Dark Mode)</Text>
              </View>
              <Switch
                value={colorScheme === 'dark'}
                onValueChange={toggleTheme}
                trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                thumbColor={'#ffffff'}
              />
            </View>

            <TouchableOpacity 
              onPress={() => setRiwayatModalVisible(true)}
              className="flex-row items-center justify-between px-2 py-4"
            >
              <View className="flex-row items-center">
                <Ionicons name="time" size={22} color="#10b981" />
                <Text className="text-slate-700 dark:text-slate-200 ml-3 font-medium">Riwayat Kehadiran</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            className={`w-full py-4 rounded-xl items-center flex-row justify-center \${saving ? 'bg-blue-300 dark:bg-blue-800' : 'bg-blue-600 dark:bg-blue-500'}`}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" className="mr-2" />
            ) : (
              <Ionicons name="checkmark-circle-outline" size={22} color="#ffffff" className="mr-2" />
            )}
            <Text className="text-white font-bold text-lg ml-2">{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</Text>
          </TouchableOpacity>

        </ScrollView>

        <Modal
          visible={riwayatModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setRiwayatModalVisible(false)}
        >
          <View className="flex-1 justify-center bg-black/50 p-4">
            <View className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden w-full max-h-[80%] shadow-xl">
              <View className="flex-row justify-between items-center p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <Text className="text-lg font-bold text-slate-800 dark:text-white">Riwayat Kehadiran</Text>
                <TouchableOpacity onPress={() => setRiwayatModalVisible(false)} className="p-1">
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
              
              <View className="p-8 items-center justify-center min-h-[250px]">
                <Ionicons name="calendar-outline" size={64} color="#94a3b8" />
                <Text className="font-bold text-xl text-[#0040a1] dark:text-blue-400 mt-4 mb-2">Riwayat Kehadiran</Text>
                <Text className="text-slate-500 dark:text-slate-400 text-center">Belum ada data riwayat yang ditampilkan saat ini.</Text>
              </View>
            </View>
          </View>
        </Modal>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
