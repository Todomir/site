---
id: guide-web-animations-usability
title: "Web animations: a guide to not driving your users to insanity"
description: "What I learned about motion, performance, and accessibility after shipping an animated Fibonacci-grid hero that slowed down my own site."
date: "2024-01-17"
tags:
  - UX
  - Web dev
  - Animations
  - Performance
thumbnail:
  src: ../../covers/vertigo.png
  alt: A dizzy orange character raises a hand to ward off spinning browser windows.
---

Nobody has ever left a website because a fade was too subtle. People leave because the page stutters, because scrolling stopped doing what scrolling does, or because something slid in front of the paragraph they were trying to read for the third time.

Animation is the easiest thing on a page to overdo and the hardest to catch yourself overdoing. One well-timed motion feels as satisfying as [beating Tetris](https://www.nytimes.com/2024/01/03/arts/tetris-beat-blue-scuti.html). Firing six of them at once turns a page into a chore.

## The janky hero animation I shipped

I learned this on the first version of this site. It opened with a staggered hero animation on page load: a Fibonacci-sequence grid with elements sliding in, growing, and moving. I thought it looked great until I watched it on a mid-range phone and started asking why it was so slow. Why it was so choppy. Why it was so... _janky_.

A janky animation can't hold a steady framerate, so it drops frames and stutters across the screen. Most of the time, it asks for more work than the device can finish in the few milliseconds between frames: oversized images, a heavy `filter: blur()`, complex SVG paths, or physics simulations.

![A stack of interface elements on a phone flattens the orange character beneath it.](../../web-animations/overloaded-phone.png)

My Fibonacci grid ran straight into that problem: too many elements animating all at once, right at page load. The animation meant to pull visitors in slowed down their first impression instead. On a hero section that hurts even more, because it's the first thing anyone sees, and slow page loads quickly cost you visitors[^1].

A few habits keep motion from dragging a page down:

- Size images for the layout and drop the resolution wherever you can get away with it, especially on animated elements.
- Avoid animating properties that force the browser to redo layout or paint (`top`, `left`, `bottom`, `right`, `width`, `height`, `filter`). Reach for `transform` and `opacity` instead.
- Build an interface that works on a slow device first, then layer motion on top.
- Test on slower hardware and slower connections, not only on the machine you built it on.
- When an animation feels janky, don't shrug it off. Open the DevTools Performance tab and find what's blowing the frame budget. Twenty minutes in there teaches you a lot.

On older or slower hardware, heavy animations can make a working page practically unusable.

## Motion is an accessibility problem

If someone has told their operating system they want less motion, believe them. That preference reaches the browser as `prefers-reduced-motion`, and respecting it starts with a single media query.

Vestibular disorders, which affect the inner ear and the brain, can turn on-screen motion into dizziness, nausea, and disorientation. Rapidly flashing animations can trigger photosensitive epilepsy. Even non-flashing UI animations can raise mental load and distract people trying to scan or search a page, with autistic users affected more strongly[^2].

## Leave the scroll alone

Scroll hijacking is when a site overrides the browser's default scrolling. Scrolling down shifts an element around instead of moving the page, say, or a vertical page suddenly starts moving sideways.

It grates because scrolling is the one interaction everybody already knows. When you take that predictability away, the page feels broken. Imagine a book where turning a page sometimes sends you back three pages and sometimes skips a chapter.

Assistive technologies rely on standard scroll behavior to navigate a page, so breaking it puts the biggest burden on the people who need predictable navigation most.

![The character drags the scrollbar down, but the page pulls it sideways.](../../web-animations/sideways-scroll.png)

Scroll-driven animation still has a place when it stays out of the browser's way:

- **Keep native scroll in charge**: tie effects to scroll progress without intercepting wheel or touch input, so people move through the page at their own pace.
- **Test across inputs**: scrolling behaves differently across devices, browsers, and hardware. Check a trackpad, a mouse wheel, and a phone.
- **Leave a way back to ordinary scrolling**: opt into scroll-driven effects under `prefers-reduced-motion: no-preference` (or fall back to a static layout under `reduce` without hiding content), and add an in-page toggle on heavier scroll experiences.

## Animations should do a job

The animations worth keeping do real work. They show what changed, where something came from or went, make a wait clear, or help you follow a multi-step flow.

I think web animation has more in common with games than with film. In a movie, the timeline runs whether you like it or not. On the web, the visitor controls the pace, choosing where to go and what to skip, and the interface has to respond.

An animation on the web isn't a sequence you play at somebody. It's a reply. A button reacting on hover or a menu sliding out from the trigger that opened it works because it answers something the person just did.

Four qualities to aim for in an animation:

- **Interactive**: it responds to an action, giving feedback or pointing the eye where it needs to go.
- **Interruptible**: people can stop it, skip it, or scroll past it. Never trap someone inside an animation.
- **Purposeful**: it connects two states so a change of page, panel, or mode is easier to follow.
- **Performant**: it holds its framerate on a mid-range phone, not only on your laptop.

If you want to go deeper, especially on interactive motion, [Rauno Freiberg's notes on interaction design](https://rauno.me/craft/interaction-design) are worth your time.

## Wrapping it up

![The character smiles with eyes closed while tapping a switch.](../../web-animations/purposeful-motion.png)

None of this is an argument against animation. I _like_ animation. It's an argument for spending it where it does something, and for actually checking on a real phone that it still feels good when you're not the person who made it.

The test I keep coming back to: would I still enjoy this on the fifth visit? When the answer is no, it goes.

[^1]: Slow page load times (PLT) correlate strongly with user dissatisfaction and lost revenue, and differences in how browsers handle HTTP/2 resource prioritization significantly affect page load performance and user satisfaction [(Wijnants et al., 2018)](https://dl.acm.org/doi/10.1145/3178876.3186181).

[^2]: Animated UI elements, especially in advertisements, can increase mental demand and cause distraction or annoyance during search tasks, affecting autistic users more strongly than non-autistic users [(Uitdenbogerd et al., 2022)](https://www.scitepress.org/Link.aspx?doi=10.5220/0011074500003176).
