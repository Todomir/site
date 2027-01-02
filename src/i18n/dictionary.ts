export type UiDictionary = {
  chrome: {
    nav: {
      home: string;
      about: string;
      projects: string;
      blog: string;
      primary: string;
    };
    settings: string;
    closeSettings: string;
    language: string;
    schemeToggle: string;
    switchToDark: string;
    switchToLight: string;
    soundEffects: string;
    mute: string;
    unmute: string;
    switchLocale: string;
    localeName: {
      en: string;
      "pt-BR": string;
    };
    opensNewTab: string;
    present: string;
    photoStack: {
      roleDescription: string;
      browse: string;
      previous: string;
      next: string;
      keys: string;
      position: string;
    };
    notFound: {
      title: string;
      description: string;
      home: string;
    };
  };
  home: {
    title: string;
    metaDescription: string;
    heading: string;
    beforeDecorated: string;
    fast: string;
    betweenDecorated: string;
    tactile: string;
    beforeTopsort: string;
    topsort: string;
    afterTopsort: string;
    cta: string;
  };
  about: {
    title: string;
    metaDescription: string;
    heading: string;
    lede: string;
    meAlt: string;
    originHeading: string;
    p1: string;
    p2: {
      beforeJsp: string;
      jsp: string;
      jspTooltip: string;
      afterJsp: string;
    };
    p3: string;
    earlyAlt: string;
    earlyCaption: string;
    p4: string;
    p5: string;
    infoJrCaption: string;
    infoJrAlt1: string;
    infoJrAlt2: string;
    p6: string;
    p7: string;
    p8: string;
    topsortCaption: string;
    topsortAlt1: string;
    topsortAlt2: string;
    topsortAlt3: string;
    topsortAlt4: string;
    closeLead: string;
    closeEm: string;
    closeBody: string;
    cta: string;
  };
  letter: {
    greeting: string;
    message: string;
    missingMessage: string;
    email: string;
    emailExample: string;
    missingEmail: string;
    invalidEmail: string;
    send: string;
    sending: string;
    sentLabel: string;
    close: string;
    sent: string;
    failed: string;
    failedClosed: string;
    failedBack: string;
    full: string;
    fullBack: string;
  };
  blog: {
    title: string;
    metaDescription: string;
    intro: string;
    back: string;
  };
  projects: {
    title: string;
    metaDescription: string;
    heading: string;
    intro: string;
    workHeading: string;
    projectsHeading: string;
  };
};
