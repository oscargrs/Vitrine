# Decisões tomadas sem você (18/12/2026)

Você pediu para eu ir decidindo e avisar depois. Tudo aqui pode ser trocado.

## Nome e identidade
- **Nome: Vitrine.** É curto, em português e diz o que é: o lugar onde seus apps ficam expostos. Trocar dá pouco trabalho (`app.json` → `name`, e o texto "Vitrine" nas telas).
- **Pacote Android: `app.vitrine.loja`**, no mesmo formato do Pulso (`app.pulso.saude`).
- **Ícone:** quatro quadrados arredondados (uma grade de apps), brancos e com brilho suave, sobre o degradê do azul do Pulso ao violeta. Um dos quadrados é translúcido, como vidro de vitrine. O ícone é gerado por `scripts/gerar-icones.py`; dá para trocar o desenho ali.
- **Design:** o mesmo do Pulso. Usa as mesmas cores, a fonte Nunito nos títulos, superfícies brancas sobre fundo cinza-azulado, o brilho colorido no topo que muda com a rolagem e os círculos de luz dos painéis. Da App Store vieram a pílula Obter/Atualizar/Abrir, o anel de progresso com o quadradinho de parar, os cartões grandes de destaque, a faixa de números na página do app e "Novidades" com "mais".

## Tecnologia
- **Expo e React Native, como o Pulso, e não Kotlin.** No começo eu tinha sugerido Kotlin, mas você quis o design do Pulso, e reaproveitar o código dele (cores, componentes, atualizador) valeu mais. A parte que só o Android faz ficou num módulo nativo pequeno, em Kotlin, dentro do projeto (`modules/vitrine-pacotes`).
- **Instalação pelo PackageInstaller do Android (por sessão), o mesmo caminho das lojas.** O Pulso e o Clipik abrem o APK no instalador. A Vitrine entrega o APK direto ao sistema, e isso permite duas coisas:
  - saber se a instalação deu certo, foi cancelada ou falhou;
  - **no Android 12 ou mais novo, atualizar sem pedir confirmação os apps que a própria Vitrine instalou.** Quem já tem o Pulso ou o Clipik instalado por fora confirma uma vez, na primeira atualização pela Vitrine. Para isso o app declara a permissão `UPDATE_PACKAGES_WITHOUT_USER_ACTION`: sem ela, o Android 16 ainda pergunta, mesmo para os apps que a Vitrine instalou (vi isso no teste).
- **Para ver quais apps estão instalados**, a Vitrine declara que enxerga os apps com ícone na tela inicial. Não usei a permissão de ver todos os apps (`QUERY_ALL_PACKAGES`), que é mais invasiva. Com isso, um app novo entra na loja sem precisar de versão nova da Vitrine.

## De onde vêm os apps
- **A lista de apps é o arquivo `catalogo.json` na raiz deste repositório.** A Vitrine baixa a lista do GitHub ao abrir. Para pôr um app novo na loja, basta adicionar uma entrada e dar push. A Vitrine também traz uma cópia da lista dentro do app, usada sem internet e até o repositório existir no GitHub.
- **As versões e os APKs vêm das releases de cada app** (a última release publicada). A Vitrine escolhe o APK do processador do celular pelo nome. Por isso cada entrada tem um modelo, como `Pulso-android-{abi}.apk`: é o mesmo padrão que o Pulso e o Clipik já usam.
- **A versão instalada é comparada pelo número da versão** (`1.3.0`), não pelo `versionCode`. É o mesmo número da tag da release, como você já faz.
- **A Vitrine se atualiza por ela mesma.** Ela está na própria lista, marcada com `"propria": true`. Não aparece na vitrine, só em Atualizações quando há versão nova.
- **Limite do GitHub (60 consultas por hora sem login):** com 3 apps, são 3 consultas a cada vez que a loja abre ou que você puxa a tela para atualizar. Não chega perto do limite. Se chegar, a Vitrine mostra o que viu da última vez e avisa.
- **Ícones dos apps:** quadrados de 512 px em `catalogo/icones/`. A Vitrine arredonda os cantos. Os três também vêm dentro do app, para a loja abrir bonita sem internet.

## Telas
- **Duas abas: Vitrine e Atualizações.** A aba Atualizações mostra um número quando há versão nova. Com dois apps, uma aba de busca ou de categorias seria vazia. Quando a lista crescer, dá para adicionar.
- **Vitrine:** a data em cima e o título grande, como na aba Hoje da App Store e na tela Hoje do Pulso. Embaixo, um cartão grande por app, que se passa para o lado, e a lista "Todos os apps".
- **Página do app:** ícone, botão, a faixa com versão, tamanho, Android mínimo e categoria, "Novidades" (as notas da release, sem a tabela "Qual arquivo baixar", que é para quem baixa pelo GitHub), "Histórico de versões", capturas de tela, descrição, informações, links para o GitHub e "Desinstalar".
- **Atualizações:** versões novas com as notas e "Atualizar tudo", os apps atualizados nas últimas duas semanas e os apps instalados.
- **Permissão de instalar apps:** antes de abrir a tela do Android, uma folha explica por que ela é necessária. Ao voltar com a permissão dada, a instalação continua sozinha.

## Assinatura
- **Chave própria, em `%USERPROFILE%\.vitrine`** (`vitrine-release.jks` e a senha em `assinatura.properties`), fora do projeto e do git, como a do Pulso. **Guarde uma cópia dessa pasta.** Sem ela, a Vitrine não consegue se atualizar por cima.

## Build
- `scripts\gerar-apk.ps1` é o do Pulso adaptado. Ele compila numa cópia em `C:\vb` (e a parte em C++ em `C:\vc`) por causa do limite de 260 caracteres do Windows. Os APKs saem em `dist\<versão>\` com os nomes que a própria Vitrine procura: `Vitrine-android-arm64.apk` etc.
