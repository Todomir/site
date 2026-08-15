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
      "I almost quit programming over a school project in Java. Learning the web properly is what gave it back. How I got from there to Topsort.",
    heading: "I almost quit before I learned the web.",
    lede: "I'm Abner. I like building websites a lot and that wasn't always true.",
    meAlt: "Abner Rodrigues",
    originHeading: "How I got here",
    p1: `Sideways, and early. I was 13 when I started a technical course at the Federal Institute of Bahia (<abbr title="Federal Institute of Bahia">IFBA</abbr>), which meant I was writing code years before I knew whether I liked it.`,
    p2: "By 2018 I had one project left to graduate. It was a web app for students to teach each other: if you were the one who understood trigonometry, I could book an hour with you, sit through it, and leave you a review afterwards. I loved the idea of it. I hated building it. I wrote the thing in Java, spent more than a year inside it, and by the end I wasn't tired of the project so much as tired of programming. Messing with Java, and Java for the web especially, almost took the whole thing away from me.",
    p3: "Then I started over. Same app, this time in React and Node.js, and four months later it was done. Learning web technologies properly is what gave me the thing back. I sat there at the end of it actually liking what I had made, which had not happened in a very long time. Websites stopped being homework somewhere in those four months.",
    earlyAlt:
      "Abner Rodrigues, years earlier, sitting on a cliff edge above a valley",
    earlyCaption: "Me, around then.",
    p4: `For a few years after that it was just me. Teaching myself, taking freelance work, deciding everything and checking it with nobody. Then I got into the Federal University of Bahia (<abbr title="Federal University of Bahia">UFBA</abbr>) and joined InfoJr, and suddenly there were other people in it with me. Someone read my code. Someone disagreed about the stack. It turned out I had been missing that without knowing it was a thing I could miss.`,
    p5: "I ended up leading there, which mostly meant teaching. Reviewing somebody's first pull request, sitting with a new member until the thing clicked, choosing the stack we'd all have to live with and then being the one to explain why. I was better at the work by the end of it, and that is the smaller half of what I got. Years earlier I had built an app so students could teach each other, and at InfoJr I found out I wanted to be on both sides of that.",
    infoJrCaption: "Us, around then.",
    infoJrAlt1:
      "Abner Rodrigues with the InfoJr UFBA team on a lawn, in matching shirts around a cake",
    infoJrAlt2:
      "Abner Rodrigues with three InfoJr teammates on a lawn, arms around each other",
    p6: "I left UFBA once I was working. I was in computer science, and the curriculum kept drifting further from what I was already shipping every week. For a while after that I held two jobs at once, because I wanted to get good faster than one job would let me (and because I needed the cash).",
    p7: `Now I work at <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (opens in a new tab)</span></a>, on the auction manager that retailers and marketplaces use to run ads on their own sites. It's a long way from a school project I almost walked away from, and it's still the same job underneath: someone opens a page, and it either feels good or it doesn't.`,
    topsortCaption: "Me and my colleagues at Topsort.",
    topsortAlt1:
      "The Topsort team grouped in front of a Developer Day 2026 backdrop",
    topsortAlt2:
      "Abner Rodrigues with three colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt3:
      "Abner Rodrigues with two colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt4:
      "Abner Rodrigues posing with a thumbs up with a colleague at Topsort Developer Day 2025",
    closeLead: "I nearly gave this up before I found the part I love.",
    closeEm: "I've been building on the web ever since.",
    closeBody: "If you're making something for the web, I'd like to hear about it.",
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
