import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BotaoObter } from '@/components/botao-obter';
import { ThemedText } from '@/components/themed-text';
import { Grupo, IconeApp, LinhaInfo, Secao, Tela } from '@/components/ui';
import { FonteTitulo, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fonteDoIcone, historico, type Release } from '@/lib/catalogo';
import { dataCurta, haQuanto, tamanho } from '@/lib/formatos';
import { useApp, useLoja, type AppNaLoja } from '@/lib/loja';

/** Texto que mostra as primeiras linhas e abre com "mais" */
function TextoComMais({ texto, linhas = 4 }: { texto: string; linhas?: number }) {
  const tema = useTheme();
  const [aberto, setAberto] = useState(false);
  const longo = texto.split('\n').length > linhas || texto.length > linhas * 60;
  return (
    <Pressable disabled={!longo} onPress={() => setAberto((a) => !a)} style={{ gap: 2 }}>
      <ThemedText numberOfLines={aberto ? undefined : linhas} style={{ lineHeight: 23 }}>
        {texto}
      </ThemedText>
      {longo && !aberto ? (
        <ThemedText style={{ color: tema.primary, fontWeight: 600 }}>mais</ThemedText>
      ) : null}
    </Pressable>
  );
}

/** Situação embaixo do botão: progresso, confirmação ou erro */
function Situacao({ item }: { item: AppNaLoja }) {
  const { acao, situacao, instalado, release } = item;
  let texto: string | null = null;
  let cor: 'textSecondary' | 'perigo' = 'textSecondary';
  if (acao?.tipo === 'baixando')
    texto = acao.progresso < 0.999 ? `Baixando… ${Math.round(acao.progresso * 100)}%` : 'Instalando…';
  else if (acao?.tipo === 'instalando') texto = 'Instalando…';
  else if (acao?.tipo === 'confirmar') texto = 'Confirme na janela do Android';
  else if (acao?.tipo === 'erro') {
    texto = acao.mensagem;
    cor = 'perigo';
  } else if (situacao === 'atualizar' && instalado && release) texto = `${instalado.versao} → ${release.versao}`;
  else if (situacao === 'abrir' && instalado) texto = 'Instalado';
  else if (situacao === 'indisponivel') texto = 'Ainda sem versão para Android';
  if (!texto) return null;
  return (
    <ThemedText type="small" themeColor={cor} numberOfLines={3}>
      {texto}
    </ThemedText>
  );
}

/** Faixa de números do topo (versão, tamanho, Android, categoria) */
function Faixa({ item }: { item: AppNaLoja }) {
  const tema = useTheme();
  const { app, release } = item;
  const celulas = [
    { rotulo: 'VERSÃO', valor: release?.versao ?? '—', detalhe: release?.data ? haQuanto(release.data) : '' },
    { rotulo: 'TAMANHO', valor: release?.apk ? tamanho(release.apk.tamanho).replace(' MB', '') : '—', detalhe: 'MB' },
    { rotulo: 'ANDROID', valor: `${app.androidMinimo ?? 8}+`, detalhe: 'ou mais novo' },
    { rotulo: 'CATEGORIA', valor: app.categoria.split(' ')[0], detalhe: app.categoria.split(' ').slice(1).join(' ') || ' ' },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -Spacing.three }}>
      <View style={[estilos.faixa, { borderColor: tema.border }]}>
        {celulas.map((c, i) => (
          <View key={c.rotulo} style={[estilos.celula, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderColor: tema.border }]}>
            <ThemedText style={[estilos.celulaRotulo, { color: tema.textSecondary }]}>{c.rotulo}</ThemedText>
            <ThemedText style={[estilos.celulaValor, { color: tema.textSecondary }]} numberOfLines={1}>
              {c.valor}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {c.detalhe}
            </ThemedText>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function Capturas({ urls }: { urls: string[] }) {
  const tema = useTheme();
  if (urls.length === 0) return null;
  return (
    <Secao titulo="Pré-visualização">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={190 + Spacing.three}
        style={{ marginHorizontal: -Spacing.three }}
        contentContainerStyle={{ paddingHorizontal: Spacing.three, gap: Spacing.three }}>
        {urls.map((url) => (
          <Image
            key={url}
            source={{ uri: url }}
            style={[estilos.captura, { backgroundColor: tema.esqueleto, borderColor: tema.border }]}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            accessibilityLabel="Captura de tela"
          />
        ))}
      </ScrollView>
    </Secao>
  );
}

function Historico({ item }: { item: AppNaLoja }) {
  const tema = useTheme();
  const [lista, setLista] = useState<Release[] | null>(null);
  const [estado, setEstado] = useState<'fechado' | 'carregando' | 'aberto' | 'erro'>('fechado');

  async function abrir() {
    if (estado === 'aberto') return setEstado('fechado');
    if (lista) return setEstado('aberto');
    setEstado('carregando');
    try {
      setLista(await historico(item.app));
      setEstado('aberto');
    } catch {
      setEstado('erro');
    }
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <Pressable accessibilityRole="button" onPress={() => void abrir()} hitSlop={8} style={estilos.linhaHistorico}>
        <ThemedText style={{ color: tema.primary, fontWeight: 600 }}>
          {estado === 'aberto' ? 'Esconder o histórico' : 'Histórico de versões'}
        </ThemedText>
        {estado === 'carregando' ? <ActivityIndicator size="small" color={tema.primary} /> : null}
      </Pressable>
      {estado === 'erro' ? (
        <ThemedText type="small" themeColor="perigo">
          Não deu para carregar o histórico agora.
        </ThemedText>
      ) : null}
      {estado === 'aberto' && lista
        ? lista.slice(1).map((r) => (
            <View key={r.tag} style={[estilos.versaoAntiga, { borderColor: tema.border }]}>
              <View style={estilos.versaoCabecalho}>
                <ThemedText style={{ fontWeight: 600 }}>{r.versao}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {dataCurta(r.data)}
                </ThemedText>
              </View>
              {r.notas ? <TextoComMais texto={r.notas} linhas={3} /> : null}
            </View>
          ))
        : null}
    </View>
  );
}

export default function PaginaDoApp() {
  const tema = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useApp(id);
  const { desinstalar } = useLoja();
  if (!item) return <Redirect href="/" />;
  const { app, release, instalado } = item;

  const cabecalho = (
    <View style={estilos.topo}>
      <IconeApp fonte={fonteDoIcone(app)} lado={112} />
      <View style={estilos.topoTexto}>
        <View style={{ gap: 2 }}>
          <ThemedText style={estilos.nome} numberOfLines={2}>
            {app.nome}
          </ThemedText>
          <ThemedText themeColor="textSecondary" numberOfLines={2}>
            {app.subtitulo}
          </ThemedText>
        </View>
        <View style={{ gap: Spacing.two, alignItems: 'flex-start' }}>
          <BotaoObter item={item} estilo="grande" />
          <Situacao item={item} />
        </View>
      </View>
    </View>
  );

  return (
    <Tela voltar cores={app.cores} cabecalho={cabecalho}>
      <Faixa item={item} />

      {release ? (
        <Secao titulo="Novidades">
          <View style={{ gap: Spacing.two }}>
            <View style={estilos.versaoCabecalho}>
              <ThemedText themeColor="textSecondary">Versão {release.versao}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {release.data ? haQuanto(release.data) : ''}
              </ThemedText>
            </View>
            {release.notas ? <TextoComMais texto={release.notas} /> : null}
            <Historico item={item} />
          </View>
        </Secao>
      ) : null}

      <Capturas urls={app.capturas} />

      <Secao titulo="Sobre o app">
        <TextoComMais texto={app.descricao} linhas={5} />
      </Secao>

      <Secao titulo="Informações">
        <Grupo>
          <LinhaInfo rotulo="Desenvolvedor" valor="Oscar" />
          <LinhaInfo rotulo="Categoria" valor={app.categoria} />
          {release?.apk ? <LinhaInfo rotulo="Tamanho" valor={tamanho(release.apk.tamanho)} /> : null}
          <LinhaInfo rotulo="Compatibilidade" valor={`Android ${app.androidMinimo ?? 8} ou mais novo`} />
          {instalado ? <LinhaInfo rotulo="Versão instalada" valor={instalado.versao} /> : null}
          <LinhaInfo rotulo="Preço" valor="Grátis" />
        </Grupo>
      </Secao>

      <Grupo>
        <LinhaInfo
          rotulo="Código-fonte no GitHub"
          icone={{ ios: 'arrow.up.right', android: 'open_in_new' }}
          onPress={() => void WebBrowser.openBrowserAsync(`https://github.com/${app.repositorio}`)}
        />
        {release ? (
          <LinhaInfo
            rotulo="Página da versão"
            icone={{ ios: 'arrow.up.right', android: 'open_in_new' }}
            onPress={() => void WebBrowser.openBrowserAsync(release.pagina)}
          />
        ) : null}
      </Grupo>

      {instalado && !app.propria ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => desinstalar(app.id)}
          style={({ pressed }) => [estilos.remover, { backgroundColor: tema.backgroundElement, opacity: pressed ? 0.7 : 1 }]}>
          <ThemedText style={{ color: tema.perigo, fontWeight: 600 }}>Desinstalar o {app.nome}</ThemedText>
        </Pressable>
      ) : null}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  topo: { flexDirection: 'row', gap: Spacing.three, paddingTop: Spacing.two },
  topoTexto: { flex: 1, justifyContent: 'space-between', gap: Spacing.three },
  nome: { fontFamily: FonteTitulo, fontSize: 26, lineHeight: 32, letterSpacing: -0.2 },
  faixa: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.three,
  },
  celula: { minWidth: 96, alignItems: 'center', paddingHorizontal: Spacing.three, gap: 2 },
  celulaRotulo: { fontSize: 11, lineHeight: 14, fontWeight: 700, letterSpacing: 0.6 },
  celulaValor: { fontFamily: FonteTitulo, fontSize: 21, lineHeight: 27 },
  captura: {
    width: 190,
    height: 190 * (19 / 9),
    borderRadius: Radius.grande,
    borderWidth: StyleSheet.hairlineWidth,
  },
  versaoCabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  linhaHistorico: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  versaoAntiga: { gap: Spacing.one, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
  remover: { minHeight: 52, borderRadius: Radius.grande, alignItems: 'center', justifyContent: 'center' },
});
