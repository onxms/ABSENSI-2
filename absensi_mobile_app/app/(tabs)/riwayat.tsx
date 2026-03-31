import { View, Text } from 'react-native';

export default function RiwayatScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-[#f7f9fb]">
      <Text className="font-bold text-xl text-[#0040a1]">Riwayat Kehadiran</Text>
      <Text className="text-slate-500 mt-2">Belum ada data riwayat yang ditampilkan.</Text>
    </View>
  );
}
