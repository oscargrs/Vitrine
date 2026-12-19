import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { useLoja } from '@/lib/loja';

export default function Abas() {
  const esquema = useColorScheme();
  const cores = Colors[esquema === 'dark' ? 'dark' : 'light'];
  const { atualizacoes } = useLoja();
  const pendentes = atualizacoes.filter((a) => a.situacao === 'atualizar').length;

  return (
    <NativeTabs
      backgroundColor={cores.backgroundElement}
      indicatorColor={cores.backgroundSelected}
      badgeBackgroundColor={cores.primary}
      labelStyle={{ selected: { color: cores.text } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Vitrine</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="apps" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="atualizacoes">
        <NativeTabs.Trigger.Label>Atualizações</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="arrow.down.circle.fill" md="downloading" />
        {/* com texto, "hidden" é ignorado; sem texto e sem "hidden", vira uma bolinha */}
        <NativeTabs.Trigger.Badge hidden={pendentes === 0}>
          {pendentes > 0 ? String(pendentes) : undefined}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
