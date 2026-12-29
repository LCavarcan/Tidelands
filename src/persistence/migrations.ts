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
