export const seconds = 6;
function spring(t, response = 0.4, damping = 1) {
  if (t <= 0) return 0;
  const u = (2 * Math.PI * t) / response;
  if (damping === 1) return 1 - (1 + u) * Math.exp(-u);
  const f = Math.sqrt(1 - damping * damping);
  return (
    1 -
    Math.exp(-damping * u) * (Math.cos(f * u) + (damping / f) * Math.sin(f * u))
  );
}
// Mount on the toast article during asset generation. Cloning the rendered
// controls keeps Astro's scoped styles, SVG geometry and theme tokens intact.
export function mountControls() {
  const panel = document.createElement("div");
  panel.inert = true;
  panel.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;width:540px;height:630px;overflow:hidden;transform-origin:0 0";
  const style = document.createElement("style");
  style.textContent = `
    [data-artwork] {
      --rim: light-dark(#fff, #ffffff28);
      --contact: light-dark(#39251138, #0009);
      --ambient: light-dark(#432b1926, #0007);
      --edge: var(--color-muted-ledge);
      --enamel: linear-gradient(165deg, light-dark(#fffdf8, var(--color-stone-700)), var(--color-surface));
      background: radial-gradient(ellipse at 30% 10%, var(--color-canvas), var(--color-surface-hover) 115%);
    }
    [data-artwork] .dock-surface {
      --depth: 2.25px;
      --lift: calc(var(--depth) - var(--raised-travel));
      background: var(--enamel);
      box-shadow:
        inset 0 .65px .3px .3px var(--rim),
        inset 0 -.6px .75px #26170212,
        0 var(--lift) 0 var(--edge),
        0 calc(var(--lift) + .5px) 1px var(--contact),
        0 calc(2 * var(--lift)) calc(3px + var(--lift)) var(--ambient);
    }
    [data-artwork] button.dock-surface {
      --depth: 3px;
      translate: 0 var(--raised-travel);
    }
    [data-artwork] svg {
      filter: drop-shadow(0 .4px .15px var(--rim));
    }
    [data-artwork] label[data-switch] {
      min-height: 0;
      padding: 1.35px;
      border-radius: 24px;
      --depth: 1.1px;
    }
    [data-artwork] label[data-switch] input[data-switch-input] {
      border-color: transparent !important;
      box-shadow: inset 0 1px 1.7px #24120550, 0 .25px .25px var(--rim);
    }
    [data-artwork] [data-switch-input]::before {
      background-image: linear-gradient(160deg, #ffffff1f, #0001) !important;
      box-shadow: inset 0 .3px .35px #fff7, 0 .55px 0 #0002, 0 .85px 1.3px #25160650;
    }
    [data-artwork] .cm-range::-webkit-slider-runnable-track {
      background: linear-gradient(to right, var(--color-primary-line) var(--level), var(--color-line) var(--level));
      box-shadow: inset 0 .75px 1.2px #2014054d, 0 .5px 0 var(--rim);
    }
    [data-artwork] .cm-range::-webkit-slider-thumb {
      transform: scale(var(--stretch), calc(1 / var(--stretch)));
      border: 1.25px solid var(--color-surface);
      background: linear-gradient(145deg, var(--color-copy), var(--color-inverse));
      box-shadow: inset 0 .6px .4px #ffffff35, 0 1px 0 var(--edge), 0 1.5px 1px var(--contact), 0 3px 4px var(--ambient);
    }
    [data-artwork] .art-dock::before {
      content: "";
      position: absolute;
      inset: 2.5px;
      border-radius: 99px;
      background: light-dark(var(--color-stone-200), var(--color-canvas));
      box-shadow: inset 0 1px 2px var(--contact), 0 .75px .25px var(--rim);
    }
    [data-artwork] .art-selection {
      background: linear-gradient(155deg, var(--color-heading), var(--color-inverse));
      box-shadow: inset 0 .75px .5px #ffffff38, 0 .9px 0 light-dark(var(--color-title), var(--color-stone-400)), 0 1.6px 2px var(--contact);
    }
    [data-artwork] .art-selection svg { filter: none }
    [data-artwork] *, [data-artwork] *::before { transition: none !important; animation: none !important }
    [data-artwork] [data-switch-input] {
      background: color-mix(in oklab, var(--sw-track-checked-bg) var(--on), var(--sw-track-bg)) !important;
    }
    [data-artwork] [data-switch-input]::before {
      background-color: color-mix(in oklab, var(--sw-thumb-checked-bg) var(--on), var(--sw-thumb-bg)) !important;
      transform: translateX(var(--travel)) !important;
      width: var(--thumb-width) !important;
      scale: 1 var(--compression) !important;
    }
  `;
  panel.append(style);
  function layer(scheme) {
    const root = document.createElement("div");
    root.dataset.artwork = scheme;
    root.style.cssText = `position:absolute;inset:0;color-scheme:${scheme};color:var(--color-copy)`;
    panel.append(root);
    function clone(selector) {
      const el = document.querySelector(selector).cloneNode(true);
      el.removeAttribute("id");
      return el;
    }
    function place(el, x, y, scale) {
      el.style.position = "absolute";
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.transformOrigin = "0 0";
      el.style.transform = "scale(" + scale + ")";
      root.append(el);
      return el;
    }
    const toggle = place(clone("label[data-switch]"), 59, 75, 6.5);
    toggle.classList.add("dock-surface");
    toggle.querySelector("[data-switch-label]").remove();
    const input = toggle.querySelector("input");
    const theme = place(clone("#nav-scheme"), 342, 80, 3.9);
    const sun = theme.querySelector("[data-face=light]");
    const moon = theme.querySelector("[data-face=dark]");
    const rowWidth = 120;
    const rowHeight = 36;
    const rowScale = 3.5;
    const rowGap = 34;
    function placeRow(el, index) {
      el.style.width = rowWidth + "px";
      el.style.height = rowHeight + "px";
      el.style.borderRadius = "999px";
      place(el, 60, 255 + index * (rowHeight * rowScale + rowGap), rowScale);
    }
    const audio = document.createElement("div");
    audio.className = "dock-surface";
    audio.style.cssText =
      "display:flex;align-items:center;gap:6px;padding:0 11px 0 10px";
    const sound = clone("#nav-sound svg");
    sound.style.flex = "none";
    sound.style.transformOrigin = "center";
    const waves = sound.querySelector("[data-waves]");
    const [near, far] = waves.dataset.waves.split(/(?=M)/);
    const outerWave = waves.cloneNode(false);
    waves.setAttribute("d", near);
    outerWave.setAttribute("d", far);
    outerWave.style.transformOrigin = "18.5px 12px";
    sound.append(outerWave);
    const slider = clone(".cm-range");
    slider.min = 0;
    slider.max = 1000;
    audio.append(sound, slider);
    placeRow(audio, 0);
    // The 36px dock, 31px trough and 28px key share an 18px end center.
    const dock = document.createElement("div");
    dock.className = "dock-surface art-dock";
    const icons = document.querySelectorAll(".nav-dock nav svg");
    const pitch = (rowWidth - rowHeight) / (icons.length - 1);
    const pill = document.createElement("div");
    pill.className = "art-selection";
    pill.style.cssText =
      "position:absolute;top:4px;left:4px;width:28px;height:28px;border-radius:50%";
    pill.style.overflow = "hidden";
    const selectedIcons = document.createElement("div");
    selectedIcons.style.cssText =
      `position:absolute;top:-4px;left:-4px;width:${rowWidth}px;height:${rowHeight}px;color:var(--color-on-inverse)`;
    selectedIcons.style.transformOrigin = "18px 18px";
    pill.append(selectedIcons);
    icons.forEach((svg, i) => {
      const icon = svg.cloneNode(true);
      icon.style.cssText = `position:absolute;top:10px;left:${10 + i * pitch}px`;
      dock.append(icon);
      selectedIcons.append(icon.cloneNode(true));
    });
    dock.append(pill);
    placeRow(dock, 1);
    return ({ on, press, turn, volume, impulse, selected, speed, themePress }) => {
      theme.style.setProperty("--raised-travel", 2.8 * themePress + "px");
      slider.style.setProperty("--level", volume * 100 + "%");
      input.checked = on > 0.5;
      input.style.setProperty("--on", 100 * on + "%");
      const stretch = 1 + 0.09 * press;
      input.style.setProperty("--travel", (28 - 14 * stretch) * on + "px");
      input.style.setProperty("--thumb-width", 14 * stretch + "px");
      input.style.setProperty("--compression", String(1 / stretch));
      sun.style.transform = `translateY(${-180 * turn}%)`;
      moon.style.transform = `translateY(${180 * (1 - turn)}%)`;
      slider.value = String(Math.round(1000 * volume));
      // Reciprocal scales keep the apparent area steady as the slider moves.
      slider.style.setProperty("--stretch", String(1 + 0.07 * Math.abs(impulse)));
      const width = 1 + 0.09 * impulse;
      sound.style.scale = width + " " + 1 / width;
      // The speaker stays audible at the quiet end of the loop.
      const level = Math.min(1, volume * 1.65);
      outerWave.style.opacity = String(level);
      outerWave.style.scale = String(0.7 + 0.3 * level);
      // Invert the moving clip's transform so the glyphs stay registered.
      const travel = pitch * selected;
      const elongation = 1 + 0.16 * Math.tanh(speed / 12);
      pill.style.transform = `translateX(${travel}px) scale(${elongation}, ${1 / elongation})`;
      selectedIcons.style.transform = `scale(${1 / elongation}, ${elongation}) translateX(${-travel}px)`;
    };
  }
  const day = layer("light"),
    night = layer("dark");
  document.body.append(panel);
  return (time = 0, width = 540) => {
    const pulse = (a, b, response, damping) =>
      spring(time - a, response, damping) - spring(time - b, response, damping);
    const turn = pulse(1.02, 4.09, 0.4, 0.8);
    const volumeAt = (t) =>
      0.69 -
      0.51 * (spring(t - 1.54, 0.4, 0.8) - spring(t - 4.57, 0.4, 0.8)) +
      0.15 * (spring(t - 4.72, 0.4, 0.8) - spring(t - 4.98, 0.4, 0.8));
    const volume = volumeAt(time);
    // Sample recent displacement so the shape settles with the same spring.
    const impulse = Math.tanh(7 * (volume - volumeAt(time - 0.06)));
    const selectionAt = (t) =>
      spring(t - 2.16) + spring(t - 2.61) + spring(t - 3.06) - 3 * spring(t - 5.18);
    // Speed in icon spacings per second, independent of the export frame rate.
    const speed = Math.abs(selectionAt(time + 0.005) - selectionAt(time - 0.005)) / 0.01;
    const state = {
      on: 1 - pulse(0.35, 3.36, 0.3),
      press: pulse(0.22, 0.35, 0.2, 0.8) + pulse(3.23, 3.36, 0.2, 0.8),
      turn,
      themePress: pulse(0.88, 1.02, 0.15) + pulse(3.95, 4.09, 0.15),
      volume,
      impulse,
      selected: selectionAt(time),
      speed,
    };
    day(state);
    night(state);
    // Reveal a complete theme so inverse glyphs never fade through gray.
    const radius = 640 * pulse(1.02, 4.09, 0.5);
    panel.lastElementChild.style.clipPath = `circle(${radius}px at 412.2px 150.2px)`;
    panel.style.transform = "scale(" + width / 540 + ")";
  };
}
