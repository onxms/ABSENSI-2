import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import 'react-native-reanimated';
import '../global.css';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSecurity } from '@/hooks/useSecurity';
import { API_URL } from '@/constants/Config';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const { getDeviceId } = useSecurity();
  const router = useRouter();
  const checkStarted = useRef(false);

  useEffect(() => {
    if (checkStarted.current) return;
    checkStarted.current = true;

    async function checkDevice() {
      const abortController = new AbortController();
      const timeoutId = setTimeout(() => abortController.abort(), 5000); // 5 second timeout

      try {
        const id = await getDeviceId();
        // Skip check if no ID yet, but allow entry to let user input something
        if (!id) {
          setIsReady(true);
          return;
        }

        const res = await fetch(`${API_URL}/auth/device-check?deviceId=${encodeURIComponent(id)}`, {
          signal: abortController.signal
        });
        clearTimeout(timeoutId);
        
        const data = await res.json();
        
        // Finalize state
        setIsReady(true);

        if (!(res.ok && data.registered)) {
          // Defer navigation
          setTimeout(() => {
            router.replace('/register');
          }, 100);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        console.error('Initial check failed', err);
        setIsReady(true); 
      }
    }
    checkDevice();
  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0040a1" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
