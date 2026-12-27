# Cômodo3D

Um BIM residencial bem simplificado, no navegador. Você importa a planta base de uma casa e monta a decoração em cima
dela: móveis, luminárias e pontos elétricos, com a vista 3D iluminada e a planta em 2D, uma de cada vez ou lado a lado.

## Rodar

Precisa de Node 22 ou mais novo.

```sh
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes
npm run build    # confere os tipos e gera a pasta dist/
```

A pasta `dist/` é um site estático: serve em qualquer hospedagem.

No Netlify, vincule o repositório ao site em **Project configuration > Developer settings > Continuous deployment >
Repository**. O [`netlify.toml`](netlify.toml) já traz o resto: cada mudança na `main` roda os testes, gera a `dist/` e
publica.

A imagem que aparece quando alguém manda o link (no WhatsApp, por exemplo) é [`public/previa.jpg`](public/previa.jpg), uma
só para o site todo. Ela precisa do endereço completo do site, que o build lê da variável `URL`. O Netlify já a define; em
outra hospedagem, use `URL=https://seu-site npm run build`. Sem ela, o site funciona igual, só que sem a prévia.

## Planta base e decorações

- **Planta base**: o que não muda (paredes, aberturas, cômodos, shafts, louças). Vem de um arquivo `.planta.json`.
- **Decoração**: o que se põe em um cômodo: piso, pintura, móveis, luminárias e pontos elétricos.
- **Pronta**: decoração que vem no aplicativo. Não muda. **Editar** cria uma cópia dela, que é da pessoa, só para aquele
  cômodo.
- **Montagem**: a decoração escolhida para cada cômodo. Cada planta tem uma.
- **Estilo**: decorações prontas que combinam. Quando um estilo tem todos os cômodos, a barra de cima aplica na casa
  toda de uma vez. Os que não têm (hardware e teclados mecânicos) aparecem só nos cômodos em que existem.

- **Layout**: outro arranjo dos móveis dentro do mesmo estilo e do mesmo cômodo. Por enquanto só o industrial tem mais de
  um, na sala, no escritório, na suíte e na cozinha. Trocar de layout é como trocar de decoração: a montagem guarda o id.
- **Comparar**: em **Decoração**, com um cômodo aberto, põe dois layouts dele lado a lado, em 3D ou na planta, com preço,
  passagem mais estreita, piso livre, tomadas e os móveis que mudam. Também serve para as decorações da pessoa e os
  outros estilos. A passagem é a largura do maior círculo que vai das portas até a cama, o sofá, o guarda-roupa e o mais
  que se usa no cômodo ([`src/geometria/passagem.ts`](src/geometria/passagem.ts)).
- **Cena de luz**: quais spots acendem, e com que brilho, para um uso do cômodo (filme, jantar, café). Aparece em
  **Decoração** e em **Iluminação**, e só serve para ver: não muda a decoração nem pede para salvar.

O aplicativo vem com três plantas: **Apartamento com sacada**, que abre na primeira visita, **Apartamento sem sacada** e
**Apartamento térreo**, que se adicionam em **Plantas**. As três têm os mesmos estilos, cada um com os móveis arrumados
para o espaço dela.

O módulo **Decoração** mostra as opções de cada cômodo. Em **Plantas** dá para importar (escolhendo ou arrastando o
arquivo), exportar só a planta ou a planta com a decoração aberta e desenhar uma do zero. A decoração que vem dentro do
arquivo de uma planta (`decoracaoPadrao`) aparece como mais um estilo dela.

## Salvar

Nada é gravado sozinho: **Salvar** (ou Ctrl+S) grava tudo o que mudou, e **Descartar** volta ao que estava salvo. Enquanto
houver mudança sem salvar, a barra avisa e o navegador pergunta antes de fechar a página. Um rascunho fica no navegador,
então quem fechar sem salvar encontra as mudanças na volta, ainda por salvar. A lógica está em
[`src/estado/gravacao.ts`](src/estado/gravacao.ts).

Quem usou o aplicativo quando as versões eram da casa toda não perde nada: elas são divididas por cômodo na primeira
abertura (`src/modelo/migrar.ts`).

## Link

O endereço da página acompanha o que está na tela, para mandar a alguém: `#/planta/estilo/comodo/layout`, como em
`#/apartamento-com-sacada/industrial/escritorio/mesa-no-meio`. Com a casa toda na tela, é `#/planta/estilo`, e os cômodos
que fogem do estilo vêm depois do `?`. Só as plantas e decorações que vêm no aplicativo entram no link, porque as da
pessoa ficam no navegador dela. Quem abre vê a decoração como uma mudança por salvar: nada do que tinha se perde. O
formato está em [`src/modelo/link.ts`](src/modelo/link.ts), e quem abre e atualiza, em
[`src/acoes/link.ts`](src/acoes/link.ts).

## O arquivo da planta

Medidas em centímetros, `x` para a direita e `y` para baixo. O exemplo completo é
[`plantas/apartamento-com-sacada.planta.json`](plantas/apartamento-com-sacada.planta.json), e os tipos estão em
[`src/modelo/tipos.ts`](src/modelo/tipos.ts).

```jsonc
{
  "formato": "planta-simples/1",
  "nome": "Minha casa",
  "peDireito": 260,
  // opcional, para o sol: para onde o norte aponta no desenho (0 = para cima, 90 = para a direita), a cidade,
  // com o fuso em horas do UTC, e as partes do prédio em volta que fazem sombra (z = base, para andares de cima; h = topo)
  "norte": 0,
  "lugar": { "nome": "Brasília", "lat": -15.78, "lon": -47.93, "fuso": -3 },
  "vizinhos": [{ "x": 0, "y": -600, "l": 400, "p": 500 }],
  // linha de centro da parede, de (x1,y1) até (x2,y2), com espessura e
  "paredes": [{ "id": "a", "nome": "Frente", "x1": 0, "y1": 0, "x2": 400, "y2": 0, "e": 10 }],
  // pos = distância do começo da parede. tipo: porta, janela, vidro, guarda ou vao
  "aberturas": [
    { "id": "p", "tipo": "porta", "parede": "a", "pos": 100, "l": 80, "h": 210, "dobradica": "inicio", "lado": 1 },
  ],
  // área interna, em um ou mais retângulos (l = largura, p = profundidade). tomadas = quantas a obra entrega (opcional)
  "comodos": [
    { "id": "s", "nome": "Sala", "tipo": "sala", "tomadas": 3, "areas": [{ "x": 5, "y": 5, "l": 390, "p": 290 }] },
  ],
  // shaft ou sanca
  "blocos": [],
  // louças e bancadas: x,y é o centro, r o ângulo, t o tipo no catálogo
  "fixos": [{ "id": "f", "t": "fxlav", "n": "Lavatório", "x": 40, "y": 30, "r": 0, "w": 60, "d": 41 }],
  // opcional: vistas de frente, a partir de uma linha. "lado": -1 olha para o outro lado
  "cortes": [{ "id": "k", "nome": "Parede da TV", "x1": 0, "y1": 130, "x2": 300, "y2": 130, "lado": 1 }],
  // opcional: nome do arquivo de decorações prontas que servem nesta planta
  "colecao": "minha-casa",
  // opcional
  "decoracaoPadrao": { "nome": "Básica", "piso": "c", "acab": {}, "itens": [], "circuitos": [] },
}
```

Tipos de cômodo: `sala`, `quarto`, `escritorio`, `cozinha`, `servico`, `banheiro`, `varanda` e `circulacao`.
O arquivo é conferido na importação, e o que estiver errado aparece em português.

## Cômodo isolado e cortes

Escolher um cômodo na barra mostra só ele, na planta e no 3D. Um corte é uma linha com nome: ela abre, no lugar do 3D,
a vista de frente do que está entre a linha e a parede do fundo, nos cômodos que atravessa. Fora da casa, mostra a
fachada. Os cortes ficam na planta base, então valem para todas as decorações. Quem faz as duas coisas é
[`src/geometria/recorte.ts`](src/geometria/recorte.ts), que devolve uma geometria menor para as mesmas vistas.

## Pintura

O módulo **Pintura** é da decoração de cada cômodo. Escolha a tinta e clique na parede, no 3D ou na planta, ou
pinte o cômodo todo de uma vez. Cada lado da parede tem a sua cor, e uma parede que passa por vários cômodos muda de cor
em cada um. Em `acab`, a chave é `parede@comodo` (`parede@` é o lado de fora); uma chave só com o id da parede vale para
os dois lados. As tintas estão em [`src/catalogo/tintas.ts`](src/catalogo/tintas.ts).

## Andar pela casa

O botão **Andar** entra na casa em primeira pessoa: WASD ou setas andam, Shift corre, o mouse olha e Esc sai. Paredes,
janelas, portas fechadas, guarda-corpo e móveis com mais de 1,20 m barram; os baixos não, para ninguém ficar preso.
Com o módulo Pintura aberto, o clique pinta a parede da mira. No celular, arraste para olhar e use o círculo para andar.
O movimento está em [`src/geometria/caminhar.ts`](src/geometria/caminhar.ts), e os controles, em
[`src/interacao/andar.ts`](src/interacao/andar.ts).

## Análises

**Análises** junta as contas sobre a casa pronta, uma aba para cada: Sol, Conforto, Conta de luz e Robô. O botão volta à
última aba aberta. A aba Sol acende o sol no desenho, e sair dela devolve a luz de antes. Uma análise nova é mais uma
entrada em `ANALISES`, em [`src/ui/rotulos.ts`](src/ui/rotulos.ts), e o seu painel em `src/ui/paineis/`.

## Sol

O botão **Sol** ilumina a casa com o sol de um dia e de uma hora: no 3D, com sombra de paredes, teto e móveis, e na planta,
como manchas no piso. **Passar o dia** anima do nascer ao pôr do sol. A aba **Sol**, em **Análises**, tem a cidade, o norte e os
horários em que entra sol direto por cada abertura. Sem o campo `lugar`, a cidade é a
capital mais provável pelo fuso do aparelho. Enquanto a planta não traz o campo `norte`, ele é suposto como o alto
do desenho, e a bússola na barra fica amarela.

A posição do sol está em [`src/sol/posicao.ts`](src/sol/posicao.ts) e a entrada pelas aberturas, em
[`src/sol/incidencia.ts`](src/sol/incidencia.ts). No 3D, a cena é desenhada antes do ponto de vista do sol
([`src/cena/sombra.ts`](src/cena/sombra.ts)). Outros prédios só entram na conta se
estiverem em `vizinhos`; árvores e nuvens não entram. A grade do guarda-corpo faz sombra só no 3D: a mancha na planta, os
horários e o conforto térmico contam a abertura como livre.

## Pessoa

O botão **Pessoa** põe uma figura de 1,75 m na cena, para dar noção de tamanho. Ela senta na cadeira ou no sofá do cômodo
aberto, ou fica em pé no lugar mais livre. É só para ver: não entra na decoração nem atrapalha os avisos.

## Robô aspirador

A aba **Robô**, em **Análises**, mostra quanto do piso um robô aspirador limpa com a decoração que está na tela, em quanto tempo,
embaixo de que móveis ele não entra e a comparação entre modelos. Na planta, verde é o que ele limpa e vermelho é piso
livre em que ele não chega. Sem base na decoração, a aba supõe uma no melhor lugar que achar
([`src/geometria/doca.ts`](src/geometria/doca.ts)). A base também é um móvel do catálogo, em Área de serviço.

A conta está em [`src/geometria/robo.ts`](src/geometria/robo.ts): divide o piso em quadradinhos de 2 cm, tira o que o
modelo 3D de cada peça tem abaixo da altura do robô (pés, bases) e segue da base até onde o diâmetro dele passa. O tempo
é a área limpa vezes 1,2 a 1,6 minuto por m² nos que têm mapa, faixa dos testes do Vacuum Wars. Nos que não têm, vale 2,8
a 4,3, que é uma estimativa. Os modelos e as medidas deles estão em [`src/catalogo/robos.ts`](src/catalogo/robos.ts).

## Tomadas que faltam

Em **Elétrica**, cada cômodo mostra quantas tomadas a decoração pede, quantas a planta traz (`tomadas`, no cômodo) e
quantas faltam. Os cartões de **Decoração** mostram o que falta em cada opção. A conta sai dos aparelhos, não dos pontos
desenhados, que são sugestão: os que ficam a até 1,20 m uns dos outros dividem um ponto, até 1270 VA, e os fortes têm o
seu. Ela só compara quantidades, porque a posição das tomadas da obra não é conhecida. Está em
[`src/eletrica/necessidade.ts`](src/eletrica/necessidade.ts).

## Marcenaria, pedra e vidro

Não são módulos à parte: são classes do catálogo de móveis, para não haver mais uma tela para aprender.

- **Marcenaria**: o armário é uma caixa com divisórias. Nas propriedades aparece a frente dele; toque em um vão para
  dividir em pé ou deitado e escolher se ele tem porta ou é vazado. As divisões ficam em `arm`, em proporção, então
  acompanham o armário quando ele muda de tamanho. As contas estão em
  [`src/modelo/marcenaria.ts`](src/modelo/marcenaria.ts).
- **Pedra e vidro**: bancada, vidro divisório e box são peças comuns que esticam. Quem tem o sinal `e` no catálogo ganha
  duas pontas para puxar na planta. Uma bancada de pedra em cima da pia da planta base toma o lugar dela no desenho.
- Clicar de novo em uma peça já selecionada passa para a que está embaixo dela.
- **Saída de ar** é uma peça fixa da planta, e um móvel a menos de 30 cm da frente dela gera aviso.

## Conforto térmico

A aba **Conforto**, em **Análises**, estima a temperatura de cada cômodo por estação, com e sem ar-condicionado, o tamanho do aparelho
em BTU/h e quanto ajudam cortina, película e janela aberta. A conta está em [`src/conforto/`](src/conforto) e repete um
dia típico, de 15 em 15 minutos, até a casa entrar no ritmo:

- **Clima** (`clima.ts`): médias mensais de máxima, mínima e horas de sol. Por enquanto há uma cidade; outra é mais uma
  entrada em `CLIMAS`, e enquanto ela não existe vale a mais perto, com aviso na tela.
- **Casa** (`modelo.ts`): paredes, vidros, cortinas, portas e vãos entre cômodos. A varanda conta como rua.
- **Materiais** (`materiais.ts`): em **Planta**, em Construção, ou no arquivo, em `construcao`
  (`externas`, `internas`, `cor`, `vidro`, `acima`, `abaixo`). Uma parede pode ter o seu `mat`, e `"divisa": "vizinho"`
  diz que do outro lado há outro apartamento ou corredor. O que faltar é suposto, e a tela diz que é.
- **Onde vai ar**: sala, quarto e escritório aceitam ar-condicionado, a não ser que o cômodo diga `"ar": false`. Para
  esses, a tela mostra o que ajuda sem ar próprio e até onde chega o ar dos quartos com as portas abertas.

Serve para comparar opções. Os fatores de cortina, película e vento são valores usuais, e ninguém mediu a casa.

## Conta de luz

A aba **Conta de luz**, em **Análises**, estima o gasto do mês em cada estação, por aparelho, e deixa trocar o uso: horas de ar e de
ventilador por cômodo, minutos de banho, horas de computador e assim por diante. A conta está em
[`src/energia/`](src/energia):

- **Aparelhos** (`conta.ts`): computador, TV, luzes e aparelhos de cozinha saem da decoração. Geladeira, máquina de lavar
  e ventilador entram sempre. Os tempos de uso sugeridos são suposições.
- **Ar-condicionado**: o calor que ele tira vem da simulação do conforto, em um dia típico, dividido pela eficiência do
  aparelho (IDRS, da etiqueta). Só entram os cômodos que aceitam ar. Para o que não aceita, a tela compara o ar dos
  quartos, de portas abertas, com um ventilador.
- **Tarifa** (`tarifa.ts`): residencial da Energisa MS, com impostos. Para outra distribuidora, troque o valor na tela.

O que a pessoa informa fica na montagem da planta, em `conta`, só com o que é diferente do sugerido.

## Orçamento

O **Resumo** soma o preço dos móveis, eletros e luminárias, na casa toda e por cômodo, e cada decoração mostra o total
dela. Os preços são estimados e ficam em [`src/catalogo/precos.ts`](src/catalogo/precos.ts): os que vieram de loja ou
tabela estão separados dos palpites, que aparecem marcados na tela. Por peça, por metro ou por m², conforme o caso.

A pessoa pode trocar o preço de uma peça, no Resumo ou nas propriedades dela, mesmo em decoração pronta. O preço anotado
vale para a mesma peça com as mesmas medidas, em qualquer decoração, e a setinha ↺ volta ao estimado. Ele é salvo à parte,
em `precos`, e entra no botão **Salvar** como o resto.

## Estrutura

```
public/             ícones, prévia do link e manifesto, copiados como estão
arte/               imagens dos quadros, e o ícone em icone/
plantas/            plantas base que já vêm no aplicativo, e as decorações prontas delas
src/
  modelo/           tipos, validação e leitura dos arquivos. Não conhece a tela
  geometria/        paredes, cômodos, alcance da luz, encaixe, folgas e conflitos
  catalogo/         peças por classe, com medidas; modelos 3D em modelos/
  sol/              posição do sol, cidades e entrada de luz pelas aberturas
  conforto/         clima, materiais e temperatura dos cômodos
  energia/          tarifa e consumo de cada aparelho
  eletrica/         regras e sugestão de pontos
  cena/             vista 3D em WebGL: malha, sombras e câmera
  planta2d/         planta em SVG
  estado/           dados abertos, histórico (desfazer) e gravação
  armazenamento/    onde os dados ficam: banco do Claude ou navegador
  acoes/            o que a pessoa faz: colocar peça, aplicar decoração, importar planta
  interacao/        mouse, toque e teclado
  ui/               barra, painéis dos módulos, propriedades e biblioteca de plantas
  main.ts           liga tudo
testes/
```

`modelo`, `geometria`, `catalogo`, `sol` e `eletrica` não dependem do navegador, por isso são testados direto.

## Como fazer

- **Incluir outra planta no aplicativo**: salve o arquivo em `plantas/nome.planta.json`. Os testes conferem se ela é
  válida, e ela aparece em **Plantas**, em "Prontas para adicionar". A que abre na primeira visita é `PLANTA_INICIAL`,
  em `src/plantas.ts`.
- **Trazer mais decorações prontas**: acrescente em `plantas/nome.decoracoes.json`, com o mesmo nome da planta. Cada uma
  é de um cômodo e de um estilo; nas peças, o que faltar vale o do catálogo. Os testes conferem se tudo cabe, se há
  tomada por perto e se dá para chegar à cadeira e à cama. O formato está em `src/prontas.ts`.
  Para dar outro layout a um estilo, repita `comodo`, `estilo` e `nome` e acrescente `layout`, com o nome dele. O id sai
  desse nome (`sala/industrial/mesa-para-quatro`), então mudar o nome solta quem já escolheu o layout. `com` aponta o
  layout de outro cômodo que completa este. Em `cenas`, `luz` leva do id da luminária ao brilho, de 0 a 1: um número, ou
  um por spot no trilho. A luminária que não está na cena fica apagada.
  Quando um cômodo é igual ao de outra planta, `herda` usa as decorações dela sem copiar, como o térreo faz.
- **Criar um móvel**: acrescente uma linha em `src/catalogo/pecas.ts` (tipo, nome, medidas) e o modelo 3D em
  `src/catalogo/modelos/`. Os modelos são funções que se ajustam às medidas.
- **Criar um quadro**: ponha a imagem em `arte/` e siga o [arte/README.md](arte/README.md), que também guarda a origem de
  cada uma.
- **Mudar o ícone**: as peças e as cores estão em `arte/icone/gerar.mjs`. `node arte/icone/gerar.mjs` refaz
  `public/icone.svg` e `arte/icone/icone-app.svg`. Os PNG de `public/` são esse segundo, exportado em 180, 192 e 512 px.
- **Salvar em outro lugar**: implemente a interface `Armazenamento` (`src/armazenamento/tipos.ts`) e escolha-a em
  `conectar`, em `src/estado/gravacao.ts`.

## Limites

As sugestões elétricas e as contas de luz e de calor são para planejar, e não substituem um projeto elétrico.
