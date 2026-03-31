import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';

export default function DashboardScreen() {
  return (
    <View className="flex-1 bg-[#f7f9fb]">
      <StatusBar style="dark" />
      {/* TopAppBar */}
      <View className="flex-row justify-between items-center px-6 h-28 w-full bg-white/90 pb-4 pt-12 border-b border-gray-200">
        <View className="flex-row items-center gap-3">
          <Image 
            source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuC5kDurAfOKXMuQkVjumxDWONjr2_NW4Aq68weztMA0ZOxykDgmhlsEfs4kGZdRKR8DZqHewd879NYpVZXM_IGQI_lfRZLEb9CwY2oQoPjaQ-r3w4MWFRgOooQ_2wYCKmDXGjdUpihzF1zpXjITEYLod6Xxyt2zDbGbW9AD1A6pu6bUr5lKGoeN3dHz3e8HdJJvdm0-guQfFSaibNvnm6h2JWvnb0bWCEcDqq8pWj2HEyk2EZP6yy3cHt-7iAgsDP0K-zLsJLiH-q8m" }}
            className="w-11 h-11 rounded-full bg-slate-100" 
          />
          <View>
            <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Selamat Pagi,</Text>
            <Text className="font-bold text-[#191c1e] text-base">Andhika Pratama</Text>
          </View>
        </View>
        <Text className="text-xl font-extrabold text-[#0040a1] tracking-tight">Nustech</Text>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Welcome Section */}
        <View className="flex-col gap-4 mb-8">
          <View>
            <Text className="text-3xl font-extrabold tracking-tight text-[#0040a1]">Beranda Dashboard</Text>
            <Text className="text-[#526070] font-medium mt-1">Kamis, 24 Oktober 2024</Text>
          </View>
          <View className="flex-row items-center gap-2 bg-[#eceef0] px-3 py-1.5 rounded-full self-start">
            <View className="w-2 h-2 rounded-full bg-emerald-500" />
            <Text className="text-[10px] font-bold uppercase tracking-widest text-[#424654]">Sesi Aktif</Text>
          </View>
        </View>

        {/* Current Session */}
        <View className="bg-white rounded-[2rem] p-6 mb-6 shadow-sm border border-gray-100">
          <Text className="text-[11px] font-bold uppercase tracking-widest text-[#0040a1]/80 mb-2">Waktu Kerja Hari Ini</Text>
          <View className="flex-row items-baseline gap-2 mb-6">
            <Text className="text-5xl font-extrabold text-[#191c1e] tracking-tighter">06:42</Text>
            <Text className="text-lg font-bold text-[#526070]">JAM</Text>
          </View>

          <View className="flex-row items-center justify-between mb-8">
            <View>
              <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Masuk</Text>
              <Text className="text-lg font-bold text-[#191c1e]">08:00 AM</Text>
            </View>
            <View className="w-[1px] h-8 bg-gray-200" />
            <View>
              <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Selesai</Text>
              <Text className="text-lg font-bold text-[#191c1e]">05:00 PM</Text>
            </View>
          </View>

          <View className="flex-col gap-3">
            <TouchableOpacity className="bg-[#0040a1] py-4 rounded-xl items-center flex-row justify-center gap-2">
              <Text className="text-white font-bold tracking-wide">Check-out Sekarang</Text>
            </TouchableOpacity>
            <TouchableOpacity className="bg-[#eceef0] py-4 rounded-xl items-center">
              <Text className="text-[#0040a1] font-bold">Istirahat</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Column */}
        <View className="flex-row justify-between gap-3 mb-6">
          <View className="flex-1 bg-white rounded-2xl p-4 items-center border border-gray-100">
            <Text className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Kehadiran</Text>
            <Text className="text-2xl font-extrabold text-[#191c1e] mt-1">18</Text>
          </View>
          <View className="flex-1 bg-white rounded-2xl p-4 items-center border border-gray-100">
            <Text className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Terlambat</Text>
            <Text className="text-2xl font-extrabold text-[#191c1e] mt-1">2</Text>
          </View>
          <View className="flex-1 bg-white rounded-2xl p-4 items-center border border-gray-100">
            <Text className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Izin/Sakit</Text>
            <Text className="text-2xl font-extrabold text-[#191c1e] mt-1">1</Text>
          </View>
        </View>

        {/* Timeline Mingguan */}
        <View className="mb-6">
          <Text className="text-lg font-extrabold text-[#191c1e] tracking-tight mb-4">Timeline Mingguan</Text>
          
          <View className="bg-white p-4 rounded-3xl flex-row items-center gap-4 mb-3 border border-gray-100">
            <View className="items-center w-10">
              <Text className="text-[10px] font-bold text-slate-400 uppercase">Rab</Text>
              <Text className="text-lg font-extrabold text-[#191c1e]">23</Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-[#191c1e]">Full Shift Accomplished</Text>
              <Text className="text-[11px] text-slate-500 mt-0.5">07:55 - 17:05</Text>
            </View>
            <View className="bg-emerald-100 px-3 py-1.5 rounded-full">
              <Text className="text-emerald-700 text-[9px] font-bold uppercase">Hadir</Text>
            </View>
          </View>

          <View className="bg-white p-4 rounded-3xl flex-row items-center gap-4 mb-3 border border-gray-100">
            <View className="items-center w-10">
              <Text className="text-[10px] font-bold text-slate-400 uppercase">Sel</Text>
              <Text className="text-lg font-extrabold text-[#191c1e]">22</Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-[#191c1e]">Delayed Entry</Text>
              <Text className="text-[11px] text-red-500 mt-0.5">08:25 - 17:15</Text>
            </View>
            <View className="bg-orange-100 px-3 py-1.5 rounded-full">
              <Text className="text-orange-700 text-[9px] font-bold uppercase">Terlambat</Text>
            </View>
          </View>
        </View>

        {/* Quick Leave Request */}
        <View className="bg-[#0056d2] p-6 rounded-[2rem] shadow-sm mb-6">
          <Text className="text-xl font-extrabold text-white tracking-tight mb-2">Pengajuan Izin</Text>
          <Text className="text-blue-100 text-xs mb-6 leading-relaxed">Ajukan izin atau cuti dengan cepat melalui sistem digital kami tanpa ribet.</Text>
          <TouchableOpacity className="bg-white py-3.5 rounded-xl items-center">
            <Text className="text-[#0056d2] font-bold text-sm">Buat Pengajuan Baru</Text>
          </TouchableOpacity>
        </View>
        
      </ScrollView>
    </View>
  );
}
