import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import { API_URL } from '../../constants/Config';
import { useSecurity } from '@/hooks/useSecurity';
import { format, addDays, parseISO, isValid, differenceInDays } from 'date-fns';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

const ID_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_DAYS_SHORT = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

export default function IzinScreen() {
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const { getDeviceId } = useSecurity();
  const [userData, setUserData] = useState<any>(null);
  const [fetching, setFetching] = useState(true);
  const [selectedType, setSelectedType] = useState<'SICK' | 'LEAVE' | 'PERMIT'>('SICK');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [baseDate, setBaseDate] = useState(new Date());
  const [attachment, setAttachment] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const deviceId = await getDeviceId();
        if (!deviceId) return;

        const response = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId)}`);
        const data = await response.json();

        if (data.registered && data.user) {
          setUserData(data.user);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setFetching(false);
      }
    };

    fetchUserData();
  }, []);

  const submitIzin = async () => {
    if (!reason.trim()) {
      Alert.alert('Gagal', 'Alasan / Keperluan wajib diisi.');
      return;
    }
    if (!userData) {
      Alert.alert('Gagal', 'Data pengguna tidak ditemukan.');
      return;
    }
    if (selectedType === 'SICK') {
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      const days = differenceInDays(end, start) + 1;
      if (days > 3) {
        Alert.alert('Gagal', 'Izin sakit maksimal diperbolehkan 3 hari.');
        return;
      }
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('userId', userData.id);
      formData.append('type', selectedType);
      formData.append('startDate', startDate);
      formData.append('endDate', endDate);
      formData.append('reason', reason);
      
      if (attachment) {
        // @ts-ignore
        formData.append('attachment', {
          uri: attachment.uri,
          name: attachment.name,
          type: attachment.mimeType || 'application/octet-stream',
        });
      }

      const res = await fetch(`${API_URL}/leave`, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
        }
      });
      if (res.ok) {
        Alert.alert('Sukses', 'Pengajuan izin berhasil dikirim ke server HRD!');
        setReason('');
        setAttachment(null);
      } else {
        const errData = await res.json();
        Alert.alert('Gagal', errData.error || 'Terjadi kesalahan pada server HRD.');
      }
    } catch(err) {
      Alert.alert('Error', 'Tidak dapat terhubung ke server Web Admin.');
    } finally {
      setLoading(false);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        setAttachment(result.assets[0]);
      }
    } catch (err) {
      Alert.alert('Error', 'Gagal memilih dokumen.');
    }
  };

  const safeFormat = (date: string | Date | null | undefined, type: 'full' | 'short' | 'month' | 'day_name' | 'day_num' | 'day_name_short') => {
    try {
      if (!date) return '-';
      let d: Date;
      if (typeof date === 'string') {
        d = parseISO(date);
      } else {
        d = date;
      }
      
      if (!isValid(d)) return '-';
      
      const dayNum = d.getDate();
      const monthIndex = d.getMonth();
      const year = d.getFullYear();
      const dayIndex = d.getDay();

      if (type === 'month') return `${ID_MONTHS[monthIndex]} ${year}`;
      if (type === 'day_name') return ID_DAYS[dayIndex];
      if (type === 'day_name_short') return ID_DAYS_SHORT[dayIndex];
      if (type === 'day_num') return dayNum.toString();
      if (type === 'short') return `${dayNum} ${ID_MONTHS[monthIndex].substring(0, 3)}`;
      
      return `${ID_DAYS[dayIndex]}, ${dayNum} ${ID_MONTHS[monthIndex].substring(0, 3)} ${year}`;
    } catch (e) {
      return '-';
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

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View className="mb-10 flex-row justify-between items-end">
          <View>
            <Text className="text-xs uppercase tracking-widest text-[#737785] font-bold">Sisa Kuota Cuti Tahunan</Text>
            {fetching ? (
              <ActivityIndicator size="small" color="#0040a1" style={{ marginTop: 10, alignSelf: 'flex-start' }} />
            ) : (
              <Text className="text-5xl font-extrabold text-[#0040a1] mt-1">{userData?.leaveBalance || 0} <Text className="text-xl font-medium text-slate-500">Hari</Text></Text>
            )}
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
            <TouchableOpacity 
              onPress={() => {
                if (startDate && endDate) {
                  const days = differenceInDays(parseISO(endDate), parseISO(startDate)) + 1;
                  if (days > 3) {
                    const newEndDate = format(addDays(parseISO(startDate), 2), 'yyyy-MM-dd');
                    setEndDate(newEndDate);
                    Alert.alert('Info', 'Izin sakit maksimal 3 hari. Tanggal berakhir telah disesuaikan.');
                  }
                }
                setSelectedType('SICK');
              }}
              className={`flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-white border-2 ${selectedType === 'SICK' ? 'border-[#0040a1]' : 'border-transparent bg-[#f2f4f6]'}`}
            >
              <View className="w-12 h-12 rounded-2xl bg-[#ffdad6] items-center justify-center">
                <Text className="text-xl">✚</Text>
              </View>
              <Text className={`text-sm font-bold ${selectedType === 'SICK' ? 'text-[#0040a1]' : 'text-[#191c1e]'}`}>Sakit</Text>
            </TouchableOpacity>

            {/* Cuti */}
            <TouchableOpacity 
              onPress={() => setSelectedType('LEAVE')}
              className={`flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-white border-2 ${selectedType === 'LEAVE' ? 'border-[#0040a1]' : 'border-transparent bg-[#f2f4f6]'}`}
            >
              <View className="w-12 h-12 rounded-2xl bg-[#d5e4f7] items-center justify-center">
                <Text className="text-xl">📅</Text>
              </View>
              <Text className={`text-sm font-bold ${selectedType === 'LEAVE' ? 'text-[#0040a1]' : 'text-[#191c1e]'}`}>Cuti</Text>
            </TouchableOpacity>

            {/* Izin */}
            <TouchableOpacity 
              onPress={() => setSelectedType('PERMIT')}
              className={`flex-1 flex-col items-center gap-2 p-4 py-6 rounded-[2rem] bg-white border-2 ${selectedType === 'PERMIT' ? 'border-[#0040a1]' : 'border-transparent bg-[#f2f4f6]'}`}
            >
              <View className="w-12 h-12 rounded-2xl bg-[#ffdf9a] items-center justify-center">
                <Text className="text-xl">ℹ️</Text>
              </View>
              <Text className={`text-sm font-bold ${selectedType === 'PERMIT' ? 'text-[#0040a1]' : 'text-[#191c1e]'}`}>Izin</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Kekinian Calendar Design */}
        <View className="mb-10">
           <View className="bg-white rounded-[2rem] p-6 shadow-xl shadow-slate-200">
             
             {/* Header */}
             <View className="flex-row justify-between items-center mb-6">
                <Text className="text-xl font-bold text-slate-800">{safeFormat(baseDate, 'month')}</Text>
                <View className="flex-row gap-6 mr-1">
                   <TouchableOpacity onPress={() => setBaseDate(addDays(baseDate, -7))}>
                      <Ionicons name="chevron-back" size={22} color="#64748b" />
                   </TouchableOpacity>
                   <TouchableOpacity onPress={() => setBaseDate(addDays(baseDate, 7))}>
                      <Ionicons name="chevron-forward" size={22} color="#64748b" />
                   </TouchableOpacity>
                </View>
             </View>

             {/* Horizontal Scroller */}
             <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-8" contentContainerStyle={{ paddingHorizontal: 4 }}>
                <View className="flex-row gap-3">
                   {Array.from({ length: 14 }, (_, i) => addDays(baseDate, i)).map((day) => {
                      const dStr = format(day, 'yyyy-MM-dd');
                      const isStart = startDate === dStr;
                      const isEnd = endDate === dStr;
                      const isInRange = dStr > startDate && dStr < endDate;

                      return (
                         <TouchableOpacity 
                           key={dStr} 
                           activeOpacity={0.7}
                           onPress={() => {
                              if (!startDate || (startDate && endDate && startDate !== endDate)) {
                                 setStartDate(dStr);
                                 setEndDate(dStr);
                              } else if (dStr < startDate) {
                                 setStartDate(dStr);
                                 setEndDate(dStr);
                              } else {
                                 if (selectedType === 'SICK') {
                                    const days = differenceInDays(parseISO(dStr), parseISO(startDate)) + 1;
                                    if (days > 3) {
                                       Alert.alert('Batas Maksimal', 'Izin sakit maksimal hanya diperbolehkan 3 hari.');
                                       return;
                                    }
                                 }
                                 setEndDate(dStr);
                              }
                           }}
                           className={`w-[4.5rem] h-[6.5rem] rounded-[1.5rem] flex-col items-center justify-center ${ (isStart || isEnd) ? 'bg-[#005deb]' : (isInRange ? 'bg-[#dae8ff]' : 'bg-[#f4f7fb]') }`}
                         >
                            <Text className={`text-[11px] font-bold uppercase mb-2 ${
                               isStart || isEnd ? 'text-blue-100' : 
                               isInRange ? 'text-[#005deb]' : 'text-slate-400'
                            }`}>
                               {safeFormat(day, 'day_name_short')}
                            </Text>
                            <Text className={`text-[22px] font-bold ${
                               isStart || isEnd ? 'text-white' : 
                               isInRange ? 'text-[#005deb]' : 'text-slate-500'
                            }`}>
                               {safeFormat(day, 'day_num')}
                            </Text>
                            {/* Dot indicator for start/end */}
                            { (isStart || isEnd) && (
                               <View className="w-1.5 h-1.5 rounded-full mt-2 bg-white" />
                            )}
                         </TouchableOpacity>
                      );
                   })}
                </View>
             </ScrollView>

             {/* Bottom Summary Cards */}
             <View className="flex-row gap-4">
                <View className="flex-1 bg-[#f8f9fc] p-5 rounded-2xl">
                   <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Mulai</Text>
                   {startDate ? (
                     <>
                        <Text className="text-[15px] font-bold text-slate-800 leading-5">{safeFormat(startDate, 'day_name')},</Text>
                        <Text className="text-[15px] font-bold text-slate-800 leading-5">{safeFormat(startDate, 'short')}</Text>
                     </>
                   ) : (
                     <Text className="text-[15px] font-bold text-slate-800 leading-5">-</Text>
                   )}
                </View>
                <View className="flex-1 bg-[#f8f9fc] p-5 rounded-2xl">
                   <Text className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Berakhir</Text>
                   {endDate ? (
                     <>
                        <Text className="text-[15px] font-bold text-slate-800 leading-5">{safeFormat(endDate, 'day_name')},</Text>
                        <Text className="text-[15px] font-bold text-slate-800 leading-5">{safeFormat(endDate, 'short')}</Text>
                     </>
                   ) : (
                     <Text className="text-[15px] font-bold text-slate-800 leading-5">-</Text>
                   )}
                </View>
             </View>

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
          <TouchableOpacity 
            onPress={pickDocument}
            className={`border-2 border-dashed ${attachment ? 'border-[#0040a1] bg-[#f0f4ff]' : 'border-gray-300 bg-white/50'} rounded-[2.5rem] p-8 items-center justify-center`}
          >
             <View className={`w-16 h-16 rounded-full ${attachment ? 'bg-[#0040a1]' : 'bg-[#dae2ff]'} items-center justify-center mb-3`}>
               {attachment ? (
                 <Ionicons name="checkmark-circle" size={32} color="white" />
               ) : (
                 <Text className="text-2xl">📥</Text>
               )}
             </View>
             <Text className="font-bold text-[#191c1e] text-base">
               {attachment ? attachment.name : 'Klik untuk pilih file'}
             </Text>
             <Text className="text-xs text-slate-500 mt-1">
               {attachment ? `${(attachment.size! / (1024 * 1024)).toFixed(2)} MB` : 'Format: JPG, PNG, PDF (Maks. 5MB)'}
             </Text>
             {attachment && (
               <TouchableOpacity onPress={() => setAttachment(null)} className="mt-4 px-4 py-2 bg-red-50 rounded-full">
                 <Text className="text-red-500 font-bold text-xs">Hapus File</Text>
               </TouchableOpacity>
             )}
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
