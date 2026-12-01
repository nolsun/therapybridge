// A gallery wall on a landing: one crayon-framed picture per answer option.
// The wall stands on the landing's back-left edge (the stairs use the other
// two edges). Coordinates are world units relative to the landing centre,
// where the visitor stands.
import {iconPaths, iconWashes} from './question-plan.js';
const asset = name => new URL(`./assets/symbols/${name}.png`, import.meta.url).href;

export const optionWalls = {
  today: {
    question: 'reason',
    // wall foot, from the left corner to the back corner of the landing
    from: [-112, -4], to: [-3, -56], height: 104, thickness: 6,
    frame: 31, columns: 3, rowGap: 8, floorGap: 22,
    // each picture shows the same icon as its answer chip (question.icons)
    // Writing desk in front of the wall: the visitor sits here once a choice
    // opens the follow-up field. x/y is where the furniture meets the floor.
    // h is set so the seated visitor's head matches the standing one (13.7 units);
    // flip mirrors the drawing so the visitor sits facing the wall.
    desk: {x: -38, y: 14, h: 68, flip: true},
    // on a right-hand landing (only therapybridge/doctors stop 2) there is no desk: the visitor
    // just stands by the wall (user's choice)
    deskRight: null,
  },
};

const ink = '#a18e73';
const pt = ([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`;
const poly = (points, fill, extra = '') =>
  `<path d="M${points.map(pt).join('L')}Z" fill="${fill}" stroke="${ink}" stroke-width="1.1" stroke-linejoin="round"${extra}/>`;

// Scenes without answer pictures: a bookcase against the landing's free back edge.
export const optionShelves = {
  knowing: {
    width: 72, height: 96, depth: 9,             // bookcase.png is 131x174
    question: 'knowing', activity: 'reading',   // the visitor opens a book once something is chosen
    // one book per answer, as [left, top, right, bottom] in bookcase.png pixels:
    // mustard (top shelf), blue (2nd), rose (bottom), sage green (2nd, right), dark slate (bottom, right), cream (3rd)
    books: [[22, 16, 31, 44], [57, 53, 64, 84], [38, 131, 47, 161], [111, 52, 121, 84], [103, 131, 113, 162], [99, 94, 107, 123]],
  },
};

// A balloon seller on the outer side of the landing; one balloon per answer, in the colour
// of its chip icon. Choosing an answer lets that balloon go: it floats up and away.
export const optionBalloons = {
  barriers: {
    question: 'barriers',
    // stand: flat front-view drawing laid along the outer back edge (parallel to the floor),
    // ~210 cm tall; counter: share of its height taken by the counter, which gets a side panel
    // one isometric drawing of the stand with the seller behind the counter (balloon-stand-iso.png,
    // 110x157 px). Scale check: standing behind the counter he spans ~90 px from the floor to the
    // top of his head. balloon-stand-tall.png: redrawn with adult proportions (the first
    // drawing's big head made him either short or big-headed). Scaled by his head
    // (hair top to chin 22.5 px) to the visitor's 13.7 units: 0.63 units/px.
    // foot: the counter's front-left bottom corner in the picture and where it stands on the
    // landing (outer side, its back near the outer edge); fist: top of the seller's fist (px)
    stand: {size: [137, 199], scale: .63, foot: [32, 196], at: [-86, 16], fist: [97, 93], shear: -.14},
    balloon: 14.5,                                   // ~30 cm across
    // per answer: balloon centre relative to the hand, and its drift while rising
    spots: [[-14, -22, -26], [1, -30, 10], [16, -21, 30], [-7, -40, -14], [10, -42, 20], [1, -54, -4]],
  },
};

// Café stop: a counter on the outer back edge and the visitor's café table in the middle.
// The table waits empty (cafe-empty.png); on arrival the visitor sits and sips (cafe-solo.png);
// answering "Evet" seats a woman opposite (cafe-joined.png). All three share one crop.
export const optionCafe = {
  referral: {
    question: 'referral', joinOption: 0,
    // sized to the balloon stand's scale: seated people 70 units head to floor, counter ~96 tall
    counter: {size: [190, 160], k: .6, foot: [42, 157], at: [-100, 10]},
    table: {size: [165, 127], k: .58, feet: [55, 123], at: [0, 6]},       // visitor's feet on the landing centre
  },
};

// Drawn objects on a landing (therapybridge/doctors), each with an optional second picture
// shown while a chosen option sets its activity (data-option-activities, see refreshWriting).
// size: picture in px; h: picture height in world units; foot: where it meets the floor (px);
// at: landing position for a left-hand landing (mirrored on the right); flip: draw mirrored.
export const optionProps = {
  period: {question: 'period', items: [
    // TUS desk (Canva, 200x200). Scaled by the seated visitor in tus-desk-seated.png (same frame):
    // head (hair top to chin) 31 px = the standing visitor's 13.7 units -> 0.44 units/px -> 88 units.
    // Mirrored so the chair faces into the landing (user's choice). TUS -> the visitor sits and studies.
    {cls: 'tus-desk', art: 'tus-desk', alt: 'tus-desk-seated', size: [200, 200], h: 88, foot: [100, 190], at: [-64, 8], flip: true, activities: {0: 'studying'}},
    // coat stand with a white coat (Canva, 112x199; drawn part 191 px = ~200 cm = 96 units) on the back edge.
    // An asistanlık option -> the coat comes off the hook and the visitor wears it.
    // the empty stand (coat-rack-empty.png) shows while the visitor wears the coat (#world.coated)
    {cls: 'coat-rack', art: 'coat-rack', alt: 'coat-rack-empty', size: [112, 199], h: 100, foot: [56, 193], at: [-22, -36]},
  ]},
};

function propItem(stageId, question, {cls, art, alt, size, h, foot, at, flip: mirrored = false, activities}, side) {
  const dir = side === 'right' ? -1 : 1, k = h / size[1], w = size[0] * k;
  const fx = at[0] * dir, fy = at[1], m = mirrored ? -dir : dir;   // m < 0: draw mirrored
  const x0 = fx - (m > 0 ? foot[0] : size[0] - foot[0]) * k, y0 = fy - foot[1] * k;
  const flip = m < 0 ? ` transform="translate(${+(2 * x0 + w).toFixed(2)} 0) scale(-1 1)"` : '';
  const box = `x="${+x0.toFixed(2)}" y="${+y0.toFixed(2)}" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}"${flip}`;
  const acts = activities ? ` data-activity="${Object.values(activities)[0]}" data-option-activities='${JSON.stringify(activities)}'` : '';
  return `<g class="prop-scene ${cls}" data-stage="${stageId}" data-question="${question}"${acts}>
    <ellipse cx="${+fx.toFixed(1)}" cy="${fy + 1}" rx="${+(w * .42).toFixed(1)}" ry="6" fill="#6f7164" opacity=".12"/>
    <image class="prop-base" href="${asset(art)}" ${box}/>${alt ? `
    <image class="prop-alt" href="${asset(alt)}" ${box}/>` : ''}
  </g>`;
}

function propMarkup(stageId, {question, items}, side) {
  // back items first so the nearer ones are drawn over them
  return [...items].sort((a, b) => a.at[1] - b.at[1]).map(item => propItem(stageId, question, item, side)).join('');
}

function cafeMarkup(stageId, {question, joinOption, counter, table}, side) {
  const dir = side === 'right' ? -1 : 1;              // counter drawn for a left landing; mirrored on the right
  const cw = counter.size[0] * counter.k, ch = counter.size[1] * counter.k;
  const cfx = counter.at[0] * dir, cfy = counter.at[1];
  const cx0 = cfx - (dir > 0 ? counter.foot[0] : counter.size[0] - counter.foot[0]) * counter.k, cy0 = cfy - counter.foot[1] * counter.k;
  const cflip = dir < 0 ? ` transform="translate(${+(2 * cx0 + cw).toFixed(2)} 0) scale(-1 1)"` : '';
  const tdir = -dir;                                   // the table reaches toward the outer side
  const tw = table.size[0] * table.k, th = table.size[1] * table.k;
  const tfx = table.at[0], tfy = table.at[1];
  const tx0 = tfx - (tdir > 0 ? table.feet[0] : table.size[0] - table.feet[0]) * table.k, ty0 = tfy - table.feet[1] * table.k;
  const tflip = tdir < 0 ? ` transform="translate(${+(2 * tx0 + tw).toFixed(2)} 0) scale(-1 1)"` : '';
  const box = `x="${+tx0.toFixed(2)}" y="${+ty0.toFixed(2)}" width="${+tw.toFixed(2)}" height="${+th.toFixed(2)}"${tflip}`;
  return `<g class="cafe-scene" data-stage="${stageId}" data-question="${question}" data-activity="cafe" data-always="true" data-join-option="${joinOption}">
    <ellipse cx="${+(cx0 + cw / 2).toFixed(1)}" cy="${+(cfy - 8).toFixed(1)}" rx="${+(cw * .48).toFixed(1)}" ry="10" fill="#8c7252" opacity=".08" transform="rotate(${-20 * dir} ${+(cx0 + cw / 2).toFixed(1)} ${+(cfy - 8).toFixed(1)})"/>
    <image href="${asset('cafe-counter')}" x="${+cx0.toFixed(2)}" y="${+cy0.toFixed(2)}" width="${+cw.toFixed(2)}" height="${+ch.toFixed(2)}"${cflip}/>
    <ellipse cx="${+(tfx + tdir * 14).toFixed(1)}" cy="${tfy + 1}" rx="${+(tw * .45).toFixed(1)}" ry="5" fill="#6f7164" opacity=".12"/>
    <image class="cafe-empty" href="${asset('cafe-empty')}" ${box}/>
    <image class="cafe-solo" href="${asset('cafe-solo')}" ${box}/>
    <image class="cafe-joined" href="${asset('cafe-joined')}" ${box}/>
  </g>`;
}

export function symbolMarkup(stageId, question, side = 'left') {
  if (optionProps[stageId]) return propMarkup(stageId, optionProps[stageId], side);
  if (optionCafe[stageId]) return cafeMarkup(stageId, optionCafe[stageId], side);
  if (optionShelves[stageId]) return bookcaseMarkup(stageId, optionShelves[stageId], side);
  if (optionBalloons[stageId]) return balloonsMarkup(stageId, optionBalloons[stageId], question, side);
  const wall = optionWalls[stageId];
  if (!wall || !question?.icons) return null;
  const icons = question.icons;
  const {height: H, thickness: T, frame: F, columns, rowGap, floorGap} = wall;
  // On a right-hand landing the free back edge is the other one: the wall moves there, against the
  // landing's back-right edge, still read left to right (a is the back corner, b the right corner).
  const right = side === 'right';
  const a = right ? [-wall.to[0], wall.to[1]] : wall.from, b = right ? [-wall.from[0], wall.from[1]] : wall.to;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];      // along the wall
  const back = [right ? 0.9 : -0.9, -0.43].map(v => v * T);  // wall thickness, away from the visitor
  const end = right ? b : a;                                  // the end panel that faces the viewer
  const up = (p, h) => [p[0], p[1] - h];
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const at = (s, h) => [a[0] + u[0] * s, a[1] + u[1] * s - h]; // point on the wall face

  const shell =
    `<ellipse cx="${(a[0] + b[0]) / 2}" cy="${(a[1] + b[1]) / 2 + 4}" rx="${len * .52}" ry="9" fill="#8c7252" opacity=".06" transform="rotate(${Math.atan2(u[1], u[0]) * 180 / Math.PI} ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 4})"/>`
    + poly([end, add(end, back), up(add(end, back), H), up(end, H)], '#dcc9ad')         // near end
    + poly([up(a, H), up(add(a, back), H), up(add(b, back), H), up(b, H)], '#f7eddc')   // top
    + poly([a, b, up(b, H), up(a, H)], '#efe2cc')                                       // face
    + poly([a, b, up(b, 6), up(a, 6)], '#d9c6a8')                                       // skirting
    + `<path d="M${pt(up(a, H - 3))}L${pt(up(b, H - 3))}" stroke="#fbf3e4" stroke-width="1.2"/>`;

  const rows = Math.ceil(icons.length / columns);
  const margin = (len - columns * F) / (columns + 1);
  const pictures = icons.map((name, option) => {
    const col = option % columns, row = Math.floor(option / columns);
    const s = margin + col * (F + margin);
    const top = floorGap + (rows - row) * F + (rows - 1 - row) * rowGap; // height of the frame's top edge
    const [x, y] = at(s, top);
    // map picture space (x right along the wall, y down) onto the wall plane
    const m = `matrix(${+u[0].toFixed(4)} ${+u[1].toFixed(4)} 0 1 ${+x.toFixed(2)} ${+y.toFixed(2)})`;
    return `<g class="option-symbol" data-option="${option}" transform="${m}">
      <rect class="picture-glow" x="-5" y="-5" width="${F + 10}" height="${F + 10}" rx="6" fill="#f2cf8f"/>
      <path d="M3 0L${F / 2} -6L${F - 3} 0" fill="none" stroke="#8a7865" stroke-width=".7"/>
      <circle cx="${F / 2}" cy="-6" r="1.1" fill="#7a6a58"/>
      <image href="${asset('frame-empty')}" x="0" y="0" width="${F}" height="${F}"/>
      ${frameIcon(name, F)}
    </g>`;
  }).join('');

  const desk = right ? (wall.deskRight ? {...wall, desk: {...wall.desk, x: -wall.desk.x, flip: !wall.desk.flip, ...wall.deskRight}} : {...wall, desk: null}) : wall;
  return `<g class="option-symbols" data-question="${wall.question}">${shell}${pictures}${deskMarkup(stageId, desk)}</g>`;
}

// A front-view bookcase drawing laid onto the back edge that the stairs leave free
// (back-left on landings left of the path, back-right on the others), with a
// drawn top and end panel for depth. The visitor stands at the centre facing it.
function bookcaseMarkup(stageId, {width: W, height: H, depth, question, activity, books = []}, side) {
  const [a, b] = side === 'right' ? [[3, -56], [112, -4]] : [[-112, -4], [-3, -56]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m = Math.hypot(...mid);
  const back = [mid[0] / m * depth, mid[1] / m * depth];
  const s0 = (len - W) / 2;
  // pulled in by its depth so the back panel sits on the landing edge, not past it
  const p0 = [a[0] + u[0] * s0 - back[0] * 1.1, a[1] + u[1] * s0 - back[1] * 1.1], p1 = [p0[0] + u[0] * W, p0[1] + u[1] * W];
  const up = p => [p[0], p[1] - H], add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const end = u[1] > 0 ? p1 : p0;                     // the end panel that faces the viewer
  const panel = (points, fill) => `<path d="M${points.map(pt).join('L')}Z" fill="${fill}" stroke="#6b4b33" stroke-width="1.1" stroke-linejoin="round"/>`;
  const m4 = `matrix(${+u[0].toFixed(4)} ${+u[1].toFixed(4)} 0 1 ${+p0[0].toFixed(2)} ${+(p0[1] - H).toFixed(2)})`;
  // chosen answers light up their book: a soft warm glow plus a bright edge, in image pixels
  const sx = W / 131, sy = H / 174;
  const glows = books.map(([l, t, r, b], option) => `
      <g class="option-symbol" data-option="${option}"><g class="book-glow">
        <rect x="${l - 3}" y="${t - 3}" width="${r - l + 6}" height="${b - t + 6}" rx="3" fill="#ffe2a0" filter="url(#book-glow-blur)"/>
        <rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" rx="1" fill="#fff7dc" fill-opacity=".3" stroke="#f6c453" stroke-width="1.2"/>
      </g></g>`).join('');
  return `<g class="bookcase-scene option-symbols" data-question="${question}" data-stage="${stageId}" data-activity="${activity}">
    <filter id="book-glow-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <ellipse cx="${+((p0[0] + p1[0]) / 2).toFixed(1)}" cy="${+((p0[1] + p1[1]) / 2 + 3).toFixed(1)}" rx="${W * .55}" ry="8" fill="#8c7252" opacity=".08" transform="rotate(${+(Math.atan2(u[1], u[0]) * 180 / Math.PI).toFixed(1)} ${+((p0[0] + p1[0]) / 2).toFixed(1)} ${+((p0[1] + p1[1]) / 2 + 3).toFixed(1)})"/>
    ${panel([up(p0), up(p1), add(up(p1), back), add(up(p0), back)], '#c99a6b')}
    ${panel([end, add(end, back), up(add(end, back)), up(end)], '#a9764b')}
    <image href="${asset('bookcase')}" width="${W}" height="${H}" preserveAspectRatio="none" transform="${m4}"/>
    <g transform="${m4}"><g transform="scale(${+sx.toFixed(4)} ${+sy.toFixed(4)})">${glows}</g></g>
  </g>`;
}

function balloonsMarkup(stageId, {question: key, stand, balloon: bw, spots}, question, side) {
  const dir = side === 'right' ? -1 : 1;              // the stand stays on the outer side
  const {size: [pw, ph], scale: k, foot: [fx, fy], at: [ax, ay], fist: [hxp, hyp]} = stand;
  const W = pw * k, H = ph * k;
  // picture box: its left edge when unmirrored; mirrored around the foot on right-hand landings
  const x0 = ax * dir - (dir > 0 ? fx : pw - fx) * k, y0 = ay - fy * k;
  // the drawing's counter front rises less steeply than the floor edges: a vertical shear
  // around the foot lines it up with the landing's back edge (verticals stay vertical)
  const shear = (stand.shear || 0) * dir, px = ax * dir, py = ay;
  const hx = x0 + (dir > 0 ? hxp : pw - hxp) * k, hy = y0 + hyp * k + shear * (x0 + (dir > 0 ? hxp : pw - hxp) * k - px);
  const flip = dir < 0 ? ` transform="translate(${+(2 * x0 + W).toFixed(2)} 0) scale(-1 1)"` : '';
  // crayon balloons (balloon.png, light grey) recoloured to each answer's chip colour
  const bh = bw / BALLOON_ASPECT;
  const tints = [], balloons = (question?.icons || []).map((name, option) => {
    const [, wash] = iconWashes[name] || iconWashes.leaf;
    const id = `balloon-tint-${stageId}-${option}`;
    tints.push(`<filter id="${id}" color-interpolation-filters="sRGB"><feFlood flood-color="${wash}"/><feComposite in2="SourceAlpha" operator="in" result="c"/><feBlend in="c" in2="SourceGraphic" mode="multiply" result="t"/><feComponentTransfer in="t"><feFuncR type="linear" slope="1.22"/><feFuncG type="linear" slope="1.22"/><feFuncB type="linear" slope="1.22"/></feComponentTransfer></filter>`);
    const [dx, dy, drift] = spots[option % spots.length];
    const bx = hx + dx * dir, by = hy + dy, knotY = by + bh / 2;
    const sx = hx + (option % 3 - 1) * .5 * dir;     // the strings leave the fist side by side
    return `<g class="option-symbol" data-option="${option}"><g class="balloon-fly" style="--drift:${drift * dir}px">
      <path d="M${+sx.toFixed(1)} ${+hy.toFixed(1)}Q${+((sx + bx) / 2 - dx * dir * .2).toFixed(1)} ${+((hy + knotY) / 2).toFixed(1)} ${+bx.toFixed(1)} ${+knotY.toFixed(1)}" fill="none" stroke="#6f5f4f" stroke-width=".6"/>
      <image href="${asset('balloon')}" x="${+(bx - bw / 2).toFixed(2)}" y="${+(by - bh / 2).toFixed(2)}" width="${bw}" height="${+bh.toFixed(2)}" filter="url(#${id})"/>
    </g></g>`;
  }).join('');
  return `<g class="balloon-scene balloons option-symbols" data-question="${key}" data-stage="${stageId}">
    <defs>${tints.join('')}</defs>
    <ellipse cx="${+(x0 + W * .55).toFixed(1)}" cy="${+(ay - 10).toFixed(1)}" rx="${+(W * .5).toFixed(1)}" ry="13" fill="#8c7252" opacity=".09" transform="rotate(${-26.6 * dir} ${+(x0 + W * .55).toFixed(1)} ${+(ay - 10).toFixed(1)})"/>
    <g transform="translate(${+px.toFixed(2)} ${py}) matrix(1 ${+shear.toFixed(3)} 0 1 0 0) translate(${+(-px).toFixed(2)} ${-py})"><image href="${asset('balloon-stand-tall')}" x="${+x0.toFixed(2)}" y="${+y0.toFixed(2)}" width="${+W.toFixed(2)}" height="${+H.toFixed(2)}"${flip}/></g>
    ${balloons}
  </g>`;
}

// The chip icon (line + colour wash), centred on the frame's canvas.
function frameIcon(name, F) {
  const [ink, wash, shape] = iconWashes[name] || iconWashes.leaf;
  const size = F * .5, at = (F - size) / 2;
  return `<g transform="translate(${+at.toFixed(2)} ${+at.toFixed(2)}) scale(${+(size / 40).toFixed(4)})">
    <path d="${shape}" fill="${wash}"/>
    <path d="${iconPaths[name] || iconPaths[name.split('-')[0]] || iconPaths.leaf}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

const BALLOON_ASPECT = 49 / 70;    // width / height of balloon.png
const DESK_ASPECT = 146 / 169;      // width / height of desk-*.png
const DESK_PENCIL = [.62, .40];      // pencil tip in desk-writing.png, as fractions of the image

function deskMarkup(stageId, {desk, question}) {
  if (!desk) return '';
  const {x, y, h, flip = false} = desk;
  const w = h * DESK_ASPECT;
  const box = `x="${+(x - w / 2).toFixed(2)}" y="${y - h}" width="${+w.toFixed(2)}" height="${h}"`;
  const mirror = flip ? ` transform="translate(${2 * x} 0) scale(-1 1)"` : '';
  // pencil marks sit just past the pencil tip, on the side the visitor faces
  const dir = flip ? -1 : 1;
  const px = x - w / 2 + (flip ? 1 - DESK_PENCIL[0] : DESK_PENCIL[0]) * w, py = y - h + DESK_PENCIL[1] * h;
  const mark = (dx, dy, s) => `<path d="M${+(px + dir * dx).toFixed(1)} ${+(py + dy).toFixed(1)}q${dir * s / 2} -${s * .7} ${dir * s} 0t${dir * s} 0"/>`;
  return `<g class="writing-desk" data-stage="${stageId}" data-question="${question}" data-activity="writing">
    <ellipse cx="${x}" cy="${y + 1}" rx="${+(w * .46).toFixed(1)}" ry="5.5" fill="#6f7164" opacity=".1"/>
    <g${mirror}>
      <image class="desk-empty" href="${asset('desk-empty')}" ${box}/>
      <image class="desk-writer" href="${asset('desk-writing')}" ${box}/>
    </g>
    <g class="writing-marks" fill="none" stroke="#8d7764" stroke-width=".7" stroke-linecap="round">
      ${mark(3, -5, 3)}${mark(5, -9, 2.4)}
    </g>
  </g>`;
}

// Chosen options stand out; the rest step back once anything is chosen.
// `preview` is the option under the pointer or keyboard focus, if any.
export function syncSymbols(answers, preview = null) {
  for (const group of document.querySelectorAll('.option-symbols')) {
    const key = group.dataset.question;
    const chosen = answers.get(key) || [];
    const previewing = preview?.key === key ? preview.value : null;
    group.classList.toggle('has-choice', chosen.length > 0 || previewing !== null);
    for (const symbol of group.querySelectorAll('.option-symbol')) {
      const option = Number(symbol.dataset.option);
      symbol.classList.toggle('chosen', chosen.includes(option));
      symbol.classList.toggle('preview', option === previewing);
    }
  }
}
