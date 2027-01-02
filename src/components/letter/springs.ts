/** Seconds to look finished, and how far past the end it goes. */
export const springs = {
  enter: { visualDuration: 0.6, bounce: 0 },
  exit: { visualDuration: 0.4, bounce: 0 },
  /** A drag let go too early to close the letter. */
  settle: { visualDuration: 0.4, bounce: 0.15 },
  /** The page receding behind the letter. */
  page: { visualDuration: 0.5, bounce: 0 },
  text: { visualDuration: 0.15, bounce: 0 },
  icon: { visualDuration: 0.4, bounce: 0.25 },
};
