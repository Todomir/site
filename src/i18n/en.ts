import type { UiDictionary } from "./dictionary";

export const en = {
  chrome: {
    nav: {
      home: "Home",
      about: "About",
      projects: "Projects",
      blog: "Blog",
      primary: "Primary",
    },
    schemeToggle: "Dark theme",
    switchLocale: "Change language",
    localeName: {
      en: "English",
      "pt-BR": "Português",
    },
    opensNewTab: "(opens in a new tab)",
    present: "Present",
    photoStack: {
      roleDescription: "photo stack",
      browse: "Browse photos",
      previous: "Previous photo",
      next: "Next photo",
      keys: "Left and right arrows switch photos.",
      position: "{current} of {total}",
    },
    notFound: {
      title: "Oh no! Page not found!",
      description:
        "It seems that the page you are looking for does not exist or has been moved. If you think this is an error, please contact me.",
      home: "Back to home",
    },
  },
  home: {
    title: "abn.ooo",
    metaDescription:
      "Front-end engineer building fast, tactile interfaces for ad platforms, storefronts and small studios.",
    heading: "I build interfaces people actually feel.",
    beforeDecorated: "Over five years turning design files into",
    fast: "fast,",
    tactile: "tactile",
    afterDecorated:
      "front-end applications. For ad platforms, storefronts and small studios.",
    cta: "Get in touch",
  },
  about: {
    title: "About",
    metaDescription:
      "Front-end engineer at Topsort. I almost quit programming over a 2018 Java graduation project, rebuilt it in React and Node.js, and stayed on the web.",
    heading: "I almost quit before I learned the web.",
    lede: "I'm Abner, a front-end engineer at Topsort. I enjoy building for the web, and that wasn't always true.",
    meAlt: "Abner Rodrigues",
    originHeading: "How I got here",
    p1: `At 13 I started a technical course at the Federal Institute of Bahia (<abbr title="Federal Institute of Bahia">IFBA</abbr>), which meant I was writing code years before I knew whether I liked it.`,
    p2: "By 2018 I had one project left to graduate: a web app for students to teach each other. If you understood trigonometry, I could book an hour with you, go through it together, and leave a review afterwards. I loved the idea and hated building it. I wrote it in Java, spent over a year on it, and Java for the web nearly made me quit programming altogether.",
    p3: "Then I started over. Same app, this time in React and Node.js, and four months later it was done. For the first time in a long while, I liked what I had made. Somewhere in those four months, websites stopped being homework.",
    earlyAlt:
      "Abner Rodrigues, years earlier, sitting on a cliff edge above a valley",
    earlyCaption: "Me, around then.",
    p4: `For a few years after that I worked solo, teaching myself, taking freelance jobs, and making every call without a second opinion. Then I got into the Federal University of Bahia (<abbr title="Federal University of Bahia">UFBA</abbr>) and joined InfoJr, and suddenly I had teammates. People read my code and disagreed about the stack. I hadn't realized how much I was missing that until I had it.`,
    p5: "I ended up leading there, which mostly meant teaching: reviewing someone's first pull request, sitting with a new member until it clicked, choosing the stack we'd all have to live with, and explaining why. I became a better engineer by the end of it. Years earlier I had built an app so students could teach each other; at InfoJr I found out I wanted to be on both sides of that.",
    infoJrCaption: "Us, around then.",
    infoJrAlt1:
      "Abner Rodrigues with the InfoJr UFBA team on a lawn, in matching shirts around a cake",
    infoJrAlt2:
      "Abner Rodrigues with three InfoJr teammates on a lawn, arms around each other",
    p6: "I left UFBA once I was working. I was in computer science, and the curriculum kept drifting further from what I was already shipping every week. For a while I held two jobs at once, because I wanted to get good faster than one job would let me (and because I needed the cash).",
    p7: `Now I work at <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (opens in a new tab)</span></a>, on the auction manager that retailers and marketplaces use to run ads on their own sites. It's still the same job: someone opens a page, and it either feels good or it doesn't.`,
    topsortCaption: "Me and my colleagues at Topsort.",
    topsortAlt1:
      "The Topsort team grouped in front of a Developer Day 2026 backdrop",
    topsortAlt2:
      "Abner Rodrigues with three colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt3:
      "Abner Rodrigues with two colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt4:
      "Abner Rodrigues posing with a thumbs up with a colleague at Topsort Developer Day 2025",
    closeLead: "Over five years in,",
    closeEm: "I'm still building on the web.",
    closeBody: "Working on a site or web app? I'd like to hear about it.",
    cta: "Send me a message",
  },
  blog: {
    title: "Blog",
    metaDescription:
      "Notes on interface craft, mostly written to stop myself forgetting.",
    intro:
      "Notes on interface craft, mostly written to stop myself forgetting. I'll post here occasionally.",
  },
  projects: {
    title: "Work & projects",
    metaDescription:
      "Full-time product work, plus freelance builds for storefronts and small studios.",
    heading: "Work & projects",
    intro:
      "Full-time product work, plus freelance builds for storefronts and small studios.",
    workHeading: "Work",
    projectsHeading: "Projects",
  },
} as const satisfies UiDictionary;
