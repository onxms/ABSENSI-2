import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, Dimensions, ActivityIndicator, Alert, Modal, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSecurity } from '@/hooks/useSecurity';
import { API_URL } from '@/constants/Config';
import { addDays, format, startOfToday } from 'date-fns';
import { id as localeID } from 'date-fns/locale/id';

const { width } = Dimensions.get('window');

interface UserData {
  id: string;
  name: string;
  role?: string;
  department?: string;
  currentShift?: string;
}

const SHIFT_MAP: { [key: string]: { label: string; start: string; end: string } } = {
  P: { label: 'PAGI', start: '07:30', end: '15:30' },
  S: { label: 'SORE', start: '15:30', end: '23:30' },
  M: { label: 'MALAM', start: '23:30', end: '07:30' },
  OFF: { label: 'LIBUR', start: '-', end: '-' },
  C: { label: 'CUTI', start: '-', end: '-' },
  T: { label: 'DINAS', start: '-', end: '-' },
};

export default function DashboardScreen() {
  const router = useRouter();
  const { getDeviceId } = useSecurity();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [todayCheckIn, setTodayCheckIn] = useState<Date | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>('00:00:00');
  const [isDoneWork, setIsDoneWork] = useState(false);
  const [mySchedules, setMySchedules] = useState<{ [key: string]: string }>({});
  const [stats, setStats] = useState({ hadir: 0, terlambat: 0, izin: 0 });
  const [unreadCount, setUnreadCount] = useState(0);

  // SWAP STATE
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [allSchedules, setAllSchedules] = useState<any[]>([]);
  const [swapping, setSwapping] = useState(false);

  const swapDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => format(addDays(startOfToday(), i), 'yyyy-MM-dd'));
  }, []);

  const fetchUserData = useCallback(async () => {
    try {
      const deviceId = await getDeviceId();
      if (!deviceId) return;

      const response = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId)}`);
      const data = await response.json();

      if (data.registered && data.user) {
        setUserData(data.user);
        
        // Stats Calculation
        const attnRes = await fetch(`${API_URL}/attendance?userId=${data.user.id}`);
        const attnData = await attnRes.json();
        const todayStr = new Date().toISOString().split('T')[0];
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        const monthAttn = attnData.filter((a: any) => {
          const d = new Date(a.date);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        const hadir = monthAttn.length;
        const terlambat = monthAttn.filter((a: any) => a.checkInStatus === 'LATE' || a.checkOutStatus === 'LATE').length;

        const leaveRes = await fetch(`${API_URL}/leave?userId=${data.user.id}`);
        const leaveData = await leaveRes.json();
        const izinCount = leaveData.filter((l: any) => {
           const d = new Date(l.date);
           return d.getMonth() === currentMonth && d.getFullYear() === currentYear && l.status === 'APPROVED';
        }).length;

        setStats({ hadir, terlambat, izin: izinCount });

        const todayRecord = attnData.find((a: any) => a.date === todayStr);
        if (todayRecord && todayRecord.checkInTime) {
           const cInDate = new Date(todayRecord.checkInTime);
           setTodayCheckIn(cInDate);
        }

        const schedRes = await fetch(`${API_URL}/schedules`);
        const allSchedData = await schedRes.json();
        const mySched = allSchedData.find((s: any) => s.id === data.user.id);
        if (mySched) setMySchedules(mySched.shifts || {});
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSchedules = async () => {
    try {
      const res = await fetch(`${API_URL}/schedules`);
      const data = await res.json();
      setAllSchedules(data.filter((s: any) => s.id !== userData?.id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSwapRequest = async () => {
    if (!selectedStaff || !selectedDate || !userData) return;
    setSwapping(true);
    try {
      const targetShift = selectedStaff.shifts?.[selectedDate] || 'OFF';
      await fetch(`${API_URL}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedStaff.id,
          title: 'Swap Jadwal',
          message: `${userData.name} ingin tukar jadwal ${selectedDate} (Shift: ${targetShift}).`,
          type: 'SCHEDULE_EXCHANGE',
          data: { fromUserId: userData.id, date: selectedDate }
        })
      });
      Alert.alert('Berhasil', 'Permintaan terkirim.');
      setIsSwapModalOpen(false);
    } catch (e) {
      Alert.alert('Gagal', 'Error sistem.');
    } finally {
      setSwapping(false);
    }
  };

  useEffect(() => { fetchUserData(); }, [fetchUserData]);

  useFocusEffect(
    useCallback(() => {
      if (!userData?.id) return;
      
      const fetchUnread = async () => {
        try {
          const res = await fetch(`${API_URL}/notifications?userId=${userData.id}`);
          const data = await res.json();
          if (Array.isArray(data)) {
            setUnreadCount(data.filter((n: any) => !n.isRead).length);
          }
        } catch (e) {}
      };

      fetchUnread();
      const interval = setInterval(fetchUnread, 30000); // 30s
      return () => clearInterval(interval);
    }, [userData?.id])
  );

  useEffect(() => {
    if (!todayCheckIn) return;
    const timer = setInterval(() => {
      // 8 Hours after check-in
      const targetTime = new Date(todayCheckIn.getTime() + 8 * 60 * 60 * 1000);
      const now = new Date();
      const diff = targetTime.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeLeft('00:00:00');
        setIsDoneWork(true);
        clearInterval(timer);
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
        setIsDoneWork(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [todayCheckIn]);

  const shiftInfo = userData?.currentShift ? SHIFT_MAP[userData.currentShift] || SHIFT_MAP.OFF : SHIFT_MAP.OFF;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      
      <View className="flex-row justify-between items-center px-6 pt-10 pb-4">
        <View className="flex-row items-center gap-2">
           <View className="w-3 h-3 bg-emerald-500 rounded-full" />
           <Text className="text-2xl font-black text-[#0040a1]">Nustech</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/notifications')} className="w-12 h-12 bg-white rounded-2xl items-center justify-center shadow-sm border border-gray-100 relative">
           <Ionicons name="notifications" size={26} color="#0040a1" />
           {unreadCount > 0 && (
             <View className="absolute top-2 right-2 min-w-[20px] h-[20px] bg-rose-500 rounded-full border-[2px] border-white items-center justify-center px-1">
                <Text className="text-white text-[9px] font-black tracking-tighter">
                   {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
             </View>
           )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        
        <View className="mb-4">
           {loading ? <ActivityIndicator size="small" /> : <Text className="text-3xl font-black text-slate-900">{userData?.name || 'User'}</Text>}
        </View>

        <View className="flex-row gap-3 mb-8">
           <View className="bg-[#e0e7ff] px-5 py-3 rounded-2xl">
              <Text className="text-[10px] font-black text-indigo-700 uppercase">{format(new Date(), 'EEEE, d MMMM yyyy', { locale: localeID }).toUpperCase()}</Text>
           </View>
           <View className="bg-[#ecfdf5] px-5 py-3 rounded-2xl flex-row items-center gap-2">
              <View className="w-1.5 h-1.5 bg-emerald-500 rounded-full" /><Text className="text-[10px] font-black text-emerald-700">Active Session</Text>
           </View>
        </View>

        {/* MAIN SHIFT CARD WITH 8-HOUR LOGIC */}
        <TouchableOpacity activeOpacity={0.9} className="mb-10">
          <LinearGradient colors={['#3b82f6', '#4f46e5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="rounded-[5rem] p-10 relative shadow-xl shadow-indigo-600/30 overflow-hidden">
            <View className="absolute top-8 right-8 opacity-20"><MaterialIcons name="hourglass-empty" size={80} color="white" /></View>
            <Text className="text-[10px] font-black text-white/70 tracking-widest mb-4 uppercase">Shift Hari Ini</Text>
            <Text className="text-6xl font-black text-white uppercase mb-10 tracking-tighter">{shiftInfo.label}</Text>
            
            <View className="bg-white/10 rounded-3xl p-8 flex-row justify-between mb-8 border border-white/10">
               <View className="flex-1"><Text className="text-[10px] font-black text-white/50 mb-2 uppercase">Mulai</Text><Text className="text-2xl font-black text-white">{shiftInfo.start}</Text></View>
               <View className="w-[1px] bg-white/20 h-full mx-6" />
               <View className="flex-1 items-end"><Text className="text-[10px] font-black text-white/50 mb-2 uppercase">Selesai (8J)</Text><Text className="text-2xl font-black text-white">{shiftInfo.end}</Text></View>
            </View>
            
            <View className="gap-4">
               {!todayCheckIn ? (
                 <View className="bg-white/20 py-6 rounded-[2rem] items-center border border-white/20">
                    <Text className="text-white font-black uppercase tracking-widest text-xs">BELUM ABSEN MASUK</Text>
                 </View>
               ) : isDoneWork ? (
                 <TouchableOpacity 
                    onPress={() => router.push('/presensi')}
                    activeOpacity={0.8}
                    className="bg-white py-6 rounded-[2rem] items-center shadow-xl shadow-blue-900/20 active:scale-95 transition-all"
                 >
                    <Text className="text-[#3b82f6] font-black uppercase tracking-widest text-xs">ABSENSI PULANG (AKTIF)</Text>
                 </TouchableOpacity>
               ) : (
                 <View className="bg-white/10 py-6 rounded-[2rem] items-center border border-white/20">
                    <View className="flex-row items-center gap-2">
                       <MaterialIcons name="timer" size={14} color="white" />
                       <Text className="text-white font-black uppercase tracking-widest text-xs">PULANG DALAM: {timeLeft}</Text>
                    </View>
                 </View>
               )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <View className="flex-row justify-between mb-10">
           <View className="bg-[#f0f4ff] flex-1 py-10 rounded-[2.5rem] items-center border border-[#e0e7ff]"><View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mb-6"><MaterialIcons name="event-available" size={20} color="#3b82f6" /></View><Text className="text-3xl font-black text-slate-900">{stats.hadir}</Text><Text className="text-[8px] font-black text-slate-400 uppercase mt-1">Kehadiran</Text></View>
           <View className="w-4" />
           <View className="bg-[#fff1f2] flex-1 py-10 rounded-[2.5rem] items-center border border-[#ffe4e6]"><View className="w-10 h-10 bg-rose-100 rounded-full items-center justify-center mb-6"><MaterialIcons name="timer-off" size={20} color="#e11d48" /></View><Text className="text-3xl font-black text-slate-900">{stats.terlambat}</Text><Text className="text-[8px] font-black text-slate-400 uppercase mt-1">Terlambat</Text></View>
           <View className="w-4" />
           <View className="bg-[#fefce8] flex-1 py-10 rounded-[2.5rem] items-center border border-[#fef9c3]"><View className="w-10 h-10 bg-amber-100 rounded-full items-center justify-center mb-6"><MaterialIcons name="business-center" size={20} color="#ca8a04" /></View><Text className="text-3xl font-black text-slate-900">{stats.izin}</Text><Text className="text-[8px] font-black text-slate-400 uppercase mt-1">Izin/Sakit</Text></View>
        </View>

        {/* SWAP BUTTON BANNER */}
        <View className="mb-6"><Text className="text-xl font-black text-slate-900 tracking-tighter uppercase">Layanan Karyawan</Text></View>
        <TouchableOpacity activeOpacity={0.9} onPress={() => { setIsSwapModalOpen(true); fetchSchedules(); }} className="mb-10">
           <LinearGradient colors={['#ffffff', '#f8fafc']} className="rounded-[2.5rem] p-8 border border-slate-100 flex-row items-center justify-between shadow-xl shadow-blue-500/10">
              <View className="flex-1 pr-4">
                 <View className="bg-blue-50 w-12 h-12 rounded-2xl items-center justify-center mb-4"><Ionicons name="repeat" size={24} color="#3b82f6" /></View>
                 <Text className="text-xl font-black text-slate-800">Tukar Jadwal</Text>
                 <Text className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Barter shift kerja Anda secara instan.</Text>
              </View>
              <View className="bg-blue-600 w-14 h-14 rounded-full items-center justify-center"><Ionicons name="chevron-forward" size={24} color="white" /></View>
           </LinearGradient>
        </TouchableOpacity>

      </ScrollView>

      {/* SWAP MODAL */}
      <Modal visible={isSwapModalOpen} transparent animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
           <View className="bg-white rounded-t-[3.5rem] p-10 h-[75%]">
              <View className="flex-row justify-between items-center mb-8">
                 <Text className="text-2xl font-black text-slate-900 uppercase">Barter Jadwal</Text>
                 <TouchableOpacity onPress={() => setIsSwapModalOpen(false)}><Ionicons name="close-circle" size={32} color="#94a3b8" /></TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-8">
                 {swapDates.map(d => (
                    <TouchableOpacity key={d} onPress={() => setSelectedDate(d)} className={`w-20 py-4 rounded-3xl items-center border mr-2 ${selectedDate === d ? 'bg-blue-600 border-blue-600' : 'bg-slate-50 border-slate-100'}`}>
                       <Text className={`text-[8px] font-black uppercase ${selectedDate === d ? 'text-white/60' : 'text-slate-400'}`}>{format(new Date(d), 'EEE', { locale: localeID })}</Text>
                       <Text className={`text-xl font-black ${selectedDate === d ? 'text-white' : 'text-slate-800'}`}>{format(new Date(d), 'd')}</Text>
                    </TouchableOpacity>
                 ))}
              </ScrollView>
              {selectedStaff ? (
                <View className="bg-slate-50 p-8 rounded-[2.5rem] items-center">
                   <Text className="text-2xl font-black mb-1">{selectedStaff.name}</Text>
                   <View className="flex-row items-center gap-4 my-8">
                      <View className="bg-blue-600 px-5 py-3 rounded-2xl"><Text className="text-white font-black">{SHIFT_MAP[selectedStaff.shifts?.[selectedDate] || 'OFF'].label}</Text></View>
                      <Ionicons name="swap-horizontal" size={24} color="#3b82f6" />
                      <View className="bg-slate-200 px-5 py-3 rounded-2xl"><Text className="text-slate-500 font-black">{SHIFT_MAP[mySchedules[selectedDate] || 'OFF'].label}</Text></View>
                   </View>
                   <TouchableOpacity onPress={handleSwapRequest} className="w-full bg-blue-600 py-6 rounded-[2rem] items-center"><Text className="text-white font-black uppercase">Kirim Permintaan</Text></TouchableOpacity>
                   <TouchableOpacity onPress={() => setSelectedStaff(null)} className="mt-4"><Text className="text-slate-400 font-bold uppercase text-[10px]">Pilih Staff Lain</Text></TouchableOpacity>
                </View>
              ) : (
                <FlatList data={allSchedules} keyExtractor={item => item.id} renderItem={({ item }) => (
                   <TouchableOpacity onPress={() => setSelectedStaff(item)} className="bg-slate-50 p-6 rounded-3xl mb-3 flex-row items-center border border-slate-100">
                      <View className="ml-4 flex-1"><Text className="font-black">{item.name}</Text><Text className="text-[10px] text-slate-400">Shift: {SHIFT_MAP[item.shifts?.[selectedDate] || 'OFF'].label}</Text></View>
                      <Ionicons name="chevron-forward" size={18} color="#cbd5e1" />
                   </TouchableOpacity>
                )} />
              )}
           </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
