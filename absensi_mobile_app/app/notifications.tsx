import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, RefreshControl, Dimensions, Alert, Modal, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSecurity } from '@/hooks/useSecurity';
import { API_URL } from '@/constants/Config';
import { format, parseISO, isToday, isYesterday } from 'date-fns';
import { id as localeID } from 'date-fns/locale/id';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'SCHEDULE_REMINDER' | 'SCHEDULE_EXCHANGE' | 'ADMIN_MESSAGE' | 'LEAVE_STATUS';
  payload?: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { getDeviceId } = useSecurity();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedNotif, setSelectedNotif] = useState<NotificationItem | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const deviceId = await getDeviceId();
      if (!deviceId) return;

      const userRes = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId)}`);
      const userData = await userRes.json();
      
      if (!userData.registered) {
        setNotifications([]);
        return;
      }

      const response = await fetch(`${API_URL}/notifications?userId=${userData.user.id}`);
      const data = await response.json();
      setNotifications(data);
    } catch (error) {
       console.error('Fetch notifications failed:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markAsRead = async (id: string, suppressRefresh: boolean = false) => {
    try {
      await fetch(`${API_URL}/notifications`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (!suppressRefresh) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (error) {
       console.error('Mark as read failed:', error);
    }
  };

  const handleApproveSwap = async (id: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`${API_URL}/notifications`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'APPROVE_SWAP' })
      });
      const data = await res.json();
      if (res.ok) {
        Alert.alert('Berhasil', 'Pertukaran jadwal telah disetujui dan diperbarui.');
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      } else {
        Alert.alert('Gagal', data.error || 'Terjadi kesalahan saat menyetujui swap.');
      }
    } catch (e) {
      Alert.alert('Error', 'Gagal menghubungi server.');
    } finally {
      setProcessingId(null);
    }
  };

  const markAllAsRead = async () => {
     const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
     if (unreadIds.length === 0) return;
     
     try {
       setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
       unreadIds.forEach(id => markAsRead(id, true));
     } catch (err) {}
  };

  const deleteAllRead = async () => {
    const readCount = notifications.filter(n => n.isRead).length;
    if (readCount === 0) {
      Alert.alert('Info', 'Tidak ada notifikasi terbaca untuk dihapus.');
      return;
    }

    Alert.alert(
      'Hapus Riwayat',
      'Yakin ingin menghapus semua notifikasi yang sudah terbaca?',
      [
        { text: 'Batal', style: 'cancel' },
        { 
          text: 'Hapus', 
          style: 'destructive',
          onPress: async () => {
            try {
              const deviceId = await getDeviceId();
              const userRes = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(deviceId!)}`);
              const userData = await userRes.json();

              const res = await fetch(`${API_URL}/notifications?userId=${userData.user.id}&mode=ALL_READ`, {
                method: 'DELETE'
              });
              if (res.ok) {
                 setNotifications(prev => prev.filter(n => !n.isRead));
              }
            } catch (err) {
              Alert.alert('Error', 'Gagal menghapus data.');
            }
          }
        }
      ]
    );
  };

  const handleNotificationPress = (item: NotificationItem) => {
     setSelectedNotif(item);
     if (!item.isRead) {
        markAsRead(item.id);
     }
  };

  const getIconData = (type: string) => {
    switch (type) {
      case 'SCHEDULE_REMINDER': 
        return { icon: 'alarm', colors: ['#3b82f6', '#1d4ed8'], comp: Ionicons };
      case 'SCHEDULE_EXCHANGE': 
        return { icon: 'swap-horiz', colors: ['#8b5cf6', '#6d28d9'], comp: MaterialIcons };
      case 'ADMIN_MESSAGE': 
        return { icon: 'shield', colors: ['#f59e0b', '#d97706'], comp: Ionicons };
      case 'LEAVE_STATUS': 
        return { icon: 'calendar-check', colors: ['#10b981', '#047857'], comp: FontAwesome5 };
      default: 
        return { icon: 'notifications', colors: ['#64748b', '#475569'], comp: Ionicons };
    }
  };

  const groupedNotifications = useMemo(() => {
    const groups: { [key: string]: NotificationItem[] } = {
      'HARI INI': [],
      'KEMARIN': [],
      'TERDAHULU': []
    };
    notifications.forEach(item => {
      const date = parseISO(item.createdAt);
      if (isToday(date)) groups['HARI INI'].push(item);
      else if (isYesterday(date)) groups['KEMARIN'].push(item);
      else groups['TERDAHULU'].push(item);
    });
    return Object.entries(groups).filter(([_, items]) => items.length > 0);
  }, [notifications]);

  return (
    <SafeAreaView className="flex-1 bg-[#f8fbff]">
      <Stack.Screen options={{ 
          headerShown: true, 
          title: 'Notifikasi',
          headerTitleStyle: { fontWeight: '900', fontSize: 13, color: '#0040a1' },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: '#f8fbff' },
          headerLeft: () => (
             <TouchableOpacity onPress={() => router.back()} className="mr-2 p-2"><Ionicons name="arrow-back" size={24} color="#0040a1" /></TouchableOpacity>
          ),
          headerRight: () => (
             <View className="flex-row items-center gap-2">
                <TouchableOpacity onPress={markAllAsRead} className="bg-slate-200/50 px-4 py-1.5 rounded-full"><Text className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Baca Semua</Text></TouchableOpacity>
                <TouchableOpacity onPress={deleteAllRead} className="bg-rose-50 px-2 py-2 rounded-full border border-rose-100"><Ionicons name="close-circle" size={16} color="#f43f5e" /></TouchableOpacity>
             </View>
          )
      }} />

      <ScrollView className="flex-1 px-5 pt-2" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {loading ? (
           <View className="flex-1 items-center justify-center py-20"><ActivityIndicator size="large" color="#0040a1" /></View>
        ) : notifications.length === 0 ? (
           <View className="flex-1 items-center justify-center py-20 h-[60vh]">
              <View className="w-40 h-40 bg-slate-100 rounded-full items-center justify-center mb-8"><Ionicons name="notifications-off-outline" size={80} color="#cbd5e1" /></View>
              <Text className="text-slate-800 font-black text-lg">Inbox Kosong</Text>
           </View>
        ) : (
          groupedNotifications.map(([title, items]) => (
            <View key={title} className="mb-8">
               <View className="flex-row items-center gap-3 mb-6">
                  <Text className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</Text>
                  <View className="flex-1 h-[1px] bg-slate-200/50" />
               </View>

               {items.map((item) => {
                  const iconData = getIconData(item.type);
                  const IconComp = iconData.comp;
                  return (
                    <TouchableOpacity 
                       key={item.id} 
                       activeOpacity={0.7}
                       onPress={() => handleNotificationPress(item)}
                       className={`p-5 rounded-[2.5rem] mb-5 flex-row items-start gap-4 border ${item.isRead ? 'bg-white/50 border-transparent opacity-60' : 'bg-white border-white shadow-xl shadow-indigo-600/5'}`}
                    >
                       <LinearGradient colors={iconData.colors as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="w-14 h-14 rounded-2xl items-center justify-center shadow-lg"><IconComp name={iconData.icon as any} size={24} color="white" /></LinearGradient>
                       <View className="flex-1 mt-1">
                          <View className="flex-row justify-between items-start mb-1">
                             <Text className={`text-base flex-1 pr-2 ${item.isRead ? 'font-bold text-slate-500' : 'font-black text-slate-900 tracking-tight'}`}>{item.title}</Text>
                             {!item.isRead && (<View className="w-2.5 h-2.5 bg-rose-500 rounded-full ring-4 ring-rose-100" />)}
                          </View>
                          <Text numberOfLines={2} className={`text-[13px] leading-[20px] ${item.isRead ? 'font-medium text-slate-400' : 'font-bold text-slate-500'}`}>{item.message}</Text>
                          
                          {item.type === 'SCHEDULE_EXCHANGE' && !item.isRead && (
                             <View className="flex-row gap-3 mt-4">
                                <TouchableOpacity onPress={() => handleApproveSwap(item.id)} disabled={processingId === item.id} className="bg-indigo-600 px-5 py-2.5 rounded-xl flex-row items-center gap-2">
                                   {processingId === item.id ? <ActivityIndicator size="small" color="white" /> : <><Ionicons name="checkmark-circle" size={14} color="white" /><Text className="text-white text-[10px] font-black uppercase">Setujui</Text></>}
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => markAsRead(item.id)} className="bg-slate-100 px-5 py-2.5 rounded-xl flex-row items-center gap-2 border border-slate-200">
                                   <Ionicons name="close-circle" size={14} color="#64748b" /><Text className="text-slate-500 text-[10px] font-black uppercase">Tolak</Text>
                                </TouchableOpacity>
                             </View>
                          )}

                          <View className="flex-row items-center gap-2 mt-4">
                             <View className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100 flex-row items-center gap-1.5"><Ionicons name="time-outline" size={12} color="#94a3b8" /><Text className="text-[9px] font-black">{format(parseISO(item.createdAt), 'HH:mm • d MMM yyyy', { locale: localeID })}</Text></View>
                             {item.isRead && <Text className="text-[9px] font-black text-emerald-500 uppercase tracking-widest ml-1">Terbaca</Text>}
                          </View>
                       </View>
                    </TouchableOpacity>
                  );
               })}
            </View>
          ))
        )}
      </ScrollView>

      {/* DETAIL MODAL */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={!!selectedNotif}
        onRequestClose={() => setSelectedNotif(null)}
      >
        <View className="flex-1 justify-end bg-slate-900/40">
           <TouchableOpacity 
             activeOpacity={1} 
             onPress={() => setSelectedNotif(null)} 
             className="absolute inset-0" 
           />
           <View className="bg-white rounded-t-[3rem] p-10 shadow-2xl space-y-8 pb-14">
              <View className="w-12 h-1.5 bg-slate-200 rounded-full self-center mb-2" />
              
              {selectedNotif && (
                <>
                  <View className="items-center">
                     <LinearGradient 
                       colors={getIconData(selectedNotif.type).colors as any} 
                       className="w-20 h-20 rounded-[2rem] items-center justify-center shadow-xl shadow-indigo-600/20 mb-6"
                     >
                        {(() => {
                           const Icon = getIconData(selectedNotif.type).comp;
                           return <Icon name={getIconData(selectedNotif.type).icon as any} size={32} color="white" />;
                        })()}
                     </LinearGradient>
                     <Text className="text-2xl font-black text-slate-800 text-center tracking-tight px-4 leading-8">{selectedNotif.title}</Text>
                     <View className="flex-row items-center gap-2 mt-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
                        <Ionicons name="time-outline" size={14} color="#64748b" />
                        <Text className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
                           {format(parseISO(selectedNotif.createdAt), 'EEEE, d MMMM yyyy • HH:mm', { locale: localeID })}
                        </Text>
                     </View>
                  </View>

                  <View className="bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-100">
                     <Text className="text-slate-600 text-lg font-bold leading-relaxed text-center italic">
                        "{selectedNotif.message}"
                     </Text>
                  </View>

                  <TouchableOpacity 
                    onPress={() => setSelectedNotif(null)}
                    className="w-full py-5 bg-indigo-600 rounded-3xl shadow-xl shadow-indigo-600/30 items-center justify-center active:scale-[0.98] transition-all"
                  >
                     <Text className="text-white font-black uppercase tracking-[0.3em]">Tutup Detail</Text>
                  </TouchableOpacity>
                </>
              )}
           </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
