// Core: DOM helper, state, router, UI primitives, icons, IndexedDB.
import { VO } from './data-vo.js';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rand(a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const fmtTime = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// Skip null/false/'' children everywhere (lets views use `cond ? el : null` freely)
const _rc = Element.prototype.replaceChildren, _ap = Element.prototype.append;
Element.prototype.replaceChildren = function (...k) { return _rc.apply(this, k.flat(Infinity).filter((x) => x != null && x !== false && x !== '')); };
Element.prototype.append = function (...k) { return _ap.apply(this, k.flat(Infinity).filter((x) => x != null && x !== false && x !== '')); };
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = typeof sv === 'number' && !/^(opacity|zIndex|flex|fontWeight|lineHeight|order)$/.test(sk) ? sv + 'px' : sv; }
    else if (k in el && k !== 'list' && k !== 'type') { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

// ---------- icons (24px stroke set) ----------
// Filled icons: Material Symbols Rounded (fill, weight 700), Apache-2.0.
function STAR(filled) {
  const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 165 : 380; return (480 + r * Math.cos(a)).toFixed(1) + ' ' + (-470 + r * Math.sin(a)).toFixed(1); });
  const d = 'M' + pts.join('L') + 'Z';
  return filled ? '<path d="' + d + '" style="stroke:currentColor;stroke-width:60;stroke-linejoin:round"/>' : '<path d="' + d + '" style="fill:none;stroke:currentColor;stroke-width:64;stroke-linejoin:round"/>';
}
const P = {
  search: 'M372-312q-115.16 0-195.08-80Q97-472 97-585t80-193q80-80 193.5-80t193 80Q643-698 643-584.85q0 44.85-12.5 83.35Q618-463 593-429l236 234q14 14.56 14 34.28T829-127q-14.53 15-34.49 15-19.95 0-33.51-15L526-361q-29 22.92-68.46 35.96Q418.08-312 372-312Zm-.65-94q74.9 0 126.28-52.25Q549-510.5 549-585t-51.52-126.75Q445.96-764 371.35-764q-75.43 0-127.89 52.25Q191-659.5 191-585t52.31 126.75Q295.62-406 371.35-406Z',
  chev: 'M506-481 341-646q-14-14-13.5-33t14.5-33q14-14 33.5-14t33.5 14l197 197q7 7 11 16t4 18q0 9-4 18t-11 16L408-249q-14 14-33 13.5T342-250q-14-14-14-33.5t14-33.5l164-164Z',
  back: 'm394-480 303 303q15 16 15.5 40T697-96q-17 16-41 16t-40-16L298-414q-14-14-20.5-31t-6.5-35q0-18 6.5-35t20.5-31l319-318q16-17 39-17t41 17q15 17 15.5 40.5T697-783L394-480Z',
  plus: 'M433-433H222q-19.75 0-33.37-13.68Q175-460.35 175-480.18q0-19.82 13.63-33.32Q202.25-527 222-527h211v-211q0-19.63 13.68-33.81Q460.35-786 480.18-786q19.82 0 33.32 14.19Q527-757.63 527-738v211h211q19.63 0 33.81 13.68Q786-499.65 786-479.82q0 19.82-14.19 33.32Q757.63-433 738-433H527v211q0 19.75-13.68 33.37Q499.65-175 479.82-175q-19.82 0-33.32-13.63Q433-202.25 433-222v-211Z',
  x: 'M480-414 282-216q-14 14-33 14t-33-14q-14-14-14-33t14-33l198-198-198-198q-14-14-14-33t14-33q14-14 33-14t33 14l198 198 198-198q14-14 33-14t33 14q14 14 14 33t-14 33L546-480l198 198q14 14 14 33t-14 33q-14 14-33 14t-33-14L480-414Z',
  shuffle: 'M613-135q-17.75 0-29.37-11.68Q572-158.35 572-176.18 572-193 583.63-205q11.62-12 29.37-12h68L548-349q-12-12-12-29t12-29q13-12 30-12.5t29 11.5l135 132v-69q0-17.75 12.18-29.38 12.17-11.62 30-11.62Q802-386 814-374.38q12 11.63 12 29.38v163q0 19.75-14.12 33.37Q797.75-135 778-135H613Zm-465-13q-13-12-12.5-29t12.5-29l535-536h-70q-17.75 0-29.37-12.18-11.63-12.17-11.63-30Q572-802 584.13-814q12.12-12 29.87-12h164q19.75 0 33.88 14.12Q826-797.75 826-778v163q0 17.75-12.18 29.87-12.17 12.13-30 12.13Q766-573 754-585.13q-12-12.12-12-29.87v-68L206-147q-12 13-29 13t-29-14Zm0-607q-12-12-12-29t12-30q12-13 28.6-13t29.4 12l208 208q13 14 13 30.6T415-548q-13 12-30 12.5T355-548L148-755Z',
  check: 'm378-358 350-349q14.36-14 34.18-14T796-706.95q14 14.06 14 33.8 0 19.75-14 34.15L412-256q-14.36 14-34.18 14T344-256L164-436q-14-14.47-14-34.23Q150-490 164.05-504q14.06-14 33.8-14 19.75 0 34.15 14l146 146Z',
  timer: 'M378.12-860q-18.24 0-29.68-12.18-11.44-12.17-11.44-30 0-17.82 11.44-29.32t29.68-11.5h203.76q18.25 0 29.68 11.49Q623-920.02 623-901.82 623-884 611.56-872q-11.43 12-29.68 12H378.12Zm101.84 468q17.42 0 29.23-11.79Q521-415.58 521-433v-150q0-17.42-11.78-29.21Q497.45-624 480.04-624t-29.23 11.79Q439-600.42 439-583v150q0 17.42 11.78 29.21Q462.55-392 479.96-392Zm-.19 357q-80.24 0-150.18-30.34-69.94-30.34-122.27-82.5Q155-200 125-269.86q-30-69.85-30-150 0-80.14 30.09-150.09 30.09-69.96 82.41-122.47 52.33-52.5 122.27-83.04Q399.71-806 480-806q69 0 130 22t108 63l31-31q13-13 30-13t30 13.5q13 13.5 13 30.5t-13 30l-30 30q37 42 62 101t25 140q0 80.36-30.4 150.4t-82.87 122.07q-52.47 52.02-122.6 82.27Q560-35 479.77-35Z',
  trash: 'M253-95q-40.21 0-67.61-27.1Q158-149.2 158-189v-553h-11q-19.75 0-33.37-13.68Q100-769.35 100-789.18q0-19.82 13.63-33.32Q127.25-836 147-836h184q0-20 13.63-34 13.62-14 33.37-14h203q19.75 0 33.38 14.19Q628-855.63 628-836h185q19.75 0 33.38 13.68Q860-808.65 860-788.82q0 19.82-13.62 33.32Q832.75-742 813-742h-11v553q0 39.8-27.39 66.9Q747.21-95 707-95H253Zm139.68-172Q409-267 420-278.26T431-305v-323q0-15.47-11.31-26.74Q408.37-666 392.82-666 376-666 365-654.74q-11 11.27-11 26.74v323q0 15.48 11.18 26.74Q376.35-267 392.68-267Zm175.69 0q15.63 0 27.13-11.26Q607-289.52 607-305v-323q0-15.47-11.57-26.74Q583.86-666 567.93-666t-27.43 11.26Q529-643.47 529-628v323q0 15.48 11.87 26.74Q552.74-267 568.37-267Z',
  edit: 'M142-95q-20 0-33.5-13.5T95-142v-89q0-19 7.5-37t20.5-31l545-545q9-10 22.5-15.5T718-865q13 0 26 5.5t25 14.5l77 74q10 12 15 25.5t5 27.5q0 14-5.5 27.5T846-667L301-123q-14 13-31.5 20.5T233-95h-91Zm581-585 40-39-42-43-41 40 43 42Z',
  globe: 'M480-55q-89 0-166.5-33t-135-91Q121-237 88-315T55-482q0-89 33-166.5T178.5-783q57.5-57 135-90T480-906q89 0 166.5 33t135 90q57.5 57 91 134.5T906-482q0 89-33.5 167t-91 136q-57.5 58-135 91T480-55Zm-1-91q32-35 55-80.5T573-336H388q13 60 36 107t55 83Zm-82-12q-26-36-42.5-80T326-336H180q36 70 85 109.5T397-158Zm165-1q70-22 126.5-67.5T779-336H635q-13 53-30 97t-43 80ZM161-393h154q-3-27-3.5-48t-.5-41q0-25 1-43.5t4-42.5H161q-7 24-9.5 42t-2.5 44q0 25 2.5 45t9.5 44Zm216 0h207q3-31 3.5-50t.5-39q0-20-.5-37.5T584-568H377q-4 31-5 48.5t-1 37.5q0 20 1 39t5 50Zm267 0h154q6-24 9-44t3-45q0-26-3-44t-9-42H645q1 36 2 53t1 33q0 21-1.5 40t-2.5 49Zm-10-233h145q-32-67-88.5-112.5T561-802q26 36 43 78.5t30 97.5Zm-246 0h186q-10-51-36-100.5T479-812q-29 26-50.5 69T388-626Zm-208 0h147q11-52 26.5-94t42.5-81q-74 18-128.5 62T180-626Z',
  cards: 'm127-136-23-7q-32.6-14-44.3-48Q48-225 67-258l60-136v258Zm186 78q-34 0-58-24t-24-58v-207l92 262q1 8 5 14t11 13h-26Zm221-9q-32 12-64.5-4.5T424-122L233-641q-14-34 2-65t51-45l318-115q33-11 65 5t46 50l191 514q9 35-5.5 68T851-183L534-67Zm-73-497q16.3 0 29.15-12.45Q503-588.9 503-606q0-16.3-12.99-29.15Q477.02-648 460.51-648q-16.51 0-29.01 12.99t-12.5 29.5q0 16.51 12.45 29.01T461-564Z',
  bulb: 'M479.96-34Q443-34 416.5-62.5T390-133h180q0 42-26.54 70.5Q516.93-34 479.96-34ZM346.93-201q-15.91 0-25.92-10.19-10.01-10.2-10.01-25.7 0-15.09 10.22-25.6Q331.45-273 347-273h267q15.13 0 25.06 10.52 9.94 10.52 9.94 25.6 0 15.09-9.94 25.49Q629.13-201 614-201H346.93ZM316-340q-72-47-116.5-117.79Q155-528.59 155-618q0-131.75 96.21-228.38Q347.41-943 479.71-943 612-943 709-846.38q97 96.63 97 228.38 0 89-44 160T644-340H316Z',
  users: 'M15-243q0-42 21.5-76T97-371q75-32 136.5-47T360-433q67 0 127.5 14.5T623-371q39 17 61 51t22 77v27q0 39-27.5 66.5T611-122H109q-39 0-66.5-27.5T15-216v-27Zm721 121q13-22 21.5-45t8.5-49v-21q0-68-29-116t-98-82q64 9 126.5 25T866-375q36 19 57.5 55t21.5 82v22q0 39-27.5 66.5T851-122H736ZM360-494q-72 0-117-45t-45-118q0-72 45-117t117-45q72 0 117.5 45T523-657q0 73-45.5 118T360-494Zm397-163q0 72-45.5 117.5T594-494q-12 0-24.5-2t-26.5-7q26-27 38.5-66t12.5-88q0-48-12.5-85.5T543-810q12-4 25-6.5t26-2.5q72 0 117.5 45.5T757-657Z',
  grid: 'M189-510q-38.73 0-66.36-27.64Q95-565.28 95-605v-166q0-38.72 27.64-66.86Q150.27-866 189-866h167q38.73 0 66.36 28.14Q450-809.72 450-771v166q0 39.72-27.64 67.36Q394.73-510 356-510H189Zm0 415q-38.73 0-66.36-27.64Q95-150.27 95-189v-167q0-38.73 27.64-66.36Q150.27-450 189-450h167q38.73 0 66.36 27.64Q450-394.73 450-356v167q0 38.73-27.64 66.36Q394.73-95 356-95H189Zm416-415q-39.72 0-67.36-27.64T510-605v-166q0-38.72 27.64-66.86T605-866h166q38.72 0 66.86 28.14T866-771v166q0 39.72-28.14 67.36T771-510H605Zm0 415q-39.72 0-67.36-27.64Q510-150.27 510-189v-167q0-38.73 27.64-66.36Q565.28-450 605-450h166q38.72 0 66.86 27.64Q866-394.73 866-356v167q0 38.73-28.14 66.36Q809.72-95 771-95H605Z',
  book: 'M512-222q50-25 98-37.5T712-272q38 0 78.5 6t69.5 16v-429q-34-18-72-25.5t-76-7.5q-54 0-104.5 16.5T512-649v427Zm-28 104q-8 0-16.5-1.5T452-126q-46-29-98.19-46-52.18-17-105.81-17-34.59 0-67.29 9.5Q148-170 115-159q-33 17-65.5-2.16T17-219v-462q0-25 11-46.2 11-21.2 33-32.8 44-18 90.5-27t94.39-9Q310-796 370-778.5T482-724q51-36 110-54t122.11-18q47.89 0 93.89 9.5t90 26.5q22 11.6 33.5 32.8Q943-706 943-681v473q0 37-33 53t-66-4q-32-12-64.71-21-32.7-9-67.29-9-53 0-102 17.5T516-126q-6 5-14.5 6.5T484-118Zm76-464q0-5.04 3.5-9.52Q567-596 572-599q30-11 61.5-17t66.5-6q22 0 43 2.57t41 7.67q6 1.06 11 7.27 5 6.22 5 12.49 0 12-7.5 17.5T774-572q-18-5-36-7.5t-38-2.5q-29 0-55.5 5T593-561q-14.88 5-23.94-1.17Q560-568.33 560-582Zm0 220q0-5.04 3.5-10.02Q567-377 572-380q30-11 61.5-16.5T700-402q22 0 43 2.57t41 7.67q6 1.06 11 7.27 5 6.22 5 12.49 0 12-7.5 17.5T774-352q-18-5-36-7.5t-38-2.5q-29 0-55.5 4.5T593-342q-14.88 5-23.94-.15Q560-347.31 560-362Zm0-110q0-5.04 3.5-9.52Q567-486 572-489q30-11 61.5-17t66.5-6q22 0 43 2.57t41 7.67q6 1.06 11 7.27 5 6.22 5 12.49 0 12-7.5 17.5T774-462q-18-5-36-7.5t-38-2.5q-29 0-55.5 5T593-451q-14.88 5-23.94-1.17Q560-458.33 560-472Z',
  pen: 'M599-448 448-599l152-152-31-31-205 205q-12 12-29 11.5T306-578q-12-12-12-29.5t12-29.5l191-190q34-35 73.5-35.5T645-827l16 14 43-42q16-17 36.5-17t37.5 17l76 76q16 16 16 38t-16 38L599-448ZM136-89q-20 0-33.5-13.5T89-137v-64q0-19 7.5-36.5T117-269l288-287 151 151-287 287q-14 14-31.5 21.5T201-89h-65Z',
  wallet: 'M189-95q-38.05 0-66.03-27.47Q95-149.95 95-189v-582q0-38.46 27.97-66.73Q150.95-866 189-866h582q39.46 0 67.23 28.27Q866-809.46 866-771v54H540q-54 0-90.5 36.56Q413-643.89 413-592v226q0 53 36.5 88.5T540-242h326v53q0 39-27.77 66.5T771-95H189Zm351-198q-33 0-54.5-20.57-21.5-20.58-21.5-52.68V-592q0-32 21.5-53t54.5-21h291q33 0 54.5 21t21.5 53v225.75q0 32.1-21.5 52.68Q864-293 831-293H540Zm112-123q25 0 44.5-19.5T716-481q0-25-19.5-44T652-544q-25 0-44.5 19T588-481q0 26 19.5 45.5T652-416Z',
  note: 'M355-248h251q14.9 0 24.95-10.57Q641-269.14 641-284.07T630.95-309Q620.9-319 606-319H354q-14.9 0-24.95 10.07-10.05 10.07-10.05 25t10.55 25.43Q340.1-248 355-248Zm0-170h251q14.9 0 24.95-10.57Q641-439.14 641-454.07T630.95-479Q620.9-489 606-489H354q-14.9 0-24.95 10.07-10.05 10.07-10.05 25t10.55 25.43Q340.1-418 355-418ZM229-55q-39.05 0-66.52-27.47Q135-109.95 135-149v-662q0-39.46 27.48-67.23Q189.95-906 229-906h323q19.31 0 37.16 8Q607-890 620-877l177 177q13 13 21 30.84 8 17.85 8 37.16v483q0 39.05-27.77 66.53Q770.46-55 731-55H229Zm313-617q0 19.75 13.63 33.37Q569.25-625 589-625h142L542-811v139Z',
  mic: 'M480-389q-55 0-92-38.92-37-38.91-37-95.08v-246q0-52.67 37.44-90.33Q425.88-897 479.94-897T572-859.33q38 37.66 38 90.33v246q0 56.17-37.5 95.08Q535-389 480-389Zm-41 273v-97q-107-11-184-85.5T164-481q-3-16.85 8.59-29.43 11.6-12.57 29.5-12.57 17.91 0 30.41 12.5T249-480q15 84 81.21 136t149.44 52q85.35 0 150.85-52T712-480q3-18 15.68-30.5 12.67-12.5 30.5-12.5Q776-523 787-509.93q11 13.08 9 29.93-15 106-91 181t-184 86v97q0 17.75-12.18 29.87Q496.65-74 479.82-74 463-74 451-86.13 439-98.25 439-116Z',
  flip: 'M236-477q0 59 22 102t60 75l24 15v-70q0-15 10-25t26-10q15 0 25 10t10 25v163q0 20-13.5 33.5T366-145H204q-15 0-25-10.5T169-181q0-15 10-25t26-10h69l-5-5q-65-56-96.5-117.5T141-477q0-102 56-185.5T345-787q16-7 30 3t19 28q5 18-3.5 35T366-695q-60 32-95 90.5T236-477Zm488-6q0-44-22.5-90T645-655l-23-20v70q0 15-10.5 25T586-570q-15 0-25.5-10.5T550-606v-162q0-20 13.5-33.5T598-815h161q15 0 25.5 10t10.5 25q0 15-10.5 25.5T759-744h-71l6 7q62 58 93.5 125T819-483q0 101-54 183.5T620-174q-16 8-31.5-1.5T568-204q-6-18 2.5-35t25.5-26q59-31 93.5-90T724-483Z',
  flag: 'M269-404v262q0 19.75-13.68 33.37Q241.65-95 221.82-95 202-95 188.5-108.63 175-122.25 175-142v-636q0-19.75 13.63-33.88Q202.25-826 222-826h304q16.5 0 29.75 11.5T572-787l11 47h195q19.75 0 33.88 14.12Q826-711.75 826-692v326q0 19.75-14.12 33.37Q797.75-319 778-319H561q-16.5 0-29.75-10.5T515-356l-11-48H269Z',
  heart: 'M479-118q-18 0-34.5-6T415-143l-54-51Q238-306 146.5-413.5T55-643q0-101 67-169t167-68q50 0 99 21.5t91 73.5q47-52 93-73.5t97-21.5q101 0 169 68t68 169q0 122-93 229.5T598-193l-54 50q-13 13-30 19t-35 6Z',
  moon: 'M481-109q-159 0-265.5-106T109-480q0-123 63-216.5T359-832q29-9 49.5-7t33.5 13q13 11 17.5 29t-.5 45q1 20-.5 36.5T457-684q0 95 67 162t163 67q16 0 32.5.5t34.5.5q28-4 46.5.5T829-436q9 13 10 33t-8 49q-42 109-132 177t-218 68Z',
  wave: 'M264-173q-52 0-83.5 29.5T103-99q-17 6-31.5-6T57-138q0-20 13.5-35t32.5-25q36-18 68-44.5t93-26.5q38.69 0 66.34 13 27.66 13 49.93 29t45.55 29q23.27 13 53.95 13 31.69 0 54.46-13t45.04-29q22.27-16 50-29T696-269q61 0 92 26.5t68 44.5q19 10 33 25t14 36q0 21-15 32.5T856-99q-46-15-77-44.5T696-173q-31 0-54.5 13t-46.28 28.5q-22.77 15.5-50 28.5Q518-90 479.91-90q-38.1 0-65-13Q388-116 365-131.5 342-147 318.58-160T264-173Zm0-201q-52 0-83.5 30T103-299q-17 6-31.5-6T57-338q0-20 13.5-35.5T103-399q36-18 68-44t93-26q38.69 0 66.34 13 27.66 13 49.93 28.5t45.55 28.5q23.27 13 53.95 13 31.69 0 54.46-13t45.04-28.5q22.27-15.5 50-28.5T696-469q61 0 92 26t68 44q19 10 33 25t14 36q0 20-15 32t-32 6q-46-17-77-45.5T696-374q-31 0-54.19 13.35-23.19 13.35-46.38 29.16t-50.31 28.65Q518-290 480-290t-65.11-12.84q-27.12-12.84-49.81-28.65-22.69-15.81-46.38-29.16Q295-374 264-374Zm0-200q-52 0-83.5 30T103-499q-17 6-31.5-6T57-538q0-20 14-35t32-24q36-17 68-44.5t93-27.5q38.69 0 66.34 13 27.66 13 49.93 28.5t45.55 28.5q23.27 13 53.95 13 31.69 0 54.46-13t45.04-28.5q22.27-15.5 50-28.5T696-669q61 0 92 27.5t68 44.5q19 9 33 24t14 35q0 21-15 33t-32 6q-46-15-77-45t-83-30q-31 0-54.5 13.28-23.5 13.27-46.5 29Q572-516 545.09-503q-26.9 13-65 13-38.09 0-65.2-12.84-27.12-12.84-49.81-28.65-22.69-15.81-46.38-29.16Q295-574 264-574Zm0-200q-52 0-83.5 30T103-699q-17 6-31.5-6T57-738q0-20 13.5-35.5T103-799q36-18 68-44.5t93-26.5q38.69 0 66.34 13.5 27.66 13.5 49.93 29t45.55 28.5q23.27 13 53.95 13 31.69 0 54.46-13t45.27-28.5q22.5-15.5 50-29T696-870q61 0 92 26.5t68 44.5q19 10 33 25t14 36q0 21-15 33t-32 6q-46-15-77-45t-83-30q-31 0-54.5 13.28-23.5 13.27-46.5 29Q572-716 545.09-703q-26.9 13-65 13-38.09 0-65.2-12.84-27.12-12.84-49.81-28.65-22.69-15.81-46.38-29.16Q295-774 264-774Z',
  gear: 'M407-55q-17.84 0-31.51-10.63Q361.83-76.26 360-94l-15-95q-13-4-29.5-13.5T288-221l-85 40q-16.88 7-34.75 2.12Q150.37-183.77 141-201L69-331q-10-15-6-32.5T82-392l79-59q-1-6.04-1.5-14.5T159-480q0-6.04.5-14.5T161-509l-79-58q-16-11-19.5-28.5T69-629l72.38-130.19Q150-774 167.5-780q17.5-6 34.5 1l88 40q10-8 26-17t29-13l15-95.57Q362-884 375.61-895q13.62-11 31.39-11h146q17.84 0 31.51 10.92Q598.17-884.16 600-865l15 95q12.81 5.05 29.4 13.53Q661-748 672-739l85-40q17-7 34.5-1t26.38 20.84l74.24 130.32Q901-613 897.5-595q-3.5 18-19.5 28l-80 56q1 7 2 15.5t1 15.53q0 7.03-1 14.98-1 7.96-2 14.99l80 57q16 10 19.5 28t-5.37 33.59L819-201q-9.37 16.23-26.75 21.62Q774.88-174 758-181l-87-40q-11 9-26.5 18.5T615-189l-15 95q-1.83 17.74-15.49 28.37Q570.84-55 553-55H407Zm71-295q54 0 92-38t38-92q0-54-38-92t-92-38q-54 0-92 38t-38 92q0 54 38 92t92 38Z',
  vol: 'M800-481q0-92-52-166.5T612-758q-14-5.42-19-18.21-5-12.79 2-26.31 6-14.48 20-19.98t29 .36Q747-778 809-686.18q62 91.83 62 205Q871-368 809-276T644-139.86q-15 5.86-29 .36t-20-19.78q-7-13.33-2-26.68T612-205q84-35 136-109.5T800-481ZM263.52-335H137q-21 0-34.5-13.5T89-382v-196q0-19.88 13.5-33.94Q116-626 137-626h126.52L419-780q22-23 51.5-11t29.5 43v535q0 32.19-29.5 44.09Q441-157 419-180L263.52-335ZM691-480q0 53-27.5 96.5T586-316q-10 5-18-1t-8-16.91v-293.18q0-10.91 8-16.41t18-.5q50 24 77.5 68t27.5 96Z',
  list: 'M338-637q-19.75 0-33.37-13.68-13.63-13.67-13.63-34 0-20.32 13.63-33.82Q318.25-732 338-732h480q19.63 0 33.81 13.68 14.19 13.67 14.19 34 0 20.32-14.19 33.82Q837.63-637 818-637H338Zm0 204q-19.75 0-33.37-13.68Q291-460.35 291-480.18q0-19.82 13.63-33.32Q318.25-527 338-527h480q19.63 0 33.81 13.68Q866-499.65 866-479.82q0 19.82-14.19 33.32Q837.63-433 818-433H338Zm0 205q-19.75 0-33.37-13.68-13.63-13.67-13.63-34 0-20.32 13.63-33.82Q318.25-323 338-323h480q19.63 0 33.81 13.68 14.19 13.67 14.19 34 0 20.32-14.19 33.82Q837.63-228 818-228H338ZM140.75-637q-19.24 0-32.5-14.02Q95-665.04 95-684.96q0-19.49 13.25-33.26 13.26-13.78 33-13.78Q161-732 175-718.09t14 34.48q0 18.96-14.12 32.78Q160.75-637 140.75-637Zm0 204q-19.24 0-32.5-14Q95-461 95-481.75q0-19.19 13.25-32.22 13.26-13.03 33-13.03Q161-527 175-513.85q14 13.16 14 32.6Q189-461 174.88-447q-14.13 14-34.13 14Zm0 204q-19.24 0-32.5-14.02Q95-257.04 95-276.96q0-19.49 13.25-33.27 13.26-13.77 33-13.77Q161-324 175-310.09t14 34.48q0 18.96-14.12 32.79Q160.75-229 140.75-229Z',
  bolt: 'M338-332H213q-29 0-42.5-25t3.5-49l376-542q10-14 25-18.5t30 1.5q15 5 24 19.5t7 30.5l-41 326h159q30 0 42.5 27t-5.5 50L381-18Q371-5 355.5-1.5T325-5q-14-6-21.5-19.5T298-55l40-277Z',
  eye: 'M480.12-330q70.88 0 120.38-49.62t49.5-120.5q0-70.88-49.62-120.38T479.88-670Q409-670 359.5-620.38T310-499.88q0 70.88 49.62 120.38t120.5 49.5Zm-.12-74q-40 0-68-28t-28-68q0-40 28-68t68-28q40 0 68 28t28 68q0 40-28 68t-68 28Zm0 227q-140 0-254.95-77.18Q110.1-331.35 42-454q-6-10.92-9-22.66-3-11.75-3-23.32t3-23.26q3-11.69 9-22.76 68.1-122.65 183.05-199.82Q340-823 480-823t254.95 77.18Q849.9-668.65 918-546q6 10.92 9 22.66 3 11.75 3 23.32t-3 23.26q-3 11.69-9 22.76-68.1 122.65-183.05 199.82Q620-177 480-177Z',
  target: 'M479.94-355Q532-355 569-391.44t37-88.5Q606-532 568.88-569t-89.17-37q-52.06 0-88.39 37.12Q355-531.76 355-479.71q0 52.06 36.44 88.39Q427.88-355 479.94-355Zm.46 300q-88.87 0-166.12-33.08-77.25-33.09-135.18-91.02-57.93-57.93-91.02-135.12Q55-391.41 55-480.36q0-88.96 33.08-166.29 33.09-77.32 90.86-134.81 57.77-57.48 135.03-91.01Q391.24-906 480.28-906t166.49 33.45q77.44 33.46 134.85 90.81t90.89 134.87Q906-569.34 906-480.27q0 89.01-33.53 166.25t-91.01 134.86q-57.49 57.62-134.83 90.89Q569.28-55 480.4-55Z',
  // star: filled (on) and outline (off), drawn from the same five points
  star: STAR(false), starOn: STAR(true),
  sparkle: 'M480-80q-17 0-28.5-11.5T440-120q0-120-60-210t-200-110q-17 0-28.5-11.5T140-480q0-17 11.5-28.5T180-520q140-20 200-110t60-210q0-17 11.5-28.5T480-880q17 0 28.5 11.5T520-840q0 120 60 210t200 110q17 0 28.5 11.5T820-480q0 17-11.5 28.5T780-440q-140 20-200 110t-60 210q0 17-11.5 28.5T480-80Z',
};
export const icon = (n, cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 -960 960 960'); s.setAttribute('class', 'i ' + cls); s.setAttribute('aria-hidden', 'true'); const p = P[n] || P.sparkle; s.innerHTML = p[0] === '<' ? p : '<path d="' + p + '"/>'; return s; };
// Text color for a filled background: whichever of near-black or white reads better (WCAG contrast).
const _lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const lum = (hex) => { let x = String(hex).replace('#', ''); if (x.length === 3) x = [...x].map((c) => c + c).join(''); const [r, g, b] = [0, 2, 4].map((i) => _lin(parseInt(x.slice(i, i + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const inkOn = (hex) => { const l = lum(hex); return (1.05 / (l + 0.05)) >= ((l + 0.05) / (lum('#14130F') + 0.05)) ? '#fff' : '#14130F'; };

// ---------- state ----------
// Own storage key, separate from Starboard (starboard.v1), so both apps can live on one phone.
const KEY = 'partygames.v1';
const DEF = { party: { players: [] }, groups: [], group: null, favs: [], recent: [], adult: false, sound: true, voice: '', seen: {}, bg: {} };
export let S;
// Private modes and blocked cookies can make localStorage throw on every access.
// A full store still works (it can be read and cleared), so only a non-quota error counts as blocked.
const isQuota = (e) => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22);
let storageOK = true;
try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (e) { storageOK = isQuota(e); }
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = structuredClone(DEF); }
// Saved data is trusted for nothing: an old or damaged save must never take the app down.
(() => {
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const arr = (v) => Array.isArray(v) ? v : [];
  const names = (v) => [...new Set(arr(v).filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean))];
  if (!S || typeof S !== 'object' || Array.isArray(S)) S = structuredClone(DEF);
  S.party = obj(S.party); S.party.players = names(S.party.players);
  if (!['light', 'closer', 'deep'].includes(S.party.depth)) delete S.party.depth;
  if (!['app', 'person'].includes(S.party.mafiaMode)) delete S.party.mafiaMode;
  if (![1, 2, 3].includes(S.party.hmTurns)) delete S.party.hmTurns; if (typeof S.party.hmRec !== 'boolean') delete S.party.hmRec;
  for (const [k, ok] of [['rwTurns', [1, 2, 3]], ['gaTurns', [1, 2, 3]], ['singTurns', [3, 5, 8]], ['singLevel', ['easy', 'mixed', 'hard']]]) if (!ok.includes(S.party[k])) delete S.party[k];
  const ids = new Set();
  S.groups = arr(S.groups).filter((g) => g && typeof g === 'object' && (typeof g.id === 'string' || typeof g.id === 'number') && !ids.has(String(g.id)) && ids.add(String(g.id)))
    .map((g) => ({ ...g, id: String(g.id), name: typeof g.name === 'string' && g.name.trim() ? g.name.trim() : 'My group', players: names(g.players) }));
  S.group = typeof S.group === 'string' || typeof S.group === 'number' ? String(S.group) : null;
  S.favs = arr(S.favs).filter((x) => typeof x === 'string'); S.recent = arr(S.recent).filter((x) => typeof x === 'string');
  S.adult = S.adult === true; S.friends = S.friends === true; S.sound = S.sound !== false; S.voice = typeof S.voice === 'string' ? S.voice : '';
  S.seen = obj(S.seen); S.bg = obj(S.bg); delete S.homeV;
})();
// Content mode, set in Settings: Family (default) shows unmarked cards, Friends adds "~" cards (funny,
// roast-y, still clean), 18+ adds "~" and "!" cards.
export const mode = () => S.adult === true ? 'adult' : S.friends === true ? 'friends' : 'family';
export const okCard = (s) => { const c = String(s)[0]; return c === '!' ? S.adult === true : c === '~' ? S.adult === true || S.friends === true : true; };
export const unmark = (s) => String(s).replace(/^[!~]/, '');
let saveT, wiped = false, warned = false;
const warnOnce = (msg) => { if (!warned) { warned = true; toast(msg); } };
export const save = () => { clearTimeout(saveT); saveT = setTimeout(() => {
  if (wiped) return;
  if (!storageOK) return warnOnce('This browser is not saving data, private mode?');
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { warnOnce(isQuota(e) ? 'Storage is full' : 'This browser is not saving data, private mode?'); }
}, 150); };
// Reset everything: drop pending saves so nothing is written back before the reload.
export const wipe = () => { wiped = true; clearTimeout(saveT); clearTimeout(memT); try { localStorage.removeItem(KEY); localStorage.removeItem(MEM_KEY); } catch { } };

// ---------- card memory ----------
// Every card shown is remembered on this phone, across nights, so nothing repeats until a deck has been
// played through. When a deck runs out it starts over, but the most recent fifth of it stays out a while
// longer, so the cards you just saw never come straight back. Cards are stored as short text hashes per deck.
const MEM_KEY = KEY + '.cards';
let MEM = {}, memT;
try { const m = JSON.parse(localStorage.getItem(MEM_KEY) || '{}'); if (m && typeof m === 'object' && !Array.isArray(m)) MEM = m; } catch { }
const cardId = (x) => { const t = String(Array.isArray(x) ? x[0] : x).toLowerCase(); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36).slice(0, 3); };
const memSave = () => { clearTimeout(memT); memT = setTimeout(() => { if (wiped || !storageOK) return; try { localStorage.setItem(MEM_KEY, JSON.stringify(MEM)); } catch { } }, 400); };
// Remember that `card` from deck `key` was shown.
export function seen(key, card) { if (card == null) return; const l = Array.isArray(MEM[key]) ? MEM[key] : (MEM[key] = []); const id = cardId(card); if (!l.includes(id)) l.push(id); memSave(); }
// A shuffled deck of the cards in `list` not seen yet. Each card taken with pop() is remembered.
export function fresh(key, list) {
  const ids = new Set(Array.isArray(MEM[key]) ? MEM[key] : []);
  let left = list.filter((x) => !ids.has(cardId(x)));
  if (!left.length && list.length) {
    // Played through: start over, keeping the latest fifth (only ids still in this deck) out for now.
    const inDeck = new Set(list.map(cardId)); const keep = Math.floor(list.length / 5);
    MEM[key] = (MEM[key] || []).filter((id) => inDeck.has(id)).slice(-keep); memSave();
    const recent = new Set(MEM[key]); left = list.filter((x) => !recent.has(cardId(x)));
    if (!left.length) left = list;
  }
  const d = shuffle(left);
  d.pop = function () { const x = Array.prototype.pop.call(this); seen(key, x); return x; };
  return d;
}
// One card from `list` that has not been seen yet, remembered.
export const freshPick = (key, list) => fresh(key, list).pop();
export const cardsSeen = () => Object.values(MEM).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0);
export const forgetCards = () => { MEM = {}; clearTimeout(memT); try { localStorage.removeItem(MEM_KEY); } catch { } };

// ---------- friend groups ----------
// A group is a saved list of names. Every game reads S.party.players, which always points at the active group's list,
// so typing names once fills them in everywhere.
export const activeGroup = () => S.groups.find((g) => g.id === S.group) || null;
export function useGroup(id) {
  const g = S.groups.find((x) => x.id === id);
  S.group = g ? g.id : null;
  S.party.players = g ? g.players : [];
  save();
}
export function newGroup(name, players = []) { const g = { id: uid(), name: name || 'My group', players }; S.groups.push(g); useGroup(g.id); return g; }
export function deleteGroup(id) { S.groups = S.groups.filter((g) => g.id !== id); if (S.group === id) useGroup(S.groups[0]?.id); else save(); }
// Older saves (or a first launch) without groups: wrap the loose player list into one group.
// A saved group id that no longer exists falls back to the first group.
if (!S.groups.length && S.party.players.length) newGroup('My group', S.party.players);
else useGroup(S.groups.some((g) => g.id === S.group) ? S.group : S.groups[0]?.id);

// ---------- feedback ----------
export const haptic = (p = 10) => { try { navigator.vibrate?.(p); } catch { } };
let toastEl, toastT;
// Longer messages stay up longer. An action (like Undo) keeps the toast up for 5 s and makes it tappable.
export function toast(msg, { action, onAction } = {}) {
  toastEl ||= document.body.appendChild(h('div', { class: 'toast', role: 'status' }));
  toastEl.replaceChildren(h('span', null, msg), action ? h('button', { class: 'tact', onclick: () => { toastEl.classList.remove('in', 'act'); clearTimeout(toastT); onAction?.(); } }, action) : null);
  toastEl.classList.toggle('act', !!action); toastEl.classList.add('in'); clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('in', 'act'), action ? 5000 : 2200 + String(msg).length * 40);
}
// Modal layers (sheets, the table menu): everything else on the page is made inert, focus moves in, and goes back
// to the button that opened it on close. Layers stack; only the top one answers Escape.
const layers = [];
export function openLayer(el, close) {
  const opener = document.activeElement;
  const made = [...document.body.children].filter((x) => x !== el && !x.contains(el) && !x.classList.contains('toast') && !x.classList.contains('scrim') && !x.inert);
  made.forEach((x) => { x.inert = true; });
  const L = { el, close }; layers.push(L);
  requestAnimationFrame(() => { if (!el.isConnected) return; const f = el.querySelector('input:not([type=hidden]), textarea') ? null : el.querySelector('[data-autofocus]') || el; f?.focus?.({ preventScroll: true }); });
  return () => { const i = layers.indexOf(L); if (i >= 0) layers.splice(i, 1); made.forEach((x) => { x.inert = false; }); if (opener?.isConnected && !layers.length) opener.focus?.({ preventScroll: true }); };
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layers.length) { e.preventDefault(); layers.at(-1).close(); } });
export function sheet(title, body, opts = {}) {
  const scrim = h('div', { class: 'scrim' });
  const xb = h('button', { class: 'iconbtn sx', 'aria-label': 'Close', onclick: () => close() }, icon('x'));
  const el = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Sheet', tabIndex: -1 }, h('div', { class: 'grab', 'aria-hidden': 'true' }),
    h('div', { class: 'shead' }, title ? h('h3', null, title) : h('span'), xb), body);
  let closed = false, release = null;
  const close = () => { if (closed) return; closed = true; scrim.style.pointerEvents = el.style.pointerEvents = 'none'; scrim.classList.remove('in'); el.classList.remove('in'); setTimeout(() => { scrim.remove(); el.remove(); }, 320); release?.(); opts.onClose?.(); };
  scrim.onclick = close;
  // swipe down to dismiss
  let y0 = null; el.addEventListener('touchstart', (e) => { if (el.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) el.style.transform = `translateY(${dy}px)`; }, { passive: true });
  el.addEventListener('touchend', (e) => { if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; el.style.transform = ''; y0 = null; if (dy > 110) close(); });
  document.body.append(scrim, el); release = openLayer(el, close); requestAnimationFrame(() => { scrim.classList.add('in'); el.classList.add('in'); });
  return close;
}
// Destructive confirms get the red button; Cancel stays the quiet default.
export function confirmSheet(title, msg, okLabel = 'Delete', danger = true) {
  return new Promise((res) => {
    let done = false;
    const close = sheet(title, h('div', null, h('p', { class: 'muted', style: { margin: '0 4px 18px' } }, msg),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn', 'data-autofocus': '', onclick: () => { done = true; close(); res(false); } }, 'Cancel'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => { done = true; close(); res(true); } }, okLabel))), { onClose: () => !done && res(false) });
  });
}
export function promptSheet(title, { value = '', placeholder = '', multiline = false, ok = 'Save' } = {}) {
  return new Promise((res) => {
    let done = false;
    const inp = multiline ? h('textarea', { placeholder, value, 'aria-label': title }) : h('input', { placeholder, value, 'aria-label': title });
    const go = () => { done = true; close(); res(inp.value.trim()); };
    if (!multiline) inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    const close = sheet(title, h('div', { class: 'stack' }, inp, h('button', { class: 'btn primary block', onclick: go }, ok)), { onClose: () => !done && res(null) });
    setTimeout(() => inp.focus(), 300);
  });
}

// ---------- page scaffolding ----------
// page({title, sub, back, right, large, solo, guard}) → element with sticky navbar + optional large title.
// solo: the page shows its own big heading, so the navbar title only appears once scrolled.
// guard: async () => true to leave (used to confirm before a game in progress is lost).
export const navBack = (fallback) => (history.length > 1 && lastWasInternal ? history.back() : go(fallback));
export function page({ title, sub, back, right, large = true, solo = false, guard }, ...content) {
  const nav = h('div', { class: 'navbar' + (large ? '' : ' always') + (solo ? ' solo' : '') },
    h('div', { class: 'nb' }, back ? h('button', { class: 'nb', onclick: async () => { if (guard && !(await guard())) return; typeof back === 'function' ? back() : navBack(back); } }, icon('back'), h('span', null, 'Back')) : null),
    h('div', { class: 'nt', 'aria-hidden': solo ? 'true' : null }, title),
    h('div', { class: 'nb r' }, right || null));
  const el = h('div', { class: 'fade-in' }, nav, large ? h('h1', { class: 'ltitle' }, title) : null, large && sub ? h('p', { class: 'lsub' }, sub) : null, ...content);
  return el;
}
export const row = ({ icon: ic, tone = '', title, sub, detail, href, onclick, chev = true }) =>
  h(href ? 'a' : 'button', { class: 'rowi', href, onclick },
    ic ? h('div', { class: 'tile ' + tone }, icon(ic)) : null,
    h('div', { class: 't' }, h('b', null, title), sub ? h('span', null, sub) : null),
    detail != null ? h('div', { class: 'd' }, detail) : null, chev ? icon('chev', 'chev') : null);
export const group = (...rows) => h('div', { class: 'group' }, ...rows);
export const ftile = ({ icon: ic, tone = '', title, sub, href, onclick }) => h(href ? 'a' : 'button', { class: 'ftile', href, onclick }, h('div', { class: 'tile ' + tone }, icon(ic)), h('div', null, h('b', null, title), h('span', null, sub)));
export function seg(options, value, onchange, label) {
  const el = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label || null });
  const draw = (v) => { el.replaceChildren(...options.map(([val, txt]) => h('button', { class: val === v ? 'on' : '', role: 'radio', 'aria-checked': String(val === v), onclick: () => { haptic(5); sfx.select(); draw(val); onchange(val); } }, txt))); };
  draw(value); return el;
}
export const sec = (label, action) => h('div', { class: 'sec' }, h('span', null, label), action || null);
// iOS-style on/off switch in a list row. onchange may return false (or a promise of false) to refuse the change.
export function switchRow(label, on, onchange, sub) {
  const id = 'sw' + uid();
  const sw = h('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!on), 'aria-labelledby': id, onclick: async () => { const v = sw.getAttribute('aria-checked') !== 'true'; if ((await onchange(v)) === false) return; sw.setAttribute('aria-checked', String(v)); haptic(5); } }, h('i'));
  return h('div', { class: 'swrow' }, h('div', { class: 't' }, h('b', { id }, label), sub ? h('span', null, sub) : null), sw);
}
// Name entry used by every game setup: real label, no autocorrect on names, Return adds the name.
export const nameInput = (label = 'Add name') => { const i = h('input', { placeholder: label, 'aria-label': label, autocapitalize: 'words', autocorrect: 'off', autocomplete: 'off', enterkeyhint: 'enter' }); i.spellcheck = false; return i; };
// A name chip that removes the name: the name and a clear x, read as "Remove Maya".
export const nameChip = (name, onRemove, style) => h('button', { class: 'chip nchip', 'aria-label': 'Remove ' + name, style, onclick: onRemove }, h('span', null, name), h('span', { class: 'cx', 'aria-hidden': 'true' }, icon('x')));
// Time is up: a large visual cue that works with the ring switch on (Safari has no vibration), plus the bell.
export function timeUp() {
  beep(880, .4); haptic([200, 80, 200]);
  const f = h('div', { class: 'tflash', 'aria-hidden': 'true' }, h('b', null, 'Time!'));
  document.body.append(f); setTimeout(() => f.remove(), 1600);
}

// ---------- router ----------
const routes = [];
const leave = [];
let lastWasInternal = false;
export const route = (re, fn) => routes.push([re, fn]);
export const onLeave = (fn) => leave.push(fn);
export const go = (path) => { lastWasInternal = true; location.hash = '#/' + path.replace(/^#?\/?/, ''); };
const scrollMem = {};
export let Q = new URLSearchParams();
let curPath = '';
export async function render() {
  const [p0, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const path = p0 || 'home';
  Q = new URLSearchParams(qs || '');
  scrollMem[curPath] = scrollY;
  while (leave.length) try { leave.pop()(); } catch (e) { console.error(e); }
  curPath = path;
  const view = $('#view');
  let hit = false;
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      hit = true;
      try { const el = await fn(...m.slice(1).map((x) => x == null ? x : decodeURIComponent(x))); if (curPath !== path) return; view.replaceChildren(el); }
      catch (e) { console.error(e); view.replaceChildren(page({ title: 'Something broke', back: 'home' }, h('p', { class: 'muted' }, String(e)))); }
      break;
    }
  }
  // Unknown or old links: go home without leaving the bad entry in history (Back keeps working).
  if (!hit) { location.replace('#/home'); return; }
  document.body.dataset.tab = path.split('/')[0];
  window.scrollTo(0, path.includes('/') ? 0 : scrollMem[path] || 0);
  onScroll();
}
function onScroll() { const nb = $('.navbar'); if (nb) nb.classList.toggle('scrolled', scrollY > 36); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('hashchange', render);

// ---------- wake lock for timers / games ----------
// Calls are queued and the last one wins, so a stop and a start in the same tick (one timer ending as the next
// begins) still leaves the screen awake. The browser drops the lock when the page is hidden; it is asked for again on return.
let wl = null, wantAwake = false, wlQ = Promise.resolve();
export function keepAwake(on) {
  wantAwake = !!on;
  return (wlQ = wlQ.then(async () => {
    try {
      if (wantAwake && !wl && document.visibilityState === 'visible' && navigator.wakeLock) {
        const w = await navigator.wakeLock.request('screen');
        wl = w; w.addEventListener?.('release', () => { if (wl === w) wl = null; });
      }
      if (!wantAwake && wl) { const w = wl; wl = null; await w.release(); }
    } catch { }
  }));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wantAwake && !wl) keepAwake(true); });

// ---------- sound ----------
// Short and quiet (UI sounds under 250ms, mobile levels kept low), always paired with a visual or haptic cue. Toggle in Settings.
let actx;
const sndOn = () => S.sound !== false;
const ac = () => { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; };
function tone(freq, dur, vol, type = 'sine', at = 0, slide = 0) {
  const c = ac(); const t = c.currentTime + at; const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
}
// Recorded CC0 sounds (Kenney.nl), decoded once into Web Audio buffers. Each sound has its own level so they sit
// together; repeated sounds get a small random pitch shift so they don't feel robotic. Falls back to a soft tone.
const SND = { tap: .35, select: .4, ok: .55, bad: .5, win: .6, pop: .5, tick: .45, shake: .8, throw: .9, die: .9, coins: .8, chip: .7, card: .8, shuffle: .7, step: .5, boom: .8, bell: .5, switch: .5, question: .5, glass: .5 };
const buf = {}; let loading;
function loadSnd() { if (loading) return loading; const c = ac(); loading = Promise.all(Object.keys(SND).map((n) => fetch('sfx/' + n + '.mp3').then((r) => r.arrayBuffer()).then((a) => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).then((b) => { buf[n] = b; }).catch(() => { }))); return loading; }
addEventListener('pointerdown', () => { try { loadSnd(); } catch { } }, { once: true, capture: true });
export function play(n, { vol = 1, rate = 1, vary = .04, at = 0 } = {}) {
  if (!sndOn()) return; try { const c = ac(); if (!buf[n]) { loadSnd(); return; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary);
    g.gain.value = SND[n] * vol; s.connect(g).connect(c.destination); s.start(c.currentTime + at); } catch { }
}
export function beep(freq = 880, dur = 0.15) { if (dur >= 0.3) play('bell', { vary: 0 }); else play('tick', { rate: freq > 800 ? 1.25 : 1, vary: 0 }); }
export const sfx = {
  tap() { play('tap'); }, select() { play('select'); }, ok() { play('ok', { vary: 0 }); }, bad() { play('bad', { vary: 0 }); },
  win() { play('win', { vary: 0 }); }, pop() { play('pop'); }, coins() { play('coins'); }, card() { play('card'); }, step() { play('step', { vol: .8 }); },
  dice(n = 2) { play(n > 1 ? 'shake' : 'die', { vol: n > 1 ? .7 : 1 }); if (n > 1) play('throw', { at: .35 }); }, boom() { play('boom', { vary: 0 }); }, tick(fast) { play('tick', { rate: fast ? 1.3 : 1, vary: 0 }); },
};
// English narrator using the voices installed on the device. Resolves when done speaking.
export const enVoices = () => ('speechSynthesis' in window ? speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en')) : []);
// Fixed lines are pre-recorded with Kokoro (af_heart) in vo/ and work offline; typed text falls back to the device voice.
// One reused <audio> element: iOS lets it keep playing after the first tap, and media audio is not muted by the silent switch.
let voEl, voDone, voGen = 0, voQ = Promise.resolve();
export function stopSay() { voGen++; voQ = Promise.resolve(); try { voEl?.pause(); voDone?.(); speechSynthesis?.cancel(); } catch { } }
// Lines queue one after another (like the device voice does); stopSay() drops the queue.
export function say(text, rate = 0.95) {
  const g = voGen;
  return (voQ = voQ.then(() => g !== voGen ? null : sayNow(text, rate)));
}
function sayNow(text, rate) {
  const f = VO[text];
  if (!f) return ttsSay(text, rate);
  return new Promise((res) => {
    voEl = voEl || new Audio(); voDone = () => { voDone = null; res(); };
    voEl.onended = voEl.onerror = () => voDone?.();
    voEl.src = 'vo/' + f; voEl.play().catch(() => { voDone = null; ttsSay(text, rate).then(res); });
  });
}
function ttsSay(text, rate) {
  return new Promise((res) => {
    if (!('speechSynthesis' in window)) return res();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate;
    const vs = enVoices(); const v = vs.find((x) => x.name === S.voice) || vs.find((x) => x.localService && /en-US/i.test(x.lang)) || vs[0]; if (v) u.voice = v;
    const t = setTimeout(res, 1500 + text.length * 95); u.onend = u.onerror = () => { clearTimeout(t); res(); };
    speechSynthesis.speak(u);
  });
}
