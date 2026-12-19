import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CartaoDestaque } from '@/components/cartao-destaque';
import { LinhaApp } from '@/components/linha-app';
import { ThemedText } from '@/components/themed-text';
import { Grupo, Secao, Selo, Tela } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dataDeHoje } from '@/lib/formatos';
import { useLoja } from '@/lib/loja';

const VAO = 12;

export default function Vitrine() {
  const tema = useTheme();
  const { width } = useWindowDimensions();
  const { apps, carregando, aviso, recarregar } = useLoja();
  const daVitrine = apps.filter((a) => !a.app.propria);
  // no destaque: primeiro os que têm versão nova, depois os que a pessoa ainda não tem
  const peso = (a: (typeof daVitrine)[number]) =>
    a.situacao === 'atualizar' ? 0 : a.instalado ? 2 : 1;
  const destaques = [...daVitrine].sort((a, b) => peso(a) - peso(b));
  const conteudo = Math.min(width, MaxContentWidth) - Spacing.three * 2;
  // com mais de um app, o próximo cartão aparece um pouco na beira, convidando a deslizar
  const largura = destaques.length > 1 ? conteudo - 28 : conteudo;

  return (
    <Tela
      sobretitulo={dataDeHoje()}
      titulo="Vitrine"
      aoAtualizar={() => void recarregar()}
      atualizando={carregando}>
      {aviso ? (
        <View style={[estilos.aviso, { backgroundColor: tema.backgroundElement }]}>
          <Selo icone={{ ios: 'wifi.slash', android: 'cloud_off' }} cor="textSecondary" />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            {aviso}
          </ThemedText>
        </View>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={largura + VAO}
        disableIntervalMomentum
        // deixa a sombra e o último cartão encostarem na borda da tela
        style={{ marginHorizontal: -Spacing.three }}
        contentContainerStyle={{ paddingHorizontal: Spacing.three, gap: VAO, paddingVertical: 6 }}>
        {destaques.map((item) => (
          <CartaoDestaque key={item.app.id} item={item} largura={largura} />
        ))}
      </ScrollView>

      <Secao titulo="Todos os apps">
        <Grupo recuo={60 + Spacing.three}>
          {daVitrine.map((item) => (
            <LinhaApp key={item.app.id} item={item} />
          ))}
        </Grupo>
      </Secao>

      <ThemedText type="small" themeColor="textSecondary" style={estilos.rodape}>
        Apps gratuitos e de código aberto, baixados direto do GitHub do Oscar.
      </ThemedText>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 16,
  },
  rodape: { textAlign: 'center', paddingHorizontal: Spacing.four },
});
