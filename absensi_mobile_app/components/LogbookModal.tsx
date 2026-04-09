import React, { useState } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  Alert, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { API_URL } from '../constants/Config';

interface LogbookModalProps {
  isVisible: boolean;
  onClose: () => void;
  userId: string;
  onSuccess: () => void;
}

export function LogbookModal({ isVisible, onClose, userId, onSuccess }: LogbookModalProps) {
  const [loading, setLoading] = useState(false);
  const [deskripsi, setDeskripsi] = useState('');
  const [hasilKerja, setHasilKerja] = useState('');
  const [kendala, setKendala] = useState('');
  const [durasi, setDurasi] = useState('8 JAM');
  const [photo, setPhoto] = useState<string | null>(null);

  const pickImage = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!deskripsi || !hasilKerja || !photo) {
      Alert.alert('Data Tidak Lengkap', 'Mohon isi deskripsi, hasil kerja, dan ambil foto pekerjaan.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/logbook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          deskripsi,
          hasilKerja,
          kendala,
          durasi,
          photo
        })
      });

      if (res.ok) {
        Alert.alert('Berhasil', 'Logbook harian telah disimpan. Anda sekarang dapat melakukan absen pulang.');
        onSuccess();
      } else {
        const error = await res.json();
        Alert.alert('Gagal', error.error || 'Terjadi kesalahan saat menyimpan logbook.');
      }
    } catch (err) {
      Alert.alert('Error', 'Koneksi ke server gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View className="flex-1 bg-black/60 justify-end">
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="bg-white rounded-t-[3rem] h-[90%] overflow-hidden"
        >
          <View className="p-8 border-b border-slate-100 flex-row justify-between items-center bg-slate-50/50">
             <View>
                <Text className="text-2xl font-black text-[#0040a1] tracking-tight">Logbook Harian</Text>
                <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Syarat Wajib Absen Pulang</Text>
             </View>
             <TouchableOpacity 
               onPress={onClose}
               className="w-12 h-12 items-center justify-center rounded-2xl bg-white border border-slate-200"
             >
                <Ionicons name="close" size={28} color="#64748b" />
             </TouchableOpacity>
          </View>

          <ScrollView className="p-8" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
             <View className="space-y-6">
                {/* Deskripsi */}
                <View>
                   <Text className="text-xs font-black text-[#0040a1] uppercase tracking-widest mb-2 pl-1">Deskripsi Pekerjaan</Text>
                   <TextInput
                      multiline
                      numberOfLines={4}
                      placeholder="Apa yang Anda kerjakan hari ini?"
                      value={deskripsi}
                      onChangeText={setDeskripsi}
                      className="bg-slate-50 p-5 rounded-3xl border border-slate-200 text-sm font-bold text-slate-700 h-32"
                      textAlignVertical="top"
                   />
                </View>

                {/* Hasil Kerja */}
                <View>
                   <Text className="text-xs font-black text-[#0040a1] uppercase tracking-widest mb-2 pl-1">Hasil Kerja</Text>
                   <TextInput
                      multiline
                      numberOfLines={3}
                      placeholder="Apa hasil dari pekerjaan tersebut?"
                      value={hasilKerja}
                      onChangeText={setHasilKerja}
                      className="bg-slate-50 p-5 rounded-3xl border border-slate-200 text-sm font-bold text-slate-700 h-24"
                      textAlignVertical="top"
                   />
                </View>

                {/* Kendala */}
                <View>
                   <View className="flex-row justify-between items-center mb-2 pl-1">
                      <Text className="text-xs font-black text-[#0040a1] uppercase tracking-widest">Kendala / Catatan</Text>
                      <Text className="text-[10px] font-bold text-slate-400 italic">Opsional</Text>
                   </View>
                   <TextInput
                      placeholder="Hambatan yang ditemukan (jika ada)..."
                      value={kendala}
                      onChangeText={setKendala}
                      className="bg-slate-50 p-5 rounded-3xl border border-slate-200 text-sm font-bold text-slate-700"
                   />
                </View>

                {/* Photo Picker */}
                <View>
                   <Text className="text-xs font-black text-[#0040a1] uppercase tracking-widest mb-3 pl-1">Dokumentasi Foto</Text>
                   {photo ? (
                      <View className="relative w-full aspect-video rounded-3xl overflow-hidden border-2 border-slate-100 shadow-sm">
                         <Image source={{ uri: photo }} className="w-full h-full" contentFit="cover" />
                         <TouchableOpacity 
                           onPress={pickImage}
                           className="absolute bottom-4 right-4 bg-white/90 p-3 rounded-2xl shadow-lg border border-slate-100 flex-row items-center gap-2"
                         >
                            <Ionicons name="camera" size={18} color="#0040a1" />
                            <Text className="text-[10px] font-black text-[#0040a1] uppercase">Ganti Foto</Text>
                         </TouchableOpacity>
                      </View>
                   ) : (
                      <TouchableOpacity 
                        onPress={pickImage}
                        className="w-full aspect-video bg-blue-50 border-2 border-dashed border-blue-200 rounded-[2.5rem] items-center justify-center gap-2"
                      >
                         <View className="w-16 h-16 bg-white rounded-full items-center justify-center shadow-sm">
                            <Ionicons name="camera" size={32} color="#3b82f6" />
                         </View>
                         <Text className="text-blue-600 font-black uppercase text-[10px] tracking-widest">Ambil Foto Pekerjaan</Text>
                      </TouchableOpacity>
                   )}
                </View>

                {/* Submit Button */}
                <TouchableOpacity 
                   onPress={handleSubmit}
                   disabled={loading}
                   className="bg-[#0040a1] p-6 rounded-[2rem] shadow-xl shadow-blue-900/20 items-center mt-4"
                >
                   {loading ? (
                      <ActivityIndicator color="white" />
                   ) : (
                      <Text className="text-white font-black uppercase tracking-widest text-sm">Simpan Logbook Harian</Text>
                   )}
                </TouchableOpacity>
             </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
