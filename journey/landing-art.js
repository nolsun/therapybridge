// The stage props share a horizon at y=0. Sketches are composed in a 140-unit
// workspace so the full room reads behind a standing visitor on narrow screens.
const ink = '#786d62';
const clay = '#bc8474';
const ochre = '#d0ac69';
const moss = '#8eaa91';
const blue = '#8faab1';
const paper = '#f6e8cd';
const wood = '#b69a79';

function shape(d, fill = 'none', stroke = ink, width = 1.25) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}
function oval(x, y, rx, ry, fill, stroke = 'none') {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`;
}
function place(art, x, y, size = 1, angle = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">${art}</g>`;
}
const twig = shape('M0 0Q-3-19 8-38', 'none', '#6a826e', 1.4)
  + shape('M1-9Q-12-10-12-20Q-2-20 1-9ZM2-16Q4-29 16-29Q17-19 2-16ZM5-27Q-4-29-4-39Q5-37 5-27Z', moss, '#708773', .9);
const cup = shape('M-8-12Q0-15 10-11L7-1Q1 3-5-1Z', paper)
  + shape('M10-10Q18-12 16-6Q15-3 9-3M-5-10Q1-8 7-10', 'none', ink, 1);
const pencil = shape('M-17 2L13-21L16-17L-14 5L-21 7Z', ochre)
  + shape('M-17 2L-14 5M11-19L14-16', 'none', ink, 1);
const succulent = shape('M-9-15L9-15L6 0Q0 3-6 0Z', clay)
  + shape('M0-15Q-13-15-15-26Q-4-26 0-15ZM0-15Q-6-27 1-36Q9-26 0-15ZM3-15Q7-28 17-27Q16-15 3-15Z', moss);
const sprigVase = shape('M-9-23L-7-33L5-33L5-23Q19-5 11 0Q1 6-11 0Q-16-6-9-23Z', blue)
  + place(twig, 0, -30, .75) + place(twig, -1, -31, .58, -36);
const props = {
  seeds: shape('M-27-4L-19-15L-9-10L-15 0ZM-4-5L1-21L13-19L10-2Z', '#dcc6a0')
    + shape('M10-11L20-26L33-19L22-5Z', clay) + shape('M-20-8l7 3M1-14l8 1M18-15q5-8 9-5', 'none','#836f61',1.2)
    + place(twig, -17,-6,.55,-20) + place(twig, 5,-10,.78,8),
  letter: shape('M-31-6L-9-25L28-15L8 5Z', '#ccab92')
    + shape('M-20-9L-17-47L16-42L16-9Z', paper)
    + shape('M-12-36L8-33M-12-30L10-27M-12-24L2-22', 'none', '#aaa08d', 1.6)
    + shape('M-30-7L-10-18L8-2L27-15L9 6Z', '#e4c3a9')
    + place(pencil, 25,-2,.66),
  photos: shape('M-28-35L-24-65L0-62L-4-31Z', paper)
    + shape('M-24-41L-22-60L-4-57L-6-37Z', '#bdc9bd') + oval(-17,-52,3,3,ochre)
    + shape('M-24-41L-14-49L-7-40Z', '#8c9e89')
    + shape('M-9-4L-6-43L25-40L22 1Z', '#f5e7ca')
    + shape('M-5-13L-3-38L20-36L18-10Z', blue)
    + shape('M-5-14L5-24L10-19L14-23L18-13Z', '#b2b9a0')
    + shape('M-20-5L-11 1L6 4', 'none',wood,2),
  case: shape('M-31-7L-29-40Q-29-45-23-44L24-38Q30-36 29-31L26 1Q25 5 19 4Z', '#b38c69')
    + shape('M-10-43Q-11-56 2-54L11-51L11-40M-31-14L27-6', 'none', '#786458', 2.1)
    + shape('M-20-42L-15-42L-17-6L-22-6ZM11-38L17-37L15 3L9 2Z','#cca977')
    + shape('M8-25L20-28L23-17L12-14Z', paper)
    + shape('M11-23l6-2M13-20l6-2','none','#998d7f',.9),
  armchair: shape('M-23-11L-27-48Q-28-60-16-61Q-2-65 11-58Q17-54 17-43L19-18Z', moss)
    + shape('M-26-23Q-34-31-30-38Q-23-46-17-34L-14-23Q-2-28 11-22L13-34Q18-42 24-37Q28-32 23-23L20-9Q1 4-23-7Z','#b9c4a9')
    + shape('M-19-7l-2 11M16-9l3 10M-13-20q12-4 23-1', 'none', '#86745f',2)
    + shape('M-19-53Q-5-58 9-53M-20-48Q-17-43-17-37','none','#d9d8be',1.4),
  easel: shape('M-28 2L-9-67L-5-68L-22 2ZM23 2L11-64L15-63L27 2Z', wood)
    + shape('M-28-15L-22-58L24-55L25-12Z', paper)
    + shape('M-25-21Q-14-49-3-39Q6-31 15-43L23-51L23-17Z',blue,'none')
    + shape('M-25-19Q-8-36 2-27Q9-20 23-32L22-16Z',moss,'none')
    + oval(12,-46,4.5,4.5,ochre) + shape('M-31-14L28-10','none','#9b7c61',3),
  calendar: shape('M-32 0L-24-52L26-48L21 3Z',paper)
    + shape('M-24-52L26-48L24-37L-26-40Z',clay)
    + shape('M-15-55l-1 9M-4-54l-1 9M8-53l-1 9M18-52l-1 9M26-48l8 46l-13 5','none',ink,1.8)
    + shape('M-18-31l32 3M-19-22l32 2M-20-13l31 3M-9-34l-4 27M1-33l-3 26M12-32L9-6','none','#b6a38c',.9)
    + oval(1,-17,5,4.5,'none',clay),
  textile: shape('M-31-6L-27-34L24-30L23-2Q-2 9-31-6Z',ochre)
    + shape('M-24-31Q-23-65 0-64Q19-62 21-30','none','#9c805e',3)
    + shape('M-31-28Q-14-33 5-26L2-7L-8-11L-14-7L-22-12L-28-9Z','#a5b5ad')
    + shape('M-24-28l-2 16M-18-28l-3 16M-12-28l-2 16M-5-27l-2 15M5-18l17-3M3-10l18-4','none','#827d6c',1),
  laptop: shape('M-26-12L-28-50Q-28-53-24-53L22-47L22-10Z','#7d9397')
    + shape('M-23-46L17-42L18-16L-21-19Z','#e3dfc9')
    + oval(-2,-35,5,5,'#c39a81') + shape('M-11-23q1-11 9-9q7 1 8 11Z',moss)
    + shape('M-26-12L22-7L35 0L-15 0L-32-6Z', '#c8b8a1')
    + shape('M-18-9L15-6M-12-6L19-3', 'none','#857e71',1),
  drawers: shape('M-29-1L-28-54L17-58L30-51L30-1L-16 5Z',wood)
    + shape('M-28-54L17-58L17 0L-28 3Z','#b7ab94')
    + [-45,-30,-15].map(y=>shape(`M-23 ${y}l34-3v10l-34 3Z`,paper) + shape(`M-10 ${y+4}l6-.5`,'none',ink,1.7)).join('')
    + shape('M18-55l10 6M21-44l4-2','none','#c2ad92',1.4),
  postbox: shape('M-5-4L-5-37L4-38L5-2Z',wood)
    + shape('M-20-31L-21-55Q-22-72-9-72L13-72Q25-69 25-54L25-39Z', '#b37d70')
    + shape('M-21-52Q-21-69-11-70Q1-68 1-52L2-32L-20-30Z','#ca9584')
    + shape('M-17-55l13 1M2-43l21-5M13-57v-21l13 1l-4 5l-9-1','none',ink,1.4),
  sign: shape('M-3 1L-4-72L2-73L3 1Z',wood)
    + shape('M-30-64L17-66L26-61L17-54L-30-53Z', '#d5bb8d')
    + shape('M-21-48L-14-54L30-48L30-38L-14-44Z',moss)
    + shape('M-24-60l34-2M-9-49l33 5','none','#9c896e',1),
  houses: shape('M-31-8v-29l16-20l17 16v29Z', '#e5cfa6')
    + shape('M-34-36l18-25l22 18l-4 5l-17-15l-14 20Z',clay)
    + shape('M-9-1v-47l18-14l21 14v40Z','#cad1b9')
    + shape('M-12-47L9-66l24 17l-3 4L9-58L-8-43Z','#a18b77')
    + shape('M0-6v-17l8-1v17ZM13-36l8-1v10l-8 1ZM-26-29l7-1v9l-7 1Z',blue),
  balance: shape('M-14 1q14-8 30 0l-1 3l-28 1Z',wood)
    + shape('M1 0V-61M-29-48L27-56','none','#8c8068',2.8)
    + oval(1,-61,3,3,ochre) + shape('M-29-48l-13 30h26ZM27-56l-13 28h26Z','none','#9b8d74',1)
    + shape('M-43-18q13 18 28 0ZM12-28q15 17 29 0Z','#c7a16a'),
  abacus: shape('M-31 1L-28-53L28-49L27 5L22 4L23-45L-23-48L-26 1Z',wood)
    + [-37,-24,-11].map((y,row)=>shape(`M-25 ${y}l49 4`,'none','#a89783',1.5)
       + [-16,-9,7,14].map((x,i)=>oval(x+(row%2)*2,y+(x+25)*.08,3,5.2,[clay,ochre,blue][(row+i)%3],ink)).join('')).join(''),
  board: shape('M-36-10L-35-62L32-60L32-9Z','#cfb48d')
    + shape('M-27-49l20-3l3 16l-22 3ZM3-32l21 3l-2 14l-20-3Z',paper)
    + shape('M2-53l17-2l3 15l-16 2Z',moss)
    + shape('M-34-7l-4 9M29-8l3 10M-25-44l10-1m-8 4l8-1M5-26l12 2','none','#93826e',1.6)
    + oval(-17,-49,2,2,clay)+oval(12,-51,2,2,clay)+oval(14,-29,2,2,clay)
};

Object.assign(props, {
  pencil, cup,
  plant: succulent,
  vase: sprigVase,
  tea: place(cup,-14,-4,1.35) + place(cup,17,-2,.85)
    + shape('M-31 0Q-3-10 30 1Q12 13-31 3Z', '#ceb594') + place(cup,-12,-3) + place(cup,14,-2,.8),
  journal: shape('M-39-13L-27-40Q-9-42 2-32Q17-38 34-32L30-3Q10-8-3-5Q-17-16-39-13Z','#a4aea2')
    + shape('M-36-17L-25-42Q-8-44 1-34Q18-41 33-36L27-8Q10-12-4-9Q-17-19-36-17Z',paper)
    + shape('M1-34L-4-9M-26-35q11-2 18 3M-28-29q10-2 18 3M6-26q9-4 17-3M6-20q8-4 16-3','none','#b4a68f',1.3)
    + place(pencil,23,1,.5),
  lantern: shape('M-13-6L-10-38L12-39L16-7Z','#ebd8a4')
    + shape('M-17-37L-9-45L9-45L16-40L13-37ZM-16-7L16-8L18-2L-16 0Z', '#91a8a3')
    + shape('M-8-44Q-14-69-1-70Q12-70 9-45M-8-36l19 26M11-37L-8-9','none',ink,1.7)
    + oval(1,-17,3,7,'#d2a369'),
  clock: shape('M-24 0L-23-38Q-23-60 0-62Q24-62 24-40L23 4Z',wood)
    + oval(0,-37,17,18,paper,ink)
    + shape('M0-50v12l10 3M-13-37h3M0-23v-3M12-38h-3M-18-5l35 2','none',ink,1.6),
  gramophone: shape('M-25-6L-22-21L15-24L28-17L25-2L-12 4Z',wood)
    + oval(0,-19,17,6,'#6e7874') + oval(1,-19,5,2,clay)
    + shape('M10-22Q26-40 9-45L3-41M8-43Q3-52-15-54L-21-76Q3-68 15-49Z',ochre)
    + shape('M-21-77Q-31-69-18-53Q-7-48-11-59Z','#ceab79'),
  wheel: oval(0,-37,23,24,'#d2ba8a',ink) + oval(0,-37,19,20,'#e2d9be',ink)
    + shape('M-1-15v-43M-20-37h40M-14-51l29 29M13-52l-28 30M-16 1L0-38L17 2','none','#8e8774',1.8)
    + oval(0,-37,3,3,clay) + shape('M-18 1l38 2','none',wood,3),
  thread: shape('M-21-5L-21-32L4-33L6-4Z','#cf9890')
    + oval(-8,-32,16,4,wood,ink) + oval(-8,-4,17,4,wood,ink)
    + shape('M-20-27l22 4M-20-21l23 4M-20-15l22 4M2-9Q14-22 23-17Q33-9 21-3Q14 1 29 2','none','#9c716c',1.5)
    + shape('M14-3l13-40M26-41l1 4','none',ink,1.5),
  map: shape('M-34-8L-31-43L-12-52L9-45L31-54L28-16L7-7L-13-15Z',paper)
    + shape('M-12-50l-2 34M8-44L7-9','none',wood,1)
    + shape('M-29-25q12-17 21-7t20 2l13-11','none',blue,3)
    + shape('M-23-18Q-16-38-2-34Q8-28 17-42','none',clay,1.6) + oval(17,-42,3,3,clay),
  bell: shape('M-28-4L28-4L25 1L-25 2Z',wood)
    + shape('M-24-6Q-22-33 0-34Q22-34 24-6Z',ochre)
    + shape('M-14-12Q-12-25-3-27M-2-35v-7M-7-42l12 1','none',ink,2),
  books: shape('M-30-1l1-37l10-1l-1 39Z',clay) + shape('M-19 0l2-45l12-1l-2 46Z',blue)
    + shape('M-4 0l-1-34l13 1l2 34Z',ochre) + shape('M12-32l9-4l14 32l-10 4Z',moss)
    + shape('M-26-30l4 1M-13-37l5 1M-13-9l4 1M0-23l5 1M19-27l6-3M24-7l5-3','none',paper,1.5),
  mirror: oval(0,-41,24,32,wood,ink) + oval(0,-41,20,28,blue,ink)
    + shape('M-14-34L9-58M-10-25L15-51','none','#dce1d5',2)
    + shape('M-26-42Q-28-8-1-9Q24-8 26-38M-1-8v8M-15 2q11-4 28 0','none',ink,2.2),
  hourglass: shape('M-15-57L16-56Q17-40 4-32Q1-29 6-25Q19-15 16-1L-16-2Q-16-18-4-26Q1-30-4-34Q-17-42-15-57Z','#c2d2c9')
    + shape('M-13-46l26 1Q10-39 2-33L0-24Q-1-34-7-38ZM-14-4Q-8-13 1-14Q11-10 14-3Z',ochre,'none')
    + shape('M-19-58l38 2M-19-1l38 1','none',wood,4),
  radio: shape('M-28-7l1-30q0-6 6-6l43 2q6 1 6 7L26-4Z',clay)
    + shape('M-19-43L14-68M-21-34l38 2l-1 8l-38-2Z',paper)
    + shape('M-19-16l20 1M-19-12l20 1M-19-8l18 1','none',ink,1.2)
    + oval(15,-13,5,5,ochre,ink),
  watering: shape('M-18-6l-4-29l30-3l4 29q-12 8-30 3Z','#99b1a8')
    + shape('M8-32q23-10 18 8q-2 8-14 9M-20-22l-18-13l-4-9l7-3l5 10l10 5','none','#738d83',3.5)
    + shape('M-16-29q10 3 20-2M-13-22l2 10','none','#d7dbc2',1.5),
  keys: oval(-9,-35,15,15,'none',ink)
    + shape('M-20-29l-8 25l5 2l3-6l5 1l2-6l-4-2l3-12ZM-6-21L1 2l8-2l-1-7l-5 1l-4-18Z',ochre)
    + shape('M5-35l24 8l-6 15l-19-8Z',clay),
  keyboard: shape('M-35-12l12-22l55 6l-12 24Z','#b5a490')
    + shape('M-25-28l49 5M-27-23l49 5M-29-18l49 5M-19-31l-7 17M-11-29l-7 17M-3-28l-7 17M5-28l-7 17M13-26l-7 17M21-25l-7 17','none',paper,1.8),
  globe: oval(0,-38,21,22,blue,ink)
    + shape('M-18-41q4-15 13-16l6 8l-7 5l1 8l-10 3Zm21 6l13-10l2 11l-6 11Z',moss,'none')
    + shape('M14-62Q39-33 9-14M-14-16L15-61M4-14l-2 13M-12 1q12-5 29 2','none',wood,2.7),
  jars: [-19,0,19].map((x,i)=>place(
    shape('M-8-1q-2-5-1-14l3-6v-5h13v5l3 6v14Z','#c9d7cb')
    + shape('M-6-26l13 0','none',wood,3) + oval(1,-7,6,3,[ochre,blue,clay][i]),x,0,[.85,1.32,1][i])).join(''),
  loom: shape('M-28 1L-27-63L25-60L24 4Z',wood)
    + shape('M-21-6l1-48l38 2l-1 49Z','#e3d4b5')
    + shape('M-19-35l36 2v9l-36-2ZM-18-18l35 2v8l-35-2Z',clay,'none')
    + shape('M-16-55l-1 52M-10-54l-1 51M-3-54l-1 51M3-54L2-3M9-54L8-3M15-53L14-2','none','#968e79',.8),
  tickets: shape('M-23-15q-9-31 12-38q18-3 22 15l3 14l20 9l-13 15Z', '#d8af85')
    + oval(-6,-34,14,18,'#e7c99e',ink) + oval(-6,-34,6,9,paper,ink)
    + shape('M5-32Q6-18 18-15l13 6l-10 8l-30-14Q6-18 5-32Z','#e9d5b4')
    + shape('M7-18l7 4m5-1l-6 6','none','#9c8270',1.3),
  prism: shape('M-31-5L-6-55L24-15L10 2Z','#a5bdc0')
    + shape('M-6-55L10 2L24-15Z','#b6a4b1')
    + shape('M-28-7l33 5M-1-40L8-9','none',paper,1.5)
    + shape('M-35-25l24-4M17-25l24-8M19-20l22-2M20-16l19 4','none',ochre,2),
  windmill: shape('M-16 0l7-43l18 2l10 40Z','#d0b99b')
    + shape('M-14-42l14-15l15 17Z',clay)
    + shape('M0-40l-26-19l-6 7l24 15l-18 18l7 7l19-23l22 17l6-8l-22-15l16-21l-7-7Z','#dcd4b4'),
  stone: shape('M-28-1q-7-13 10-16q19-6 38 2q12 9-4 15Z','#9da9a0')
    + shape('M-20-16q-6-12 5-15q15-4 27 2q9 7-6 13Z','#ceb493')
    + shape('M-11-31q-5-10 6-13q14-4 19 6q0 9-14 7Z','#b89d9a'),
  cushion: shape('M-30-7Q-26-27-12-33Q2-29 18-28L27-10Q17 3 2 4Z','#bf9590')
    + shape('M-21-11q15 12 39 0M-13-29l24 23M-7-29l24 21','none','#e5c6b3',1.4)
});

const benchTop = shape('M-56-16L-34-26L55-16L35-7Z','#c8aa83')
  + shape('M-56-16l91 9l20-9v5L36-2l-92-9Z',wood)
  + shape('M-50-10l-1 12M29-3l2 12M49-10l1 9','none','#857361',3);
const archedWindow = shape('M-46-6l1-53q0-31 33-35q29-1 32 26l-1 64Z','#ceb797')
  + shape('M-39-10l1-47q1-23 25-28q23-2 26 20l-1 55Z','#c6d4cc')
  + shape('M-38-31q13-21 29-13t20-4v40h-50Z','#b1bca2','none')
  + shape('M-15-83v72M-38-54l50 4','none','#baab90',2.5)
  + shape('M-49-5l70 4','none','#a18768',3.4);
const floorMat = oval(-5,0,63,10,'#d3baa5')
  + oval(-5,-1,55,7,'none','#dfcdb3')
  + shape('M-67-3l-5 2M-66 0l-5 2M-63 3l-5 2M51 1l7 2M50 3l6 2','none','#b79b85',1.3);
const bookShelf = shape('M-62-4l1-86l5-2l3 88ZM5-4l1-80l5 0v82Z',wood)
  + shape('M-60-82l70 6l12-5l-68-7ZM-60-44l70 6l12-5l-68-7ZM-60-5l70 6l12-5l-68-7Z','#bea27e')
  + place(props.books,-28,-46,.53) + place(cup,-48,-9,.8);
const canopy = shape('M-48 0l1-78M46 5l2-73','none','#907e66',3.3)
  + shape('M-60-73l14-19l94 7l13 18Z','#e3c9a6')
  + shape('M-59-73l16 1l11-19l-13-1ZM-27-71l14 1l4-18l-13-1ZM6-68l15 1l-4-19l-13-1ZM38-66l14 1l-10-18l-12-1Z','#b98071','none')
  + shape('M-59-73q9 13 16 1q11 14 18 1q10 13 17 1q10 13 17 1q10 13 17 1q12 13 20 2q10 10 16-1','none','#9c8270',1.5);
const glassHouse = shape('M-57-4l2-52l29-33l54 0l23 25l1 61l-46 9Z','#d9dfcc','#99a79b',1.4)
  + shape('M-57-6l52 8V-57l-22-32M-54-56l49 0l56-9M-4-57l31-32M-31-52l1 47M22-59v58','none','#9fa99a',1.7)
  + shape('M-48-37l12-12M7-30l12-14M29-50l13-13','none','#eff0d9',1.3)
  + place(twig,-43,-2,.8,-18) + place(twig,45,0,.64,16);
const pinRail = shape('M-58-1l2-80M50 4l1-75','none',wood,3)
  + shape('M-58-76q44 19 108 4M-56-65q48 16 107 6','none','#a58f75',1.5)
  + shape('M-46-69l20 3l-4 19l-20-5Z',paper)
  + shape('M-12-63l17 1l-1 16l-19-1Z','#cba192')
  + shape('M18-63l19-2l2 19l-20 1Z','#a9beb4')
  + shape('M-37-71v7M-5-67v7M27-68v7','none','#9b7a60',2);
const garden = shape('M-63-5q24-17 56-12q32-12 65 4q8 9-24 16q-46 7-97-8Z','#c0c7aa','#a4aa91',1)
  + place(twig,-48,-8,.99,-21) + place(twig,-43,-9,.76,14) + place(twig,48,-6,.63,15)
  + shape('M-56-11l-4-8m10 7l-1-8M40-7l6-4M-32 0l4-4','none','#8e9d7e',1.3);
const alcove = shape('M-58 0v-49q1-44 45-45q45-2 48 39v63Z','#d4b6a5')
  + shape('M-50-4v-44q0-34 34-36q38-4 41 32v53Z','#e8d4b7')
  + shape('M-43-27q1-23 3-31M-38-62l6-8M28-29v14','none','#c7ac93',1.4)
  + floorMat;
const kiosk = shape('M-52-2v-70l13-8l78 8v75Z','#c8d2be')
  + shape('M-45-30v-33l69 5v33Z',paper)
  + shape('M-51-26l73 7l16-6l-72-8Z',wood)
  + shape('M-46-15l30 3v10l-30-4ZM-10-11l31 3v10l-31-3Z','none','#a3af9e',1)
  + shape('M-54-73l13-10l84 7l-5 7Z','#b5b99d');
const easelBoard = shape('M-52 3l15-90l6 2L-45 3ZM45 5l-9-80l5 0l11 84Z',wood)
  + shape('M-48-30l7-56l80 8l-3 54Z','#d2b990')
  + shape('M-42-35l6-45l69 6l-3 45Z','#e9ddc4')
  + shape('M-38-66q14-14 26-6m17 7l15 2M-38-43l18 2','none','#cfb89b',1);
const glassCase = shape('M-46-3l1-43q2-41 45-40q44 3 44 43l-1 43Z','#e1e6d6','#a3b3a4')
  + shape('M-37-36q1-26 17-35m-14 43l2-9M32-57l4 18','none','#faf2db',1.8)
  + shape('M-54-4q48-12 99 1l1 7q-48 10-101-2Z',wood);
const curtain = shape('M-46-82l95 8','none','#927b63',3)
  + shape('M-45-81l26 2q-9 23-18 32l8 42l-23 1l6-48Z','#c79b8c')
  + shape('M25-75l22 2l-2 71l-15 3l4-41q-6-12-9-35Z','#d7ad99')
  + shape('M-39-75q0 13-5 28M-31-76l-8 24M38-67l3 19M-51-45l14 1m71 5l12-1','none','#ac8374',1.2);
const layouts = {
  glass: {back:glassHouse, main:[3,-3,.95], side:[-33,-6,.55]},
  desk: {back:benchTop, main:[8,-18,.87], side:[-35,-19,.58]},
  shelves: {back:bookShelf, main:[17,1,.91], side:[-34,-8,.55]},
  window: {back:archedWindow+floorMat, main:[16,-1,1], side:[-34,-6,.55]},
  studio: {back:easelBoard, main:[8,0,.95], side:[-35,-3,.63]},
  niche: {back:alcove, main:[11,-2,.92], side:[-32,-4,.65]},
  display: {back:glassCase, main:[2,-5,.95], side:[-32,-5,.42]},
  garden: {back:garden, main:[1,-1,1], side:[36,-4,.55]},
  stall: {back:canopy+benchTop, main:[10,-17,.86], side:[-34,-21,.53]},
  archive: {back:pinRail, main:[14,1,.90], side:[-35,-1,.65]},
  counter: {back:kiosk, main:[11,-25,.68], side:[-33,-30,.43]},
  drape: {back:curtain+floorMat, main:[6,-1,.97], side:[-38,-2,.6]}
};

// Each proposal chooses a different physical setting, focal piece, and
// companion object. The first proposal is the provisional actual journey art.
const scenes = {
  today: [
    ['Fide serası','glass','seeds','watering'], ['Başlangıç atlası','desk','map','pencil'],
    ['Yol ayrımı','garden','sign','stone'], ['İlk sayfa','window','journal','vase'],
    ['Yola hazırlık','niche','case','map']
  ],
  'reason-detail': [
    ['Açık zarf','desk','letter','vase'], ['Kelimelerin tezgâhı','stall','keyboard','journal'],
    ['Bir sayfa ayır','shelves','journal','pencil'], ['Renkle anlat','studio','easel','jars'],
    ['Hikâye kutusu','niche','case','letter']
  ],
  history: [
    ['Hatıra rafı','shelves','photos','clock'], ['Yolculuk sandığı','archive','case','tickets'],
    ['Eski istasyon','counter','clock','map'], ['Zaman fanusu','display','hourglass','stone'],
    ['Önceki durak','window','sign','case']
  ],
  experience: [
    ['Yanında kalanlar','window','case','photos'], ['Mektup çekmecesi','shelves','drawers','letter'],
    ['Hatıra panosu','archive','board','journal'], ['İzi kalan iplik','studio','loom','thread'],
    ['Deneyim defteri','desk','journal','photos']
  ],
  listening: [
    ['İki sandalye','niche','armchair','armchair'], ['Çay molası','desk','tea','vase'],
    ['Ses köşesi','drape','gramophone','books'], ['Sessiz bahçe','garden','cushion','stone'],
    ['Açık frekans','window','radio','cup']
  ],
  approach: [
    ['Farklı açılar','studio','prism','easel'], ['Birlikte dokumak','desk','loom','thread'],
    ['Haritayı açmak','garden','map','prism'], ['Yakından bakmak','window','mirror','photos'],
    ['Çalışma tezgâhı','stall','easel','jars']
  ],
  continuity: [
    ['Takvim köşesi','window','calendar','plant'], ['İlmek ilmek','shelves','loom','thread'],
    ['Bakım bahçesi','garden','watering','seeds'], ['Dönen çark','studio','wheel','clock'],
    ['Biriken notlar','archive','journal','letter']
  ],
  'comfort-detail': [
    ['Dokuma sepeti','drape','textile','cushion'], ['Kendine bir köşe','window','armchair','cup'],
    ['Sıcak bir ışık','niche','lantern','books'], ['Sessiz bir ezgi','desk','radio','vase'],
    ['Küçük sera','glass','plant','watering']
  ],
  anchors: [
    ['Pencere yanı masa','window','laptop','armchair'], ['Karşılıklı koltuklar','drape','armchair','armchair'],
    ['Yazı masası','desk','keyboard','laptop'], ['Açık kapı','niche','keys','case'],
    ['Görüşme takvimi','archive','calendar','letter']
  ],
  curiosity: [
    ['Merak çekmeceleri','shelves','drawers','books'], ['Soru postanesi','stall','postbox','letter'],
    ['Danışma zili','counter','bell','journal'], ['İz sürmek','display','prism','map'],
    ['Sorular duvarı','archive','board','pencil']
  ],
  'question-detail': [
    ['Mektup sandığı','garden','postbox','letter'], ['Tek sayfa','desk','journal','pencil'],
    ['Bir not iliştir','archive','board','letter'], ['Sesli soru','drape','radio','gramophone'],
    ['Klavye başında','window','keyboard','cup']
  ],
  needs: [
    ['Yol tabelası','garden','sign','map'], ['Danışma gişesi','counter','bell','tickets'],
    ['Yol feneri','niche','lantern','case'], ['İletişim masası','desk','laptop','letter'],
    ['Rehber rafı','shelves','books','globe']
  ],
  city: [
    ['Mahalle maketi','display','houses','plant'], ['Kent haritası','desk','map','houses'],
    ['Seyahat gişesi','counter','tickets','case'], ['Kent meydanı','garden','clock','houses'],
    ['Pencereden şehir','window','globe','map']
  ],
  budget: [
    ['Denge terazisi','stall','balance','jars'], ['Üç kavanoz','window','jars','journal'],
    ['Hesap masası','desk','abacus','pencil'], ['Bütçe defteri','shelves','journal','drawers'],
    ['Bilet seçenekleri','counter','tickets','balance']
  ],
  amount: [
    ['Sayma çerçevesi','desk','abacus','jars'], ['Pay ayırmak','shelves','jars','balance'],
    ['Tutar defteri','window','journal','pencil'], ['Küçük kasa','counter','drawers','keys'],
    ['Ölçü tezgâhı','studio','balance','abacus']
  ],
  preferences: [
    ['Tercih panosu','archive','board','calendar'], ['Günün saati','window','clock','tea'],
    ['Sana ayrılan sayfa','desk','journal','vase'], ['Rahat bir köşe','niche','cushion','lantern'],
    ['Son not','stall','letter','postbox']
  ]
};

export function landingVariants(stageId) {
  const choices = Object.hasOwn(scenes, stageId) ? scenes[stageId] : scenes.today;
  return choices.map(([label,setting]) => ({id:setting,label}));
}

// A repeated pencil stroke and broken paper flecks add tooth to the solid
// washes without running a noise filter on the moving SVG.
function pencilWashes(art, prefix) {
  let definitions = '';
  for (const color of [clay, ochre, moss, blue, paper, wood]) {
    const paint = `fill="${color}"`;
    if (!art.includes(paint)) continue;
    const swatch = `${prefix}-${color.slice(1)}`;
    art = art.replaceAll(paint, `fill="url(#${swatch})"`);
    definitions += `<pattern id="${swatch}" patternUnits="userSpaceOnUse" width="8" height="7">
      <rect width="8" height="7" fill="${color}"/>
      <path d="M.5 4.5l2.5-1M4.5 1.7l1.8-.6M6 6.8l1.3-.5" stroke="#fff4dd" stroke-width=".7" opacity=".46"/>
      <path d="M3.3 5.6l1.5-.6" stroke="#66594d" stroke-width=".55" opacity=".24"/>
    </pattern>`;
  }
  return `<defs>${definitions}</defs>${art}`;
}

export function landingArt(stageId, variantId) {
  const id = Object.hasOwn(scenes, stageId) ? stageId : 'today';
  const choices = scenes[id];
  const [label,setting,main,side] = choices.find(choice => choice[1] === variantId) ?? choices[0];
  const layout = layouts[setting];
  const art = layout.back + place(props[side],...layout.side) + place(props[main],...layout.main);
  return `<g data-artwork="${id}" data-composition="${setting}" stroke-linejoin="round" stroke-linecap="round">
    <title>${label}</title>
    ${oval(0,2,59,9,'#aa937438')}${pencilWashes(art, `pencil-${id}-${setting}`)}
  </g>`;
}
