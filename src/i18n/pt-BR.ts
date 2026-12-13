import type { UiDictionary } from "./dictionary";

export const ptBR = {
  chrome: {
    nav: {
      home: "Início",
      about: "Sobre",
      projects: "Projetos",
      blog: "Blog",
      primary: "Principal",
    },
    schemeToggle: "Tema escuro",
    switchLocale: "Mudar idioma",
    localeName: {
      en: "English",
      "pt-BR": "Português",
    },
    opensNewTab: "(abre numa nova aba)",
    present: "Atual",
    photoStack: {
      roleDescription: "pilha de fotos",
      browse: "Navegar pelas fotos",
      previous: "Foto anterior",
      next: "Próxima foto",
      keys: "As setas esquerda e direita trocam as fotos.",
      position: "{current} de {total}",
    },
    notFound: {
      title: "Ixe... Página não encontrada!",
      description:
        "A página que você está procurando não existe ou foi movida. Se você acha que isso é um erro, por favor, entre em contato comigo.",
      home: "Voltar para o início",
    },
  },
  home: {
    title: "abn.ooo",
    metaDescription:
      "Engenheiro de front-end construindo interfaces rápidas e táteis para plataformas de anúncios, vitrines e estúdios pequenos.",
    heading: "Eu construo interfaces que as pessoas realmente sentem.",
    beforeDecorated: "Há mais de cinco anos transformando arquivos de design em",
    fast: "rápidas,",
    tactile: "táteis",
    afterDecorated:
      "aplicações de front-end. Para plataformas de anúncios, vitrines e estúdios pequenos.",
    cta: "Fale comigo",
  },
  about: {
    title: "Sobre",
    metaDescription:
      "Engenheiro de front-end na Topsort. Quase desisti de programar no projeto de formatura em Java, em 2018. Refazer tudo em React e Node.js me manteve na web.",
    heading: "Quase desisti antes de aprender web de verdade.",
    lede: "Sou o Abner, engenheiro de front-end na Topsort. Hoje gosto muito de criar para a web, mas nem sempre foi assim.",
    meAlt: "Abner Rodrigues",
    originHeading: "Como cheguei aqui",
    p1: `Aos 13 anos entrei no curso técnico do Instituto Federal da Bahia (<abbr title="Instituto Federal da Bahia">IFBA</abbr>), então já escrevia código anos antes de saber se gostava daquilo.`,
    p2: "Em 2018 faltava um projeto para eu me formar: um app web para alunos ensinarem uns aos outros. Se você entendia de trigonometria, eu podia marcar uma hora com você, estudar junto e deixar uma avaliação depois. Gostava muito da ideia, mas odiei fazer. Fiz o app em Java, passei mais de um ano nele, e lidar com Java para a web quase me fez desistir de programar.",
    p3: "Aí recomecei do zero. O mesmo app, dessa vez em React e Node.js, e quatro meses depois estava pronto. Pela primeira vez em muito tempo, gostei do que tinha feito. Em algum momento desses quatro meses, fazer sites deixou de ser dever de casa.",
    earlyAlt:
      "Abner Rodrigues, anos antes, sentado na beira de um penhasco sobre um vale",
    earlyCaption: "Eu, nessa época.",
    p4: `Nos anos seguintes trabalhei por conta própria, aprendendo sozinho, pegando freelas e tomando todas as decisões sem ninguém para opinar. Depois entrei na Universidade Federal da Bahia (<abbr title="Universidade Federal da Bahia">UFBA</abbr>) e na InfoJr, e de repente tinha um time comigo. Outras pessoas liam meu código e discordavam da stack. Não sabia o quanto isso fazia falta até trabalhar em equipe.`,
    p5: "Acabei liderando lá, o que na prática significava ensinar: revisar o primeiro pull request de alguém, sentar com quem acabou de entrar até a ficha cair, escolher a stack que o time todo ia usar e explicar o porquê. Saí dali um engenheiro melhor. Anos antes eu tinha feito um app para alunos ensinarem uns aos outros; na InfoJr descobri que queria estar dos dois lados dessa troca.",
    infoJrCaption: "A gente, nessa época.",
    infoJrAlt1:
      "Abner Rodrigues com o time da InfoJr UFBA num gramado, de camisas iguais em volta de um bolo",
    infoJrAlt2:
      "Abner Rodrigues com três colegas da InfoJr num gramado, abraçados pelos ombros",
    p6: "Saí da UFBA quando já estava trabalhando. Fazia ciência da computação, mas o currículo se afastava cada vez mais do que eu já entregava toda semana. Por um tempo segurei dois empregos em paralelo, porque queria evoluir mais rápido do que um só permitia (e porque precisava da grana).",
    p7: `Hoje trabalho na <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (abre numa nova aba)</span></a>, no gerenciador de leilão que varejistas e marketplaces usam para rodar anúncios nos próprios sites. No fundo, continua sendo o mesmo trabalho: alguém abre uma página e ou dá gosto de usar, ou não dá.`,
    topsortCaption: "Eu e meus colegas na Topsort.",
    topsortAlt1:
      "O time da Topsort reunido na frente de um painel do Developer Day 2026",
    topsortAlt2:
      "Abner Rodrigues com três colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt3:
      "Abner Rodrigues com dois colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt4:
      "Abner Rodrigues fazendo joinha com um colega no Developer Day da Topsort 2025",
    closeLead: "Há mais de cinco anos nessa,",
    closeEm: "sigo construindo na web.",
    closeBody: "Se você estiver fazendo um site ou app, me conta.",
    cta: "Me manda uma mensagem",
  },
  blog: {
    title: "Blog",
    metaDescription:
      "Notas sobre o ofício de interface, escritas sobretudo para eu não esquecer.",
    intro:
      "Notas sobre o ofício de interface, escritas sobretudo para eu não esquecer. Posto aqui de vez em quando.",
  },
  projects: {
    title: "Trabalho e projetos",
    metaDescription:
      "Trabalho de produto em tempo integral, mais builds freelance para vitrines e estúdios pequenos.",
    heading: "Trabalho e projetos",
    intro:
      "Trabalho de produto em tempo integral, mais builds freelance para vitrines e estúdios pequenos.",
    workHeading: "Trabalho",
    projectsHeading: "Projetos",
  },
} as const satisfies UiDictionary;
