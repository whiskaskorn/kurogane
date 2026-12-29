// Гербы вместо аватарок. Цвет в чёрно-белой геральдике издавна передают штриховкой:
// вертикальная означает красный, горизонтальная синий, косая зелёный, точки золото.
const TINCT = ['bone', 'gules', 'azure', 'vert', 'purpure', 'sable', 'or'];
export const defs = `<clipPath id="sh"><path d="M5 4H95V56Q94 92 50 114Q6 92 5 56Z"/></clipPath>
<pattern id="t-gules" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M2 0V6"/></pattern>
<pattern id="t-azure" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 2H6"/></pattern>
<pattern id="t-vert" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M2 0V6"/></pattern>
<pattern id="t-purpure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M2 0V6"/></pattern>
<pattern id="t-sable" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M2 0V6M0 2H6"/></pattern>
<pattern id="t-or" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.300"/><circle cx="6" cy="6" r="1.300"/></pattern>`;
// поле делится надвое: чем закрашена вторая часть
const FIELD = [
  '',
  'M50 0H100V120H50Z',
  'M0 56H100V120H0Z',
  'M0 0L100 104V120H0Z',
  'M0 0H50V56H100V120H50V56H0Z',
  'M0 120L50 52L100 120Z',
  'M0 0H100V34H0Z',
  'M33 0H67V120H33Z',
  'M0 0H24L100 80V108Z',
  'M37 0H63V42H100V68H63V120H37V68H0V42H37Z',
];
const SIGN = [
  'M50 14L55 24V64H70V71H55V88L50 94L45 88V71H30V64H45V24Z', // меч
  'M28 32H37V40H45V32H55V40H63V32H72V52H66V88H56V74Q50 66 44 74V88H34V52H28Z', // башня
  'M60 28A30 30 0 1 0 60 86A24 24 0 1 1 60 28Z', // полумесяц
  'M50 24L57 47H81L62 61L69 85L50 70L31 85L38 61L19 47H43Z', // звезда
  'M42 26H58L55 50L79 47V63L55 60L58 84H42L45 60L21 63V47L45 50Z', // лапчатый крест
  'M26 66L21 34L38 48L50 28L62 48L79 34L74 66ZM26 72H74V80H26Z', // корона
  'M50 20Q74 46 66 66Q62 56 57 54Q62 74 50 90Q38 74 43 54Q38 56 34 66Q26 46 50 20Z', // пламя
  'M50 22Q72 24 72 48V68L60 84H40L28 68V48Q28 24 50 22ZM34 50H66V56H34ZM47 62H53V80H47Z', // шлем
  'M50 40Q58 26 84 24Q80 34 72 38Q78 40 78 46Q68 46 64 54Q58 58 56 66L60 88L50 80L40 88L44 66Q42 58 36 54Q32 46 22 46Q22 40 28 38Q20 34 16 24Q42 26 50 40Z', // ворон
];
function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
export function crest(name, turn = 0) {
  let h = hash(name.trim().toLowerCase() + '|' + turn);
  const pick = (n) => {
    h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    return h % n;
  };
  const a = pick(TINCT.length);
  let b = pick(TINCT.length - 1);
  if (b >= a) b++;
  const f = FIELD[pick(FIELD.length)],
    s = SIGN[pick(SIGN.length)],
    fill = (i) => (TINCT[i] === 'bone' ? 'var(--bone)' : `url(#t-${TINCT[i]})`);
  const light = TINCT[a] === 'bone' || (f && TINCT[b] === 'bone');
  return `<svg class="crest" viewBox="0 0 100 118" aria-hidden="true"><g clip-path="url(#sh)"><rect width="100" height="120" fill="var(--ink)"/><rect width="100" height="120" fill="${fill(a)}"/>${f ? `<path d="${f}" fill="var(--ink)"/><path d="${f}" fill="${fill(b)}" stroke="var(--bone)" stroke-width="2"/>` : ''}<path d="${s}" fill="${light ? 'var(--ink)' : 'var(--bone)'}" stroke="${light ? 'var(--bone)' : 'var(--ink)'}" stroke-width="5" paint-order="stroke" fill-rule="evenodd"/></g><path d="M5 4H95V56Q94 92 50 114Q6 92 5 56Z" fill="none" stroke="var(--bone)" stroke-width="4"/></svg>`;
}
