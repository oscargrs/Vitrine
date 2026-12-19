import * as Application from 'expo-application';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LinhaApp } from '@/components/linha-app';
import { ThemedText } from '@/components/themed-text';
import { Cartao, Grupo, IconeApp, Secao, Tela } from '@/components/ui';
import { FonteTitulo, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fonteDoIcone } from '@/lib/catalogo';
import { haQuanto } from '@/lib/formatos';
import { useLoja, type AppNaLoja } from '@/lib/loja';

const DUAS_SEMANAS = 14 * 86400000;

/** Notas da versão com "mais" para abrir, como na App Store */
function Notas({ texto }: { texto: string }) {
  const tema = useTheme();
  const [aberto, setAberto] = useState(false);
  if (!texto) return null;
  const longo = texto.split('\n').length > 3 || texto.length > 160;
  return (
    <Pressable
      disabled={!longo}
      onPress={() => setAberto((a) => !a)}
      accessibilityRole={longo ? 'button' : undefined}
      accessibilityHint={longo ? (aberto ? 'Mostra menos' : 'Mostra as notas inteiras') : undefined}
      style={estilos.notas}>
      <ThemedText type="small" numberOfLines={aberto ? undefined : 3} style={{ lineHeight: 20 }}>
        {texto}
      </ThemedText>
      {longo ? (
        <ThemedText type="smallBold" style={{ color: tema.primary }}>
          {aberto ? 'menos' : 'mais'}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

function CartaoVersao({ item, quando }: { item: AppNaLoja; quando: string }) {
  const versao = item.release?.versao ?? item.instalado?.versao ?? '';
  return (
    <View style={{ gap: 0 }}>
      <LinhaApp item={item} detalhe={`Versão ${versao} · ${quando}`} />
      <Notas texto={item.release?.notas ?? ''} />
    </View>
  );
}

export default function Atualizacoes() {
  const tema = useTheme();
  const { apps, atualizacoes, carregando, recarregar, obter } = useLoja();
  const [agora] = useState(() => Date.now());
  const pendentes = atualizacoes.filter((a) => a.situacao === 'atualizar' && !a.acao);
  const recentes = apps.filter(
    (a) =>
      a.instalado &&
      !atualizacoes.includes(a) &&
      agora - a.instalado.atualizadoEm < DUAS_SEMANAS &&
      // instalado agora não é "atualizado"
      a.instalado.atualizadoEm - a.instalado.instaladoEm > 60000 &&
      a.release?.versao === a.instalado.versao
  );
  const instalados = apps.filter((a) => a.instalado && !a.app.propria);
  const propria = apps.find((a) => a.app.propria);

  return (
    <Tela titulo="Atualizações" aoAtualizar={() => void recarregar()} atualizando={carregando}>
      {atualizacoes.length > 0 ? (
        <Secao
          titulo="Disponíveis"
          acao={
            pendentes.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => pendentes.forEach((a) => obter(a.app.id))}
                hitSlop={10}>
                <ThemedText style={[estilos.acao, { color: tema.primary }]}>Atualizar tudo</ThemedText>
              </Pressable>
            ) : null
          }>
          <Grupo>
            {atualizacoes.map((item) => (
              <CartaoVersao
                key={item.app.id}
                item={item}
                quando={item.release?.data ? haQuanto(item.release.data) : ''}
              />
            ))}
          </Grupo>
        </Secao>
      ) : (
        <Cartao style={estilos.emDia}>
          <View style={[estilos.check, { backgroundColor: tema.sucesso }]}>
            <SymbolView name={{ ios: 'checkmark', android: 'check' }} size={30} tintColor="#FFFFFF" />
          </View>
          <ThemedText style={estilos.emDiaTitulo}>Tudo em dia</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
            {instalados.length > 0
              ? 'Seus apps estão na versão mais nova. Puxe a tela para baixo para procurar de novo.'
              : 'Quando você instalar um app pela Vitrine, as versões novas aparecem aqui.'}
          </ThemedText>
        </Cartao>
      )}

      {recentes.length > 0 ? (
        <Secao titulo="Atualizados recentemente">
          <Grupo>
            {recentes.map((item) => (
              <CartaoVersao key={item.app.id} item={item} quando={haQuanto(item.instalado!.atualizadoEm)} />
            ))}
          </Grupo>
        </Secao>
      ) : null}

      {instalados.length > 0 ? (
        <Secao titulo="No seu celular">
          <Grupo recuo={60 + Spacing.three}>
            {instalados.map((item) => (
              <LinhaApp key={item.app.id} item={item} detalhe={`Versão ${item.instalado!.versao}`} />
            ))}
          </Grupo>
        </Secao>
      ) : null}

      {propria ? (
        <View style={estilos.sobre}>
          <IconeApp fonte={fonteDoIcone(propria.app)} lado={40} />
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
            Vitrine {Application.nativeApplicationVersion ?? ''}
            {'\n'}Feita pelo Oscar, de código aberto no GitHub.
          </ThemedText>
        </View>
      ) : null}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  acao: { fontSize: 16, lineHeight: 21, fontWeight: 600 },
  notas: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, marginTop: -4, gap: 2 },
  emDia: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  check: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  emDiaTitulo: { fontFamily: FonteTitulo, fontSize: 22, lineHeight: 28 },
  sobre: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
});
