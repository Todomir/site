import { author } from "@/lib/site";
import type { UiDictionary } from "./dictionary";
import { formatYears } from "./experience";

const years = formatYears("pt-BR");

export const ptBR = {
  chrome: {
    nav: {
      home: "Início",
      about: "Sobre",
      projects: "Projetos",
      blog: "Blog",
      primary: "Principal",
    },
    settings: "Ajustes",
    closeSettings: "Fechar ajustes",
    language: "Idioma",
    schemeToggle: "Tema escuro",
    switchToDark: "Usar tema escuro",
    switchToLight: "Usar tema claro",
    soundEffects: "Efeitos sonoros",
    mute: "Silenciar sons",
    unmute: "Ativar sons",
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
    title: "Abner Rodrigues, Design & Product Engineer",
    metaDescription:
      "Abner Rodrigues atua no front-end, criando produtos web e sites rápidos e táteis entre design engineering e product engineering. Atualmente na Topsort, trabalhando no Auction Manager, Toppie e T-Brain.",
    heading: "Eu construo produtos que as pessoas realmente sentem.",
    beforeDecorated: `Há ${years} anos no front-end, criando produtos web e sites`,
    fast: "rápidos",
    betweenDecorated: "e",
    tactile: "táteis",
    beforeTopsort:
      "entre design engineering e product engineering. Atualmente na",
    topsort: "Topsort",
    afterTopsort: ", trabalhando no Auction Manager, Toppie e T-Brain.",
    cta: "Fale comigo",
  },
  about: {
    title: "Sobre Abner Rodrigues",
    metaDescription:
      "Como Abner Rodrigues passou de um projeto de formatura em Java ao front-end, design engineering e product engineering na Topsort.",
    heading: "Quase desisti antes de aprender web de verdade.",
    lede: "Sou o Abner, engenheiro de front-end na Topsort atuando entre design engineering e product engineering. Hoje gosto muito de criar para a web, mas nem sempre foi assim.",
    meAlt: author,
    originHeading: "Como cheguei aqui",
    p1: `Aos 13 anos entrei no curso técnico do Instituto Federal da Bahia (<abbr title="Instituto Federal da Bahia">IFBA</abbr>), então já escrevia código anos antes de saber se gostava daquilo.`,
    p2: {
      beforeJsp:
        "Em 2018 faltava um projeto para eu me formar: um app web para alunos ensinarem uns aos outros. Se você entendia de trigonometria, eu podia marcar uma hora com você, estudar junto e deixar uma avaliação depois. Gostava muito da ideia, mas odiei fazer. Fiz o app em Java com",
      jsp: "JSP",
      jspTooltip:
        "JavaServer Pages. Templates HTML com código Java misturado no meio.",
      afterJsp:
        "e passei mais de um ano nele. Até hoje eu <em>odeio</em> JSP com todas as minhas forças. Brigar com aquilo quase me fez desistir de programar.",
    },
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
    p6: `A InfoJr era voluntária e, na maior parte, páginas de marketing, onde eu já era quem ensinava. Foi na <a href="https://www.kmee.com.br" target="_blank" rel="noopener noreferrer">KMEE<span class="sr-only"> (abre numa nova aba)</span></a> que minha carreira começou a tomar forma, em projetos pagos e enterprise. Como quase todo o time trabalhava com templates do Odoo e eu era o único front-end com base de design, assumi a interface de ponta a ponta: desenhava do zero e transformava telas de ERP em apps web. Isso me obrigou a crescer rápido. No painel de cozinha em tempo real do TGI Fridays, precisei entregar zero travamentos e zero inconsistências com React obrigatório, mesmo havendo ferramentas melhores. Passei boa parte do projeto jogando o trabalho direto para o DOM, até o React virar quase um jeito de usar JSX como linguagem de template. Entre esse desafio e o Astromart, aprendi a escalar aplicações web, afiei minha intuição de performance e passei a me orgulhar de verdade do jeito como eu resolvia problemas.`,
    p7: `Nessa época saí da UFBA. Fazia ciência da computação, mas o currículo já não batia com o que eu queria nem com o que eu entregava toda semana. A essa altura eu já estava só meio período na KMEE, então peguei um segundo emprego em paralelo na <a href="https://cleveradvertising.com" target="_blank" rel="noopener noreferrer">Clever Advertising<span class="sr-only"> (abre numa nova aba)</span></a>. Os dois eram remotos durante a pandemia, e eu queria evoluir mais rápido do que um só permitia (e precisava da grana). Foi lá que comecei a construir design systems. Eles tinham um front-end funcional em PHP e Phalcon e queriam migrar para React enquanto modernizavam a UI. Ali precisei ir além de criar telas e começar a montar sistemas. Minha prioridade principal passou a ser manter a consistência e deixar os novos componentes fáceis de usar.`,
    p8: `Atualmente trabalho na <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (abre numa nova aba)</span></a>, atuando no Auction Manager, onde marketplaces rodam anúncios nos próprios sites, no Toppie, onde marcas e agências gerenciam campanhas entre varejistas, e no T-Brain, a camada de inteligência de comércio para busca e recomendações. Além do trabalho de produto em tempo integral, sigo criando sites e projetos próprios. No fundo, continua sendo o mesmo trabalho: alguém abre uma página e ou dá gosto de usar, ou não dá.`,
    topsortCaption: "Eu e meus colegas na Topsort.",
    topsortAlt1:
      "O time da Topsort reunido na frente de um painel do Developer Day 2026",
    topsortAlt2:
      "Abner Rodrigues com três colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt3:
      "Abner Rodrigues com dois colegas no Developer Day da Topsort, com crachás de palestrante e staff",
    topsortAlt4:
      "Abner Rodrigues fazendo joinha com um colega no Developer Day da Topsort 2025",
    closeLead: `Há ${years} anos nessa,`,
    closeEm: "sigo construindo na web.",
    closeBody:
      "Se quiser trocar ideia sobre um produto, site ou interface, me manda um oi.",
    cta: "Me manda uma mensagem",
  },
  letter: {
    greeting: "Oi, Abner!",
    message: "Mensagem",
    missingMessage: "Escreva uma mensagem antes de enviar.",
    email: "Seu e-mail",
    emailExample: "voce@email.com",
    missingEmail: "Deixe seu e-mail para eu responder.",
    invalidEmail: "Use um e-mail como voce@email.com.",
    send: "Enviar mensagem",
    sending: "Enviando",
    sentLabel: "Enviada",
    close: "Fechar",
    sent: "Valeu, recebi sua mensagem.",
    failed: "Não deu para enviar. Tente de novo.",
    failedClosed: "Não enviada. Reabrir a mensagem",
    failedBack: "Sua mensagem não foi enviada. Volte uma página para recuperar o texto.",
    full: "Já chegaram mensagens demais hoje. Tente amanhã.",
    fullBack: "Já chegaram mensagens demais hoje, e a sua não foi enviada. Volte uma página para recuperar o texto.",
  },
  blog: {
    title: "Blog de Abner Rodrigues",
    metaDescription:
      "Textos de Abner Rodrigues sobre front-end, design engineering e product engineering.",
    intro:
      "Notas sobre design engineering e product engineering, escritas sobretudo para eu não esquecer o que funcionou e o que cortei.",
    back: "Voltar ao blog",
  },
  projects: {
    title: "Trabalho e projetos de Abner Rodrigues",
    metaDescription:
      "Trabalho de Abner Rodrigues com front-end e product engineering na Topsort, além de sites e projetos web como Agradinho, Astromart e Leonardo Nutrition.",
    heading: "Trabalho e projetos",
    intro:
      "Trabalho em tempo integral com front-end e product engineering na Topsort, além de sites e projetos próprios.",
    workHeading: "Trabalho",
    projectsHeading: "Projetos",
  },
} as const satisfies UiDictionary;
