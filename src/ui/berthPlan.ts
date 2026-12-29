import type { TrainClassCode } from '../data/trainData';

function renderBerthButton(
  num: number,
  taken: Set<number>,
  selected: Set<number>,
  extraClass = ''
): string {
  const isTaken = taken.has(num);
  const isSel = selected.has(num);
  const cls = `berth-btn ${isTaken ? 'is-taken' : ''} ${isSel ? 'is-selected' : ''} ${extraClass}`.trim();
  return `<button type="button" class="${cls}" data-berth="${num}" ${
    isTaken ? 'disabled aria-label="Berth ' + num + ' taken"' : 'aria-label="Select berth ' + num + '"'
  }>${num}</button>`;
}

/** Landscape horizontal Indian Railways exact berth matrix (matching screenshots 06, 09, 11!) */
export function renderHorizontalPlanHtml(
  classCode: TrainClassCode,
  taken: Set<number>,
  selectedArr: number[]
): string {
  const selected = new Set(selectedArr);

  if (classCode === 'SL' || classCode === '3A') {
    const bays = 9;
    const cols = 1 + bays * 2;
    const makeRow = (label: string, getNums: (b: number) => number[], isSide = false) => {
      let html = `<div class="bp-row-label">${label}</div>`;
      for (let b = 0; b < bays; b++) {
        const nums = getNums(b);
        const sep = b > 0 ? 'bp-bay-sep' : '';
        if (isSide) {
          html += renderBerthButton(nums[0], taken, selected, `is-span-2 ${sep}`);
        } else {
          html += renderBerthButton(nums[0], taken, selected, sep);
          html += renderBerthButton(nums[1], taken, selected);
        }
      }
      return html;
    };

    return `<div class="bp-matrix" style="grid-template-columns: 64px repeat(${cols - 1}, auto);">
      ${makeRow('Upper', (b) => [b * 8 + 3, b * 8 + 6])}
      ${makeRow('Middle', (b) => [b * 8 + 2, b * 8 + 5])}
      ${makeRow('Lower', (b) => [b * 8 + 1, b * 8 + 4])}
      <div class="bp-aisle-gap"></div>
      ${makeRow('Side upper', (b) => [b * 8 + 8], true)}
      ${makeRow('Side lower', (b) => [b * 8 + 7], true)}
    </div>`;
  }

  if (classCode === '2A') {
    const bays = 8;
    const cols = 1 + bays * 2;
    const makeRow = (label: string, getNums: (b: number) => number[], isSide = false) => {
      let html = `<div class="bp-row-label">${label}</div>`;
      for (let b = 0; b < bays; b++) {
        const nums = getNums(b);
        const sep = b > 0 ? 'bp-bay-sep' : '';
        if (isSide) {
          html += renderBerthButton(nums[0], taken, selected, `is-span-2 ${sep}`);
        } else {
          html += renderBerthButton(nums[0], taken, selected, sep);
          html += renderBerthButton(nums[1], taken, selected);
        }
      }
      return html;
    };
    return `<div class="bp-matrix" style="grid-template-columns: 64px repeat(${cols - 1}, auto);">
      ${makeRow('Upper', (b) => [b * 6 + 2, b * 6 + 4])}
      ${makeRow('Lower', (b) => [b * 6 + 1, b * 6 + 3])}
      <div class="bp-aisle-gap"></div>
      ${makeRow('Side upper', (b) => [b * 6 + 6], true)}
      ${makeRow('Side lower', (b) => [b * 6 + 5], true)}
    </div>`;
  }

  if (classCode === '1A') {
    const cols = 13;
    let upper = '<div class="bp-row-label">Upper</div>';
    let lower = '<div class="bp-row-label">Lower</div>';
    for (let i = 0; i < 12; i++) {
      const sep = i > 0 && i % 2 === 0 ? 'bp-bay-sep' : '';
      upper += renderBerthButton((i + 1) * 2, taken, selected, `${sep}`);
      lower += renderBerthButton(i * 2 + 1, taken, selected, `${sep}`);
    }
    return `<div class="bp-matrix" style="grid-template-columns: 56px repeat(${cols - 1}, minmax(40px, 1fr));">
      ${upper}
      ${lower}
    </div>`;
  }

  // Chair Car (CC): 15 rows × 5 seats (3 + aisle + 2)
  const rows = 15;
  const makeCCRow = (label: string, offset: number) => {
    let html = `<div class="bp-row-label">${label}</div>`;
    for (let r = 0; r < rows; r++) {
      html += renderBerthButton(r * 5 + offset, taken, selected);
    }
    return html;
  };
  return `<div class="bp-matrix" style="grid-template-columns: 56px repeat(${rows}, auto);">
    ${makeCCRow('Window', 1)}
    ${makeCCRow('Middle', 2)}
    ${makeCCRow('Aisle', 3)}
    <div class="bp-aisle-gap"></div>
    ${makeCCRow('Aisle', 4)}
    ${makeCCRow('Window', 5)}
  </div>`;
}

/** Portrait / Mobile vertical upright berth plan (scrolls in sync with the 3D upright coach!) */
export function renderVerticalPlanHtml(
  classCode: TrainClassCode,
  taken: Set<number>,
  selectedArr: number[]
): string {
  const selected = new Set(selectedArr);

  if (classCode === '1A') {
    let html = `<div class="bp-vert-group-head"><span>Upper</span><span>Lower</span></div>`;
    for (let i = 0; i < 12; i++) {
      html += `<div class="bp-vert-row cols-2">
        ${renderBerthButton((i + 1) * 2, taken, selected)}
        ${renderBerthButton(i * 2 + 1, taken, selected)}
      </div>`;
    }
    return html;
  }

  if (classCode === 'CC') {
    let html = `<div class="bp-vert-group-head" style="grid-template-columns: 3fr 14px 2fr;"><span>W · M · A</span><span></span><span>A · W</span></div>`;
    for (let r = 0; r < 15; r++) {
      const b = r * 5;
      html += `<div class="bp-vert-row cols-5">
        ${renderBerthButton(b + 1, taken, selected)}
        ${renderBerthButton(b + 2, taken, selected)}
        ${renderBerthButton(b + 3, taken, selected)}
        <div></div>
        ${renderBerthButton(b + 4, taken, selected)}
        ${renderBerthButton(b + 5, taken, selected)}
      </div>`;
    }
    return html;
  }

  if (classCode === '2A') {
    let html = `<div class="bp-vert-group-head" style="grid-template-columns: 2fr 1fr;"><span>Lower / Upper</span><span>Side</span></div>`;
    for (let b = 0; b < 8; b++) {
      const k = b * 6;
      html += `<div class="bp-vert-row cols-3">
        ${renderBerthButton(k + 1, taken, selected)}
        ${renderBerthButton(k + 2, taken, selected)}
        ${renderBerthButton(k + 5, taken, selected)}
        ${renderBerthButton(k + 3, taken, selected)}
        ${renderBerthButton(k + 4, taken, selected)}
        ${renderBerthButton(k + 6, taken, selected)}
      </div>`;
    }
    return html;
  }

  // SL & 3A
  let html = `<div class="bp-vert-group-head" style="grid-template-columns: 3fr 1fr;"><span>Lower · Mid · Upper</span><span>Side</span></div>`;
  for (let b = 0; b < 9; b++) {
    const k = b * 8;
    html += `<div class="bp-vert-row cols-4">
      ${renderBerthButton(k + 1, taken, selected)}
      ${renderBerthButton(k + 2, taken, selected)}
      ${renderBerthButton(k + 3, taken, selected)}
      ${renderBerthButton(k + 7, taken, selected)}
      ${renderBerthButton(k + 4, taken, selected)}
      ${renderBerthButton(k + 5, taken, selected)}
      ${renderBerthButton(k + 6, taken, selected)}
      ${renderBerthButton(k + 8, taken, selected)}
    </div>`;
  }
  return html;
}
