import { Tabs, useRouter } from 'expo-router';
import React, { useEffect, useState, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { View, TouchableOpacity, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { useSecurity } from '@/hooks/useSecurity';
import { API_URL } from '@/constants/Config';

const CustomTabBarButton = ({ children, onPress }: any) => (
  <View style={styles.centerButtonContainer}>
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={styles.centerButton}
    >
      <View style={styles.centerButtonInner}>
        <Ionicons name="finger-print" size={32} color="#ffffff" />
        <Text style={styles.centerButtonText}>ABSENSI</Text>
      </View>
    </TouchableOpacity>
  </View>
);

export default function TabLayout() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const { getDeviceId } = useSecurity();
  const checkStarted = useRef(false);

  useEffect(() => {
    if (checkStarted.current) return;
    checkStarted.current = true;

    async function checkDevice() {
      try {
        const id = await getDeviceId();
        if (!id) {
          setIsChecking(false);
          return;
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000); // 10s

        const res = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(id)}`, {
          signal: controller.signal
        });
        clearTimeout(timeout);

        const data = await res.json();

        if (!(res.ok && data.registered)) {
          setTimeout(() => {
            router.replace('/register');
          }, 0);
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          console.warn('Check device request timed out');
        } else {
          console.error('Check failed', err);
        }
        // Even if check fails, we might want to let them see something or try again,
        // but here we just stop the loading state.
      } finally {
        setIsChecking(false);
      }
    }
    checkDevice();
  }, [router]);

  if (isChecking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#0040a1" />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#94a3b8',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          height: Platform.OS === 'ios' ? 90 : 70,
          borderTopWidth: 0,
          elevation: 0,
          paddingBottom: Platform.OS === 'ios' ? 30 : 10,
        },
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '900',
          textTransform: 'uppercase',
        }
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'HOME',
          tabBarIcon: ({ color, focused }) => <Ionicons size={22} name={focused ? "home" : "home-outline"} color={color} />,
        }}
      />
      <Tabs.Screen
        name="izin"
        options={{
          title: 'SCHEDULE',
          tabBarIcon: ({ color, focused }) => <Ionicons size={22} name={focused ? "calendar" : "calendar-outline"} color={color} />,
        }}
      />
      <Tabs.Screen
        name="presensi"
        options={{
          title: '',
          tabBarButton: (props) => (
            <CustomTabBarButton {...props} />
          )
        }}
      />
      <Tabs.Screen
        name="kunjungan"
        options={{
          title: 'KUNJUNGAN',
          tabBarIcon: ({ color, focused }) => <Ionicons size={22} name={focused ? "location" : "location-outline"} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'PROFILE',
          tabBarIcon: ({ color, focused }) => <Ionicons size={22} name={focused ? "person" : "person-outline"} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  centerButtonContainer: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  centerButtonInner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerButtonText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '900',
    marginTop: 2,
    textTransform: 'uppercase',
  }
});
