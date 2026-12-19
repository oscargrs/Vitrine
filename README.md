<div align="center">

<img src="catalogo/icones/vitrine.png" width="104" alt="Ícone da Vitrine">

# Vitrine

**A loja dos meus apps para Android: instale e atualize o Pulso, o Clipik e os próximos, direto do GitHub.**

Grátis e de código aberto · Android 8 ou mais novo

### [⬇ Baixar para Android](https://github.com/oscargrs/Vitrine/releases/latest/download/Vitrine-android-arm64.apk)

</div>

---

## Como funciona

- **A lista de apps** é o [`catalogo.json`](catalogo.json), na raiz deste repositório. A Vitrine baixa a lista ao abrir, então um app novo aparece na loja sem precisar de versão nova da Vitrine.
- **As versões e os APKs** vêm da última release de cada app no GitHub. A Vitrine escolhe o APK certo para o processador do celular.
- **Instalar e atualizar** usa o instalador de sessões do Android, o mesmo das lojas. No Android 12 ou mais novo, os apps que a Vitrine instalou se atualizam sem pedir confirmação.
- **A própria Vitrine** também está na lista e se atualiza por ela mesma.

## Como colocar um app na Vitrine

1. Publique uma release no repositório do app com a tag `vX.Y.Z` e um APK por processador, todos com o mesmo padrão de nome:
   `MeuApp-android-arm64.apk`, `MeuApp-android-armeabi-v7a.apk` e `MeuApp-android-x86_64.apk`.
   O `versionName` do app tem que ser o mesmo número da tag (`X.Y.Z`): é por ele que a Vitrine sabe se há versão nova.
2. Ponha um ícone quadrado de 512 px em `catalogo/icones/meuapp.png` (sem cantos arredondados; a Vitrine arredonda).
3. Adicione uma entrada no `catalogo.json`:

```json
{
  "id": "meuapp",
  "nome": "Meu App",
  "pacote": "com.oscargrs.meuapp",
  "repositorio": "oscargrs/MeuApp",
  "apk": "MeuApp-android-{abi}.apk",
  "subtitulo": "Uma linha sobre o app",
  "categoria": "Ferramentas",
  "androidMinimo": 8,
  "chamada": "Título do cartão de destaque",
  "frase": "Uma frase para o cartão de destaque.",
  "descricao": "O texto da página do app. Pode ter várias linhas.",
  "cores": ["#2386F0", "#0A5EC4"],
  "icone": "https://raw.githubusercontent.com/oscargrs/Vitrine/main/catalogo/icones/meuapp.png",
  "capturas": ["https://raw.githubusercontent.com/oscargrs/MeuApp/main/docs/tela.png"]
}
```

4. Dê push. Na próxima vez que alguém abrir a Vitrine, o app aparece.

> **Assinatura:** cada app precisa ser sempre assinado com a mesma chave. Sem isso, o Android não deixa atualizar por cima, e a Vitrine avisa para desinstalar e instalar de novo.

## Para desenvolver

```powershell
npm install
npx tsc --noEmit
npx expo lint
.\scripts\gerar-apk.ps1          # APKs em dist\<versão>\
```

- Expo SDK 58, React Native, expo-router.
- `modules/vitrine-pacotes`: módulo nativo (Kotlin) que lê as versões instaladas e instala pelo `PackageInstaller`.
- `src/lib/loja.tsx`: o estado da loja (lista, releases, instalados, downloads).
- `scripts/gerar-icones.py`: desenha o ícone da Vitrine e gera os ícones da loja.
- As decisões de projeto estão em [DECISOES.md](DECISOES.md).
