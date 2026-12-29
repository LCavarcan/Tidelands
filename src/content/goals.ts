import type { BuildingTypeId } from './buildings';
import type { Amounts, ResourceId } from './resources';

export type GoalCheck =
  | { kind: 'building'; type: BuildingTypeId }
  | { kind: 'population'; amount: number }
  | { kind: 'produced'; resource: ResourceId; amount: number }
  | { kind: 'earned'; amount: number }
  | { kind: 'contracts'; amount: number }
  | { kind: 'level'; amount: number };

export interface GoalDef {
  title: string;
  /** O que o jogador ganha ao entender este passo. */
  hint: string;
  check: GoalCheck;
  reward: { coins?: number; resources?: Amounts };
}

/** Em ordem: cada objetivo apresenta um sistema quando ele passa a fazer falta. */
export const GOALS = {
  lumber: { title: 'Construa um Lenhador', hint: 'Madeira é a base de quase toda obra.', check: { kind: 'building', type: 'lumberCamp' }, reward: { resources: { wood: 15 } } },
  hut: { title: 'Construa uma Cabana', hint: 'Mais moradia atrai moradores, e moradores trabalham.', check: { kind: 'building', type: 'hut' }, reward: { coins: 20 } },
  quarry: { title: 'Construa uma Pedreira', hint: 'Pedra abre as construções maiores.', check: { kind: 'building', type: 'quarry' }, reward: { resources: { stone: 10 } } },
  people10: { title: 'Chegue a 10 moradores', hint: 'Moradia livre e gente satisfeita fazem a vila crescer.', check: { kind: 'population', amount: 10 }, reward: { coins: 20 } },
  market: { title: 'Construa um Mercado', hint: 'Venda o que sobra e compre o que falta.', check: { kind: 'building', type: 'market' }, reward: { coins: 30 } },
  earn50: { title: 'Ganhe 50 moedas com vendas', hint: 'Vender muito do mesmo produto derruba o preço. Varie.', check: { kind: 'earned', amount: 50 }, reward: { resources: { wood: 20 } } },
  sawmill: { title: 'Construa uma Serraria', hint: 'Tábuas servem para obras melhores e melhorias.', check: { kind: 'building', type: 'sawmill' }, reward: { resources: { planks: 10 } } },
  level2: { title: 'Melhore um prédio para o nível 2', hint: 'Ocupa o mesmo lote e produz mais.', check: { kind: 'level', amount: 2 }, reward: { coins: 40 } },
  bread: { title: 'Asse 20 pães', hint: 'Trigo, moinho e padaria: sua primeira cadeia completa.', check: { kind: 'produced', resource: 'bread', amount: 20 }, reward: { coins: 60 } },
  people20: { title: 'Chegue a 20 moradores', hint: 'Comida variada deixa todos mais satisfeitos.', check: { kind: 'population', amount: 20 }, reward: { coins: 60 } },
  warehouse: { title: 'Construa um Armazém', hint: 'Os carregadores recolhem a produção por você.', check: { kind: 'building', type: 'warehouse' }, reward: { coins: 50 } },
  contract: { title: 'Entregue um pedido', hint: 'Pedidos pagam acima do preço do mercado.', check: { kind: 'contracts', amount: 1 }, reward: { coins: 40 } },
  smoked: { title: 'Produza 20 peixes defumados', hint: 'Cada um vale duas refeições.', check: { kind: 'produced', resource: 'smokedFish', amount: 20 }, reward: { coins: 80 } },
  rope: { title: 'Produza 20 cordas', hint: 'As melhorias para o nível 3 precisam de corda.', check: { kind: 'produced', resource: 'rope', amount: 20 }, reward: { coins: 80 } },
  people30: { title: 'Chegue a 30 moradores', hint: 'Cabanas melhores abrigam mais gente no mesmo lote.', check: { kind: 'population', amount: 30 }, reward: { coins: 100 } },
  level3: { title: 'Leve um prédio ao nível 3', hint: 'O dobro do ritmo do nível 1.', check: { kind: 'level', amount: 3 }, reward: { coins: 120 } },
  people40: { title: 'Vila próspera: 40 moradores', hint: 'O fim deste capítulo. O mar vem depois.', check: { kind: 'population', amount: 40 }, reward: { coins: 300 } },
} as const satisfies Record<string, GoalDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type GoalId = keyof typeof GOALS;
export const GOAL_IDS = Object.keys(GOALS) as GoalId[];
export const goalDef = (id: GoalId): GoalDef => GOALS[id];
