export const strings = {
  title: 'Tidelands',
  tagline: 'Um cais, três cabanas e o mar inteiro pela frente.',
  stage: 'Base do projeto: a vila ainda não é jogável.',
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
