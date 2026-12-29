type RawSave = Record<string, unknown>;

/**
 * Migrações descrevem o passado: usam valores fixos, nunca as definições atuais,
 * para continuarem corretas quando o conteúdo mudar.
 */

/** v1 -> v2: prédios passam a ocupar lotes. A v1 só tinha a vila de teste, com um prédio de cada tipo. */
export function addLots(save: RawSave): RawSave {
  const lots: Record<string, string> = {
    pier: 'c2', lumberCamp: 'f1', wheatField: 'p3', mill: 'p4', bakery: 'p2', warehouse: 'p5',
  };
  const state = save.state as { islands: { buildings: { type: string }[] }[] };
  return {
    ...save,
    state: {
      ...state,
      nextBuildingId: 1000,
      islands: state.islands.map((island) => ({
        ...island,
        buildings: island.buildings.map((b) => ({ ...b, lot: lots[b.type], construction: null })),
        clearing: {},
        driftwood: { pieces: 3, steps: 0 },
      })),
    },
  };
}

/**
 * v2 -> v3: chegam moradores, moedas, mercado e objetivos. Vilas antigas recebem 14 moradores,
 * gente suficiente para manter os prédios que já funcionavam, e alguma reserva para começar.
 */
export function addPeopleAndTrade(save: RawSave): RawSave {
  const usual: Record<string, number> = {
    fish: 100, wood: 120, stone: 100, planks: 90, wheat: 120, flour: 90, bread: 90, flax: 100, rope: 60, smokedFish: 60,
  };
  const state = save.state as { step: number; islands: { buildings: object[] }[] };
  return {
    ...save,
    state: {
      ...state,
      rng: (state.step * 2654435761) % 4294967296,
      money: 100_000,
      trade: {
        region: Object.fromEntries(Object.entries(usual).map(([id, q]) => [id, { stock: q * 1000, target: q * 1000 }])),
        autoSell: {},
        contracts: [],
        nextContractId: 1,
        contractSteps: 0,
      },
      goalsDone: [],
      totals: { produced: {}, earned: 0, contracts: 0 },
      islands: state.islands.map((island) => ({
        ...island,
        buildings: island.buildings.map((b) => ({ ...b, level: 1, upgrading: false, priority: false, surplus: 0 })),
        population: { total: 14, satisfaction: 800, mealDebt: 0, growth: 0 },
      })),
    },
  };
}
