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
      "Eu quase desisti de programar por causa de um trabalho de escola em Java. Aprender a web de verdade foi o que me devolveu isso. Como eu cheguei daí até a Topsort.",
    heading: "Eu quase desisti antes de aprender a web.",
    lede: "Eu sou o Abner. Gosto muito de construir sites, e nem sempre foi assim.",
    meAlt: "Abner Rodrigues",
    originHeading: "Como eu cheguei aqui",
    p1: `De lado, e cedo. Eu tinha 13 anos quando comecei o curso técnico no Instituto Federal da Bahia (<abbr title="Instituto Federal da Bahia">IFBA</abbr>), o que significava que eu já escrevia código anos antes de saber se gostava disso.`,
    p2: "Em 2018 restava um projeto para eu me formar. Era um app web para alunos ensinarem uns aos outros: se você era quem entendia trigonometria, eu podia marcar uma hora com você, assistir e te avaliar depois. Eu amava a ideia. Odiei construir. Escrevi a coisa em Java, passei mais de um ano dentro dela, e no fim eu não estava cansado do projeto tanto quanto cansado de programar. Mexer com Java, e Java para a web em especial, quase levou o resto embora.",
    p3: "Aí eu comecei de novo. O mesmo app, dessa vez em React e Node.js, e quatro meses depois estava pronto. Aprender as tecnologias da web de verdade foi o que me devolveu a coisa. Eu sentei no fim gostando do que tinha feito, o que não acontecia há muito tempo. Sites deixaram de ser dever de casa em algum ponto desses quatro meses.",
    earlyAlt:
      "Abner Rodrigues, anos antes, sentado na beira de um penhasco acima de um vale",
    earlyCaption: "Eu, por volta dessa época.",
    p4: `Por alguns anos depois disso fui só eu. Aprendendo sozinho, pegando freelance, decidindo tudo e conferindo com ninguém. Aí entrei na Universidade Federal da Bahia (<abbr title="Universidade Federal da Bahia">UFBA</abbr>) e na InfoJr, e de repente tinha outras pessoas nisso comigo. Alguém lia meu código. Alguém discordava da stack. Descobri que eu sentia falta disso sem saber que era uma coisa da qual se podia sentir falta.`,
    p5: "Acabei liderando lá, o que na prática era ensinar. Revisar o primeiro pull request de alguém, sentar com um membro novo até a coisa clicar, escolher a stack com a qual todo mundo ia ter que viver e ser quem explicava o porquê. Eu fiquei melhor no trabalho no fim, e isso é a metade menor do que eu levei. Anos antes eu tinha construído um app para alunos ensinarem uns aos outros, e na InfoJr descobri que eu queria estar dos dois lados disso.",
    infoJrCaption: "A gente, por volta dessa época.",
    infoJrAlt1:
      "Abner Rodrigues com o time da InfoJr UFBA num gramado, de camisas iguais em volta de um bolo",
    infoJrAlt2:
      "Abner Rodrigues com três colegas da InfoJr num gramado, de braços dados",
    p6: "Eu saí da UFBA quando já estava trabalhando. Fazia ciência da computação, e o currículo ia se afastando cada vez mais do que eu já entregava toda semana. Por um tempo depois disso eu segurei dois empregos ao mesmo tempo, porque eu queria ficar bom mais rápido do que um emprego deixava (e porque eu precisava da grana).",
    p7: `Hoje eu trabalho na <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (abre numa nova aba)</span></a>, no gerenciador de leilão que varejistas e marketplaces usam para rodar anúncios nos próprios sites. É um longo caminho desde um trabalho de escola do qual eu quase desisti, e por baixo ainda é o mesmo ofício: alguém abre uma página, e ela ou parece boa ou não parece.`,
    topsortCaption: "Eu e meus colegas na Topsort.",
    topsortAlt1:
      "O time da Topsort agrupado na frente de um backdrop do Developer Day 2026",
    topsortAlt2:
      "Abner Rodrigues com três colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt3:
      "Abner Rodrigues com dois colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt4:
      "Abner Rodrigues posando com o polegar para cima com um colega no Developer Day da Topsort 2025",
    closeLead: "Eu quase larguei isso antes de encontrar a parte de que eu gosto.",
    closeEm: "Desde então, construo na web.",
    closeBody: "Se você está fazendo alguma coisa para a web, eu gostaria de ouvir.",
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
