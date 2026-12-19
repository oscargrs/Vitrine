import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOut } from 'react-native-reanimated';

/** Mesmo azul da abertura nativa (app.json → expo-splash-screen). */
const AZUL_ABERTURA = '#2386F0';

/**
 * Continua a abertura nativa (a marca da Vitrine no azul) e some devagar,
 * revelando a loja com um esmaecer curto.
 */
export function Abertura() {
  const [pronta, setPronta] = useState(false);
  const [visivel, setVisivel] = useState(true);

  if (!visivel) return null;

  return pronta ? (
    <Animated.View
      exiting={FadeOut.duration(340).easing(Easing.out(Easing.exp))}
      style={estilos.fundo}
      onLayout={() => setTimeout(() => setVisivel(false), 160)}>
      <Image style={estilos.marca} source={require('@/assets/images/vitrine-marca.png')} />
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => setPronta(true));
      }}
      style={estilos.fundo}>
      <Image style={estilos.marca} source={require('@/assets/images/vitrine-marca.png')} />
    </View>
  );
}

const estilos = StyleSheet.create({
  fundo: {
    ...StyleSheet.absoluteFill,
    backgroundColor: AZUL_ABERTURA,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  marca: { width: 76, height: 76 },
});
