export type Locale = 'pt' | 'en'

/** Texto em dois tons: a primeira parte em preto, a continuação em cinza. */
export type Duo = [string, string]

export type Dictionary = {
  meta: { title: string; description: string }
  nav: {
    skip: string
    menu: string
    work: string
    services: string
    about: string
    contact: string
    language: string
    newTab: string
    themeLight: string
    themeDark: string
  }
  hero: { title: Duo; cta: string; work: string }
  work: {
    calendar: { text: Duo; link: string; alt: string }
    checkout: {
      text: Duo
      link: string
      alt: string
      items: [string, string, string]
      stock: (n: number) => string
      total: string
      /** título e detalhe de cada momento da venda */
      pix: Duo
      paid: Duo
      note: Duo
      /** o que a venda resolveu sozinha */
      settled: [Duo, Duo, Duo]
    }
    notch: {
      text: Duo
      link: string
      player: Record<
        'open' | 'play' | 'pause' | 'back' | 'next' | 'shuffle' | 'repeat' | 'seek' | 'spotify',
        string
      >
    }
  }
  services: {
    title: Duo
    items: [Duo, Duo, Duo, Duo]
    night: { label: string; events: [string, string, string][] }
    search: { query: string; results: [string, string][] }
    sales: { label: string; days: string[] }
    craft: {
      name: string
      line: string
      plans: [string, string, string]
      price: string
      per: string
      action: string
      notes: { photo: string; name: string; plans: string[]; price: string; action: string }
    }
  }
  about: { photo: string; text: Duo; body: string; facts: [string, string][] }
  contact: { title: Duo; write: string; copy: string; copied: string }
  footer: { pause: string; play: string }
}

export const EMAIL = 'guilhermecoelhomuller@gmail.com'

export const LINKS = {
  calendar: 'https://calendar.muller.sh',
  checkout: 'https://cgmcheckout.com',
  notch: 'https://github.com/coder-muller/light-notch',
}

export const socials = [
  { label: 'GitHub', href: 'https://github.com/coder-muller', handle: 'coder-muller' },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/guilherme-cmuller',
    handle: 'guilherme-cmuller',
  },
  { label: 'Instagram', href: 'https://instagram.com/coder.muller', handle: '@coder.muller' },
]

const pt: Dictionary = {
  meta: {
    title: 'Guilherme Müller, software sob medida para empresas',
    description:
      'Desenvolvedor de sistemas, aplicativos e sites sob medida. Müller Calendar, CGM Checkout e Light Notch.',
  },
  nav: {
    skip: 'Pular para o conteúdo',
    menu: 'Seções',
    work: 'Trabalhos',
    services: 'Serviços',
    about: 'Sobre',
    contact: 'Contato',
    language: 'Switch to English',
    newTab: 'abre em nova aba',
    themeLight: 'Ativar modo claro',
    themeDark: 'Ativar modo escuro',
  },
  hero: {
    title: [
      'Desenvolvo sistemas, aplicativos e sites para empresas.',
      'Do primeiro desenho ao uso no dia a dia.',
    ],
    cta: 'Vamos conversar',
    work: 'Ver trabalhos',
  },
  work: {
    calendar: {
      text: [
        'Müller Calendar.',
        'A agenda da equipe em um só lugar, com acesso por membro e o histórico de cada evento.',
      ],
      link: 'calendar.muller.sh',
      alt: 'Müller Calendar em uso: um cursor arrasta um evento, muda o calendário dele e cria outro',
    },
    checkout: {
      text: [
        'CGM Checkout.',
        'Venda no balcão, estoque e nota fiscal em um só sistema, feito para o varejo brasileiro.',
      ],
      link: 'cgmcheckout.com',
      alt: 'Uma venda no CGM Checkout: três produtos são lidos, o cliente paga com Pix e a NFC-e é autorizada.',
      items: ['Café em grãos 500 g', 'Pão de queijo, 6 un.', 'Suco de uva 1 L, 2 un.'],
      stock: (n) => `${n} em estoque`,
      total: 'Total',
      pix: ['Pague com Pix', 'Aguardando o pagamento'],
      paid: ['Pago', 'Pix recebido'],
      note: ['Venda concluída', 'Exemplo sem valor fiscal'],
      settled: [
        ['Pagamento recebido', 'Pix, na hora'],
        ['Estoque atualizado', '9 unidades a menos'],
        ['NFC-e autorizada', 'Nº 214, série 1'],
      ],
    },
    notch: {
      text: [
        'Light Notch.',
        'O Spotify no notch do MacBook. Nativo, leve e de código aberto. Pode mexer, este funciona.',
      ],
      link: 'Ver no GitHub',
      player: {
        open: 'Abrir o player',
        play: 'Tocar',
        pause: 'Pausar',
        back: 'Voltar',
        next: 'Próxima',
        shuffle: 'Embaralhar',
        repeat: 'Repetir',
        seek: 'Posição da música',
        spotify: 'Abrir no Spotify',
      },
    },
  },
  services: {
    title: ['O que faço.', 'Quatro jeitos de tirar trabalho da sua frente.'],
    items: [
      ['Automação.', 'O que hoje depende de planilha e retrabalho passa a andar sozinho.'],
      ['Produto digital.', 'Do protótipo ao produto completo, com cadastro, planos e cobrança.'],
      ['Site.', 'Páginas rápidas, bonitas e fáceis de encontrar no Google.'],
      ['Painel.', 'Os números da empresa em um só lugar, prontos para a hora de decidir.'],
    ],
    night: {
      label: 'Enquanto você dorme',
      events: [
        ['22:48', 'Pedido 214 recebido', 'Loja virtual'],
        ['23:05', 'Nota fiscal emitida', 'R$ 1.280,00'],
        ['01:30', 'Estoque atualizado', '38 itens'],
        ['03:12', 'Pagamento conferido', 'Pix'],
        ['05:40', 'Relatório enviado', 'Para a equipe'],
        ['06:55', 'Clientes avisados', '12 entregas de hoje'],
      ],
    },
    search: {
      query: 'padaria perto de mim',
      results: [
        ['Pão da Esquina', 'Pães, bolos e café'],
        ['Empório do Trigo', 'Pão artesanal no bairro'],
        ['Padaria Sol', 'Aberta agora. Encomende pelo site'],
      ],
    },
    sales: { label: 'Vendas do dia', days: ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] },
    craft: {
      name: 'Café Aurora',
      line: 'Grãos frescos todo mês, na sua porta.',
      plans: ['Mensal', 'Trimestral', 'Anual'],
      price: 'R$ 59',
      per: 'por mês',
      action: 'Assinar',
      notes: {
        photo: 'foto bem grande!',
        name: 'nome da marca',
        plans: ['mês', '3 meses', 'ano'],
        price: 'preço',
        action: 'botão assinar',
      },
    },
  },
  about: {
    photo: 'Retrato de Guilherme Müller',
    text: ['Guilherme Müller,', 'desenvolvedor'],
    body: 'Há mais de três anos desenvolvo sistemas para empresas de diferentes tamanhos. Meu trabalho é entender o problema, propor a solução mais adequada e entregar algo que a sua equipe consiga usar desde o primeiro dia.',
    facts: [
      ['Projetos entregues', '10+'],
      ['Clientes atendidos', '500+'],
      ['Produtos', 'Müller Calendar, CGM Checkout e Light Notch'],
      ['Ferramentas', 'TypeScript, React, Next.js, Node.js, PostgreSQL e Swift'],
    ],
  },
  contact: {
    title: [
      'Vamos conversar.',
      'Conte o que a sua empresa precisa e eu respondo com uma proposta.',
    ],
    write: 'Escrever para mim',
    copy: 'Copiar email',
    copied: 'Email copiado',
  },
  footer: { pause: 'Pausar animações', play: 'Retomar animações' },
}

const en: Dictionary = {
  meta: {
    title: 'Guilherme Müller, custom software for businesses',
    description:
      'Developer of custom systems, apps and websites. Müller Calendar, CGM Checkout and Light Notch.',
  },
  nav: {
    skip: 'Skip to content',
    menu: 'Sections',
    work: 'Work',
    services: 'Services',
    about: 'About',
    contact: 'Contact',
    language: 'Mudar para português',
    newTab: 'opens in a new tab',
    themeLight: 'Switch to light mode',
    themeDark: 'Switch to dark mode',
  },
  hero: {
    title: [
      'I build systems, apps and websites for businesses.',
      'From the first sketch to everyday use.',
    ],
    cta: 'Let’s talk',
    work: 'See the work',
  },
  work: {
    calendar: {
      text: [
        'Müller Calendar.',
        'The whole team’s schedule in one place, with access per member and the history of every event.',
      ],
      link: 'calendar.muller.sh',
      alt: 'Müller Calendar in use: a cursor drags an event, changes its calendar and creates another',
    },
    checkout: {
      text: [
        'CGM Checkout.',
        'Counter sales, stock and invoices in one system, made for Brazilian retail.',
      ],
      link: 'cgmcheckout.com',
      alt: 'A CGM Checkout sale: three products are scanned, the customer pays with Pix and the invoice is authorized.',
      items: ['Coffee beans 500 g', 'Cheese bread, 6 pcs', 'Grape juice 1 L, 2 pcs'],
      stock: (n) => `${n} in stock`,
      total: 'Total',
      pix: ['Pay with Pix', 'Waiting for payment'],
      paid: ['Paid', 'Pix received'],
      note: ['Sale complete', 'Sample with no fiscal value'],
      settled: [
        ['Payment received', 'Pix, instantly'],
        ['Stock updated', '9 units out'],
        ['Invoice authorized', 'No. 214, series 1'],
      ],
    },
    notch: {
      text: [
        'Light Notch.',
        'Spotify in the MacBook notch. Native, light and open source. Go ahead, this one works.',
      ],
      link: 'View on GitHub',
      player: {
        open: 'Open the player',
        play: 'Play',
        pause: 'Pause',
        back: 'Back',
        next: 'Next',
        shuffle: 'Shuffle',
        repeat: 'Repeat',
        seek: 'Song position',
        spotify: 'Open in Spotify',
      },
    },
  },
  services: {
    title: ['What I do.', 'Four ways to take work off your plate.'],
    items: [
      ['Automation.', 'What depends on spreadsheets and rework today starts running by itself.'],
      ['Digital product.', 'From prototype to finished product, with sign-up, plans and billing.'],
      ['Website.', 'Fast, good-looking pages that are easy to find on Google.'],
      ['Dashboard.', 'Your company’s numbers in one place, ready when it’s time to decide.'],
    ],
    night: {
      label: 'While you sleep',
      events: [
        ['22:48', 'Order 214 received', 'Online store'],
        ['23:05', 'Invoice issued', 'R$ 1,280.00'],
        ['01:30', 'Stock updated', '38 items'],
        ['03:12', 'Payment checked', 'Pix'],
        ['05:40', 'Report sent', 'To the team'],
        ['06:55', 'Clients notified', '12 deliveries today'],
      ],
    },
    search: {
      query: 'bakery near me',
      results: [
        ['Corner Bread', 'Bread, cakes and coffee'],
        ['Wheat Emporium', 'Artisan bread nearby'],
        ['Padaria Sol', 'Open now. Order on the website'],
      ],
    },
    sales: { label: 'Sales of the day', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    craft: {
      name: 'Café Aurora',
      line: 'Fresh beans every month, at your door.',
      plans: ['Monthly', 'Quarterly', 'Yearly'],
      price: 'R$ 59',
      per: 'per month',
      action: 'Subscribe',
      notes: {
        photo: 'really big photo!',
        name: 'brand name',
        plans: ['month', '3 months', 'year'],
        price: 'price',
        action: 'subscribe button',
      },
    },
  },
  about: {
    photo: 'Portrait of Guilherme Müller',
    text: ['Guilherme Müller,', 'developer'],
    body: 'For more than three years I have been building systems for companies of every size. My job is to understand the problem, propose the right solution and deliver something your team can use from day one.',
    facts: [
      ['Projects delivered', '10+'],
      ['Clients served', '500+'],
      ['Products', 'Müller Calendar, CGM Checkout and Light Notch'],
      ['Tools', 'TypeScript, React, Next.js, Node.js, PostgreSQL and Swift'],
    ],
  },
  contact: {
    title: ['Let’s talk.', 'Tell me what your company needs and I’ll reply with a proposal.'],
    write: 'Write to me',
    copy: 'Copy email',
    copied: 'Email copied',
  },
  footer: { pause: 'Pause animations', play: 'Resume animations' },
}

export const dictionaries: Record<Locale, Dictionary> = { pt, en }
