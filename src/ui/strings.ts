import { RESOURCES, type ResourceId } from '../content/resources';
import type { BlockReason } from '../engine/core/report';

export const strings = {
  title: 'Tidelands',
  loading: 'Abrindo a vila…',
  stage: 'Etapa de testes do motor: a vila já funciona, mas ainda não dá para construir nem vender.',
  ok: 'Entendi',
  cancel: 'Cancelar',
  stock: {
    title: 'Estoque da ilha',
    of: (cap: string) => `de ${cap}`,
  },
  nature: { title: 'Natureza' },
  buildings: {
    title: 'Construções',
    collect: (qty: string) => `Recolher ${qty}`,
    nothing: 'Nada a recolher',
    pause: 'Pausar',
    resume: 'Retomar',
    perCycle: (time: string) => `a cada ${time}`,
    hauling: (perMinute: number) => `Carregadores levam até ${perMinute} itens por minuto para o estoque.`,
    working: 'Produzindo',
    haulersWorking: 'Trabalhando',
    slowed: (name: string) => `Produzindo devagar: ${name.toLowerCase()} com pouca reserva`,
  },
  absence: {
    title: 'Enquanto você esteve fora',
    away: (time: string) => `Passaram-se ${time}.`,
    capped: (limit: string) => `A vila trabalha sozinha por até ${limit}; depois disso, ela espera você.`,
    produced: 'Produzido',
    consumed: 'Usado na produção',
    stopped: 'O que ficou parado',
    stoppedLine: (name: string, time: string, reason: string) => `${name}: ${time}, ${reason}`,
    nothing: 'Nada foi produzido.',
  },
  save: {
    title: 'Seu progresso',
    auto: 'Salvo automaticamente neste aparelho.',
    failing: 'O progresso não está sendo salvo neste aparelho. Exporte o save para não perdê-lo.',
    export: 'Exportar save',
    import: 'Importar save',
    undo: 'Voltar ao save anterior à importação',
    confirmTitle: 'Trocar o jogo atual por este?',
    confirmDate: (date: string) => `Salvo em ${date}`,
    confirmTime: (time: string) => `Tempo de vila: ${time}`,
    confirmKeep: 'O jogo atual fica guardado, e você pode voltar a ele.',
    confirm: 'Usar este save',
    importFailed: 'Não foi possível gravar o save importado. Seu jogo atual continua igual.',
    errors: {
      'not-a-save': 'Este arquivo não é um save de Tidelands.',
      newer: 'Este save é de uma versão mais nova do jogo. Atualize o jogo e tente de novo.',
      damaged: 'Este save está danificado e não pode ser usado.',
    },
    recovered: 'O último save estava danificado, então recuperamos uma cópia um pouco mais antiga.',
  },
  unusable: {
    newer: 'Seu progresso foi salvo por uma versão mais nova do jogo. Ele está intacto: feche e abra o jogo com internet para atualizar.',
    damaged: 'Não foi possível ler seu progresso nem as cópias de segurança. Exporte os dados antes de recomeçar.',
    export: 'Exportar dados salvos',
    restart: 'Começar uma vila nova',
  },
  otherTab: {
    message: 'Tidelands está aberto em outra aba ou janela.',
    button: 'Jogar aqui',
  },
  offline: {
    preparing: 'Preparando para funcionar sem internet…',
    ready: 'Pronto para jogar sem internet',
    unavailable: 'Este navegador não permite guardar o jogo para uso sem internet.',
  },
  install: {
    button: 'Instalar no aparelho',
    ios: 'Para instalar: toque em Compartilhar e depois em “Adicionar à Tela de Início”.',
    done: 'Instalado neste aparelho',
  },
  update: { message: 'Há uma versão nova.', button: 'Atualizar agora' },
  version: (v: string) => `versão ${v}`,
} as const;

export function describeBlock(reason: BlockReason): string {
  switch (reason) {
    case 'paused':
      return 'pausado por você';
    case 'outputFull':
      return 'sem espaço para guardar a produção';
    case 'depleted':
      return 'reserva natural esgotada';
    default:
      return `falta ${RESOURCES[reason.slice('missing:'.length) as ResourceId].name.toLowerCase()}`;
  }
}
