import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { API_URL } from '../../constants/Config';

export default function IzinScreen() {
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');

  const submitIzin = async () => {
    if (!reason.trim()) {
      Alert.alert('Gagal', 'Alasan / Keperluan wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'dummy-user-id', 
          type: 'LEAVE', 
          startDate: '2024-10-25',
          endDate: '2024-10-26',
          reason: reason
        })
      });
      if (res.ok) {
        Alert.alert('Sukses', 'Pengajuan izin berhasil dikirim ke server HRD!');
        setReason('');
      } else {
        Alert.alert('Gagal', 'Terjadi kesalahan pada server HRD.');
      }
    } catch(err) {
      Alert.alert('Error', 'Tidak dapat terhubung ke server Web Admin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-[#f7f9fb]">
      <StatusBar style="dark" />
      {/* TopAppBar */}
      <View className="flex-row justify-between items-center px-6 h-28 w-full bg-white/90 pb-4 pt-12 border-b border-gray-200">
        <Text className="font-bold tracking-tight text-2xl text-[#0040a1]">Pengajuan Izin</Text>
        <Image 
          source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuAkky2eqYpTLxlFcgkth83ceR3I5G6NZDwbEfwjbZ-KvdnwaQ7Mput9uMWRRcWZJ7WgO2oJr1_hrJD9t1AzpjBmmHoy24rosMohyBAnH2FgjYf7fZzp7gAfqyEAXXaG2W8lC9Fi2knGWaMgY2CrlV8ucueM9Y3Ljn9lTYru0EhwtDW49eIs9TK7S6YlXf_Qn8U8um7fWHV_NNj8kcgkwPxz8O1s87xXUf0-VcH2qlWlDktrbmtSiZQ8AHTFUvCt7ZfApp022ThNgI5q" }}
          className="w-10 h-10 rounded-full border-2 border-[#dae2ff] bg-slate-100" 
        />
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View className="mb-10 flex-row justify-between items-end">
          <View>
            <Text className="text-xs uppercase tracking-widest text-[#737785] font-bold">Sisa Kuota Cuti Tahunan</Text>
            <Text className="text-5xl font-extrabold text-[#0040a1] mt-1">12 <Text className="text-xl font-medium text-slate-500">Hari</Text></Text>
          </View>
          <View className="bg-[#ffdf9a] px-3 py-1.5 rounded-full mb-2">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-[#5a4300]">Status: Aktif</Text>
          </View>
        </View>

        {/* Leave Type Selection */}
        <View className="space-y-4 mb-8">
          <Text className="font-bold text-lg text-[#191c1e] mb-4">Pilih Jenis Izin</Text>
          <View className="flex-row gap-4">
            {/* Sakit */}
            <TouchableOpacity className="flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-white border-2 border-[#0040a1]">
              <View className="w-12 h-12 rounded-2xl bg-[#ffdad6] items-center justify-center">
                <Text className="text-xl">✚</Text>
              </View>
              <Text className="text-sm font-bold text-[#191c1e]">Sakit</Text>
            </TouchableOpacity>

            {/* Cuti */}
            <TouchableOpacity className="flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-[#f2f4f6] border-2 border-transparent">
              <View className="w-12 h-12 rounded-2xl bg-[#d5e4f7] items-center justify-center">
                <Text className="text-xl">📅</Text>
              </View>
              <Text className="text-sm font-bold text-[#191c1e]">Cuti</Text>
            </TouchableOpacity>

            {/* Izin */}
            <TouchableOpacity className="flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-[#f2f4f6] border-2 border-transparent">
              <View className="w-12 h-12 rounded-2xl bg-[#ffdf9a] items-center justify-center">
                <Text className="text-xl">ℹ️</Text>
              </View>
              <Text className="text-sm font-bold text-[#191c1e]">Izin</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Picker Section */}
        <View className="flex-col gap-4 bg-[#f2f4f6] p-6 rounded-[2.5rem] mb-8">
          <View>
            <Text className="text-xs font-bold uppercase tracking-widest text-slate-500 px-2 mb-2">Tanggal Mulai</Text>
            <TextInput 
              className="w-full bg-white rounded-2xl p-4 font-semibold text-[#0040a1]"
              placeholder="YYYY-MM-DD"
              value="2024-10-25"
            />
          </View>
          <View>
            <Text className="text-xs font-bold uppercase tracking-widest text-slate-500 px-2 mb-2">Tanggal Selesai</Text>
            <TextInput 
              className="w-full bg-white rounded-2xl p-4 font-semibold text-[#0040a1]"
              placeholder="YYYY-MM-DD"
              value="2024-10-26"
            />
          </View>
        </View>

        {/* Reason */}
        <View className="mb-8">
          <Text className="font-bold text-lg text-[#191c1e] mb-4">Alasan / Keperluan</Text>
          <TextInput 
            className="w-full bg-[#e6e8ea] rounded-[2rem] p-6 text-[#191c1e] text-base"
            placeholder="Tuliskan alasan pengajuan izin secara detail..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={reason}
            onChangeText={setReason}
          />
        </View>

        {/* Document */}
        <View className="mb-8">
          <Text className="font-bold text-lg text-[#191c1e] mb-4">Dokumen Pendukung</Text>
          <TouchableOpacity className="border-2 border-dashed border-gray-300 rounded-[2.5rem] p-8 items-center justify-center bg-white/50">
             <View className="w-16 h-16 rounded-full bg-[#dae2ff] items-center justify-center mb-3">
               <Text className="text-2xl">📥</Text>
             </View>
             <Text className="font-bold text-[#191c1e] text-base">Klik atau seret file ke sini</Text>
             <Text className="text-xs text-slate-500 mt-1">Format: JPG, PNG, PDF (Maks. 5MB)</Text>
          </TouchableOpacity>
        </View>

        {/* Submit Button */}
        <TouchableOpacity onPress={submitIzin} disabled={loading} className={`w-full py-5 rounded-[2rem] ${loading ? 'bg-[#526070]' : 'bg-[#0040a1]'} shadow-xl items-center justify-center`}>
          <Text className="text-white font-extrabold text-lg tracking-wide">{loading ? 'Loading...' : 'Ajukan Sekarang'}</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}
