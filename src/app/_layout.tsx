import { Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Abertura } from '@/components/abertura';
import { AvisoPermissao } from '@/components/aviso-permissao';
import { LojaProvider } from '@/lib/loja';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const esquema = useColorScheme();
  // fonte dos títulos; enquanto carrega, a abertura ainda cobre a tela
  useFonts({ Nunito_700Bold, Nunito_800ExtraBold });
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LojaProvider>
        <ThemeProvider value={esquema === 'dark' ? DarkTheme : DefaultTheme}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false, animation: 'ios_from_right' }} />
          <AvisoPermissao />
          <Abertura />
        </ThemeProvider>
      </LojaProvider>
    </GestureHandlerRootView>
  );
}
