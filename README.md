# Cômodo

Um BIM residencial bem simplificado, no navegador. Você importa a planta base de uma casa e monta a decoração em cima
dela: móveis, luminárias e pontos elétricos, com a planta em 2D e a vista 3D iluminada lado a lado.

## Rodar

Precisa de Node 22 ou mais novo.

```sh
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes
npm run build    # confere os tipos e gera a pasta dist/
```

A pasta `dist/` é um site estático: serve em qualquer hospedagem.

## Planta base, decoração e versão

- **Planta base**: o que não muda (paredes, aberturas, cômodos, shafts, louças). Vem de um arquivo `.planta.json`.
- **Decoração**: piso, pintura, móveis, luminárias, pontos elétricos e circuitos.
- **Versão**: uma decoração salva em cima de uma planta. Cada planta pode ter várias.
- **Decoração padrão**: opcional, vai dentro do arquivo da planta. Toda versão nova daquela planta começa por ela.

No aplicativo, tudo isso fica em **Plantas e versões**: importar (escolhendo ou arrastando o arquivo), exportar só a
planta ou a planta com a decoração aberta, desenhar uma do zero e escolher a decoração padrão.

## O arquivo da planta

Medidas em centímetros, `x` para a direita e `y` para baixo. O exemplo completo é
[`plantas/apartamento-exemplo.planta.json`](plantas/apartamento-exemplo.planta.json), e os tipos estão em
[`src/modelo/tipos.ts`](src/modelo/tipos.ts).

```jsonc
{
  "formato": "planta-simples/1",
  "nome": "Minha casa",
  "peDireito": 260,
  // linha de centro da parede, de (x1,y1) até (x2,y2), com espessura e
  "paredes": [{ "id": "a", "nome": "Frente", "x1": 0, "y1": 0, "x2": 400, "y2": 0, "e": 10 }],
  // pos = distância do começo da parede. tipo: porta, janela, vidro, guarda ou vao
  "aberturas": [
    { "id": "p", "tipo": "porta", "parede": "a", "pos": 100, "l": 80, "h": 210, "dobradica": "inicio", "lado": 1 },
  ],
  // área interna, em um ou mais retângulos (l = largura, p = profundidade)
  "comodos": [{ "id": "s", "nome": "Sala", "tipo": "sala", "areas": [{ "x": 5, "y": 5, "l": 390, "p": 290 }] }],
  // shaft ou sanca
  "blocos": [],
  // louças e bancadas: x,y é o centro, r o ângulo, t o tipo no catálogo
  "fixos": [{ "id": "f", "t": "fxlav", "n": "Lavatório", "x": 40, "y": 30, "r": 0, "w": 60, "d": 41 }],
  // opcional
  "decoracaoPadrao": { "nome": "Básica", "piso": "c", "acab": {}, "itens": [], "circuitos": [] },
}
```

Tipos de cômodo: `sala`, `quarto`, `escritorio`, `cozinha`, `servico`, `banheiro`, `varanda` e `circulacao`.
O arquivo é conferido na importação, e o que estiver errado aparece em português.

## Estrutura

```
plantas/            plantas base que já vêm no aplicativo
src/
  modelo/           tipos, validação e leitura dos arquivos. Não conhece a tela
  geometria/        paredes, cômodos, alcance da luz, encaixe, folgas e conflitos
  catalogo/         peças por classe, com medidas; modelos 3D em modelos/
  eletrica/         regras e sugestão de pontos
  cena/             vista 3D em WebGL: malha, sombras e câmera
  planta2d/         planta em SVG
  estado/           dados abertos, histórico (desfazer) e gravação
  armazenamento/    onde os dados ficam: banco do Claude ou navegador
  acoes/            o que a pessoa faz: colocar peça, abrir versão, importar planta
  interacao/        mouse, toque e teclado
  ui/               barra, painéis dos módulos, propriedades e biblioteca de plantas
  main.ts           liga tudo
testes/
```

`modelo`, `geometria`, `catalogo` e `eletrica` não dependem do navegador, por isso são testados direto.

## Como fazer

- **Incluir outra planta no aplicativo**: salve o arquivo em `plantas/nome.planta.json`. Os testes conferem se ela é
  válida. A que abre na primeira visita é `PLANTA_INICIAL`, em `src/plantas.ts`.
- **Criar um móvel**: acrescente uma linha em `src/catalogo/pecas.ts` (tipo, nome, medidas) e o modelo 3D em
  `src/catalogo/modelos/`. Os modelos são funções que se ajustam às medidas.
- **Salvar em outro lugar**: implemente a interface `Armazenamento` (`src/armazenamento/tipos.ts`) e escolha-a em
  `conectar`, em `src/estado/gravacao.ts`.

## Próximos passos

Ainda não existem, mas a estrutura já prevê:

- **Mostrar só um ambiente**: cada cômodo tem id e contorno. Falta filtrar paredes e peças em `src/cena/malha.ts`.
- **Andar pela casa em primeira pessoa**: criar outra classe que implemente `Camera` (`src/cena/camera.ts`), com
  perspectiva. As paredes já saem como segmentos (`G.segs`), que servem para não atravessá-las.

## Limites

As sugestões elétricas e as contas de luz são para planejar, e não substituem um projeto elétrico.
