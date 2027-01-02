type States<State extends string, Event extends string> = Record<
  State,
  {
    on: Partial<Record<Event, State>>;
    /** May return a cleanup, which runs on the way out of the state. */
    enter?: () => void | (() => void);
  }
>;

/* In one state at a time, and moved only along the arrows it lists: an event the
   current state doesn't name is ignored. An event sent from inside `enter` waits
   for the move it interrupts to finish. */
export function createMachine<State extends string, Event extends string>(
  initial: NoInfer<State>,
  states: States<State, Event>,
  render: (state: State) => void,
) {
  let state: State = initial;
  let leave: void | (() => void);
  let isMoving = false;
  const queue: Event[] = [];

  render(state);

  return {
    get state() {
      return state;
    },
    send(event: Event) {
      queue.push(event);
      if (isMoving) return;
      isMoving = true;
      for (let next = queue.shift(); next; next = queue.shift()) {
        const to = states[state].on[next];
        if (!to) continue;
        leave?.();
        state = to;
        render(state);
        leave = states[state].enter?.();
      }
      isMoving = false;
    },
    stop() {
      leave?.();
      leave = undefined;
    },
  };
}
