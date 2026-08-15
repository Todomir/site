---
id: guide-web-animations-usability
title: "Web animations: a guide to not driving your users to insanity"
description: "Animation is the easiest thing on a page to overdo, and the hardest to catch yourself overdoing. What I learned about motion, performance and accessibility after shipping a hero animation that made my own site worse."
date: "2024-01-17"
tags:
  - UX
  - Web dev
  - Animations
  - Performance
thumbnail:
  src: ./thumbnail.png
  alt: Pixel art rendering of a man with a shocked face, ruffled hair, in casual attire, circled by a spiral of website windows, indicating a sense of vertigo
---

Nobody has ever left a website because a fade was too subtle. They leave because the page stutters, because scrolling stopped doing what scrolling does, or because something slid in front of the paragraph they were reading for the third time.

Animation is the easiest thing on a page to overdo, and the hardest to catch yourself overdoing. A good one is genuinely satisfying, somewhere up there with [beating Tetris](https://www.nytimes.com/2024/01/03/arts/tetris-beat-blue-scuti.html). Six good ones firing at once is a site nobody wants to sit through.

I know, because I shipped that site. This one, actually.

## The janky hero animation I shipped

The first version of this site opened with a staggered hero animation on page load. Elements sliding in, growing, moving. I thought it was a nice touch, right up until I watched it on a mid-range phone and started asking why it was so slow. Why it was so choppy. Why it was so... _janky_.

A janky animation is one that can't hold a steady framerate, so it stutters instead of moving. Usually it's asking for more work than the device can finish in the few milliseconds it has between frames: high-resolution images, a heavy `filter: blur()`, intricate SVG paths, physics simulations.

![Digital pixel art showing a cartoon character on a fatigued turtle as an analogy to a website, with multiple heavy boxes on its shell, in a bustling crowd, vibrant digital environment](./slow-hero.png)

That was my problem exactly. Too much, all at once, and the thing I built to draw people in was pushing them out instead.

Which stings more on a hero than anywhere else, because it's the first thing anyone sees. A slow one doesn't just look bad, it costs you readers before they've read a word[^1].

- Optimize image sizes, and drop the resolution wherever you can get away with it.
- Avoid animating properties that make the browser redo layout or paint: `top`, `left`, `bottom`, `right`, `width`, `height`, `filter`. Reach for `transform` and `opacity` instead.
- Build something that works on a slow device first, then add motion on top of it.
- Test on other people's hardware and slower connections, not just the machine you built it on.
- When something feels janky, don't shrug it off. Open the DevTools Performance tab and find out what's actually costing you. Twenty minutes in there teaches you a lot.

Heavy motion is also an accessibility problem, not only a performance one. Some people find it genuinely unpleasant rather than merely annoying[^2], and plenty of others are on hardware where a heavy animation doesn't degrade the experience so much as remove it.

## Motion is an accessibility problem

Accessibility gets mentioned far more often than it gets built. That's improving, and more designers and developers are thinking about it from the start, but it's still easy to find sites that miss the basics where motion is concerned.

Start with the most basic one: if someone has told their operating system they want less motion, believe them. That preference reaches you as `prefers-reduced-motion`, and respecting it costs you a media query.

The effects it protects people from aren't mild. Vestibular disorders, which affect the inner ear and the brain, can turn on-screen motion into real dizziness, nausea and disorientation. Animation can also trigger photosensitive epilepsy.

And this isn't only about avoiding harm. It's the difference between a site **_everyone_** can move through comfortably and one that quietly turns people away.

## Leave the scroll alone

Scroll hijacking is when a site overrides the browser's normal scrolling. A downward scroll shuffles an element around instead of moving the content up, say, or a page that should go vertically starts going sideways.

It grates because scrolling is the one interaction everybody has already learned. People expect a degree of control and predictability, and taking it away is disorienting. Imagine a book where turning the page sometimes takes you back three pages and sometimes skips a chapter.

It's a real usability problem too, not just an aesthetic complaint. Assistive technologies lean on predictable scroll behavior to move through a page, so overriding it makes the site harder to use for exactly the people who already have the hardest time with it.

![A pixel art illustration of a man, appearing dizzy with spirals in his eyes, surrounded by floating website windows in a chaotic and confusing arrangement. Background of a digital cyberspace, vibrant blue and green hues, light emanating from the windows creating dynamic shadows](./dizzy-man.png)

None of which puts scroll-driven animation off the table. It just means using it where it earns its place:

- **Keep the user in control**: scroll-driven effects shouldn't take the wheel. People should still be able to move through the page freely and predictably.
- **Test it widely**: scrolling feels different across devices, browsers and input methods. Try a trackpad, a mouse wheel and a phone.
- **Offer a way out**: if you build something unusual, leave people a route back to ordinary scrolling.

## Animations should do a job

The animations worth keeping are the ones doing work. They can point at what just changed, show where something came from or went, account for a wait, or make a complicated flow easier to follow.

I think web animation has more in common with games than with film. In a movie the timeline runs whether you like it or not. On the web the person is in control, choosing where to go and what to skip, and the site has to answer that.

So an animation isn't a sequence you play at somebody. It's a reply. A button that reacts to a hover, a menu that slides in from the button that opened it: those work because they're tied to something the person just did.

Four things worth holding an animation to:

- **Interactive**: it responds to what the person did, giving feedback or pointing them somewhere.
- **Interruptible**: people can skip it, stop it or scroll past it. Never trap someone inside an animation.
- **Purposeful**: it connects two states, so a change of page or panel or mode is easier to follow.
- **Performant**: it holds its framerate on a mid-range phone, not just on your laptop.

If you want to go deeper here, especially on the interactive side, [Rauno Freiberg's notes on interaction design](https://rauno.me/craft/interaction-design) are worth your time.

## Wrapping it up

![A pixel art depiction of a web animations guru, meditating in mid-air, effortlessly manipulating code and graphics around them, in a peaceful ancient monk temple. Stone statues, intricate carvings, and a gentle waterfall in the background. Warm sunset hues, intricate shadows](./web-monk.png)

None of this is an argument against animation. I _like_ animation. It's an argument for spending it where it does something, and for actually checking on a real phone that it still feels good when you're not the person who made it.

The test I keep coming back to: would I still enjoy this on the fifth visit? When the answer is no, it goes.

[^1]: Slow webpages and loss of revenue due to user dissatisfaction have a strong correlation, emphasizing the importance of optimization in page load time (PLT) and resource download order. Different approaches to HTTP/2 prioritization by browsers significantly affect page load performance, impacting user satisfaction [(Wijnants et al., 2018)](https://dl.acm.org/doi/10.1145/3178876.3186181).

[^2]: Animated elements in user interfaces, especially in advertisements, can negatively impact users, with some groups, such as autistic users, being more affected. These animations can influence search activities and increase mental demand, leading to greater distraction or annoyance [(Uitdenbogerd et al., 2022)](https://www.scitepress.org/Link.aspx?doi=10.5220/0011074500003176).
