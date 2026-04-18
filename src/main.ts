import './style.css';
import { parseNewick, serializeNewick, type TreeNode } from './newick';
import { renderTanglegram } from './tanglegram';

const sampleLeft = '((Human,Chimpanzee)Primates,(Mouse,Rat)Rodents)Mammals;';
const sampleRight = '((Chimpanzee,Human)Hominini,(Rat,Mouse)Murinae)Placentalia;';
const sampleMapping = '# Optional mappings when labels differ\n# left_label = right_label\n';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('App container was not found.');
}

app.innerHTML = `
  <main class="shell">
    <section class="hero">
      <div>
        <p class="eyebrow">Static TypeScript app</p>
        <h1>Tangled</h1>
        <p class="hero-copy">
          Build tanglegrams in the browser by pasting two Newick trees and mapping shared taxa.
          The chart updates with matched leaves, connector crossings, and SVG export.
        </p>
      </div>
      <div class="hero-card">
        <div class="metric"><span>Use case</span><strong>Phylogeny comparison</strong></div>
        <div class="metric"><span>Input</span><strong>Newick + optional taxa map</strong></div>
        <div class="metric"><span>Output</span><strong>Responsive SVG tanglegram</strong></div>
      </div>
    </section>

    <section class="workspace">
      <aside class="controls">
        <div class="panel">
          <div class="panel-head">
            <h2>Inputs</h2>
            <button id="sample-button" class="button ghost" type="button">Load sample</button>
          </div>

          <label class="field">
            <span>Left phylogeny</span>
            <textarea id="left-tree" spellcheck="false"></textarea>
          </label>

          <label class="field">
            <span>Right phylogeny</span>
            <textarea id="right-tree" spellcheck="false"></textarea>
          </label>

          <label class="field">
            <span>Taxa mapping</span>
            <textarea id="mapping" spellcheck="false"></textarea>
          </label>

          <div class="field-grid">
            <label class="field">
              <span>Strip left prefixes</span>
              <input
                id="left-prefixes"
                type="text"
                placeholder="Optional, comma-separated"
                spellcheck="false"
              />
            </label>

            <label class="field">
              <span>Strip right prefixes</span>
              <input
                id="right-prefixes"
                type="text"
                placeholder="e.g. SV1_pop1_"
                spellcheck="false"
              />
            </label>
          </div>

          <p class="field-help">
            Strip prefixes before matching taxa labels, for example matching H10 to SV1_pop1_H10.
          </p>

          <div class="button-row">
            <button id="render-button" class="button primary" type="button">Render tanglegram</button>
            <button id="swap-button" class="button ghost" type="button">Swap trees</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Layout</h2>
            <div class="panel-actions">
              <button id="export-tree-button" class="button ghost" type="button">Export trees</button>
              <button id="export-button" class="button ghost" type="button">Export SVG</button>
            </div>
          </div>

          <label class="range-field">
            <span>Leaf spacing <output id="leaf-gap-value">42</output></span>
            <input id="leaf-gap" type="range" min="24" max="72" value="42" />
          </label>

          <label class="range-field">
            <span>Tree width <output id="tree-width-value">280</output></span>
            <input id="tree-width" type="range" min="180" max="420" value="280" />
          </label>

          <label class="range-field">
            <span>Connector opacity <output id="connector-opacity-value">0.6</output></span>
            <input id="connector-opacity" type="range" min="0.2" max="1" step="0.05" value="0.6" />
          </label>

          <label class="checkbox-field">
            <input id="show-internal-labels" type="checkbox" />
            <span>Show internal node labels</span>
          </label>

          <label class="checkbox-field">
            <input id="auto-optimize-order" type="checkbox" checked />
            <span>Auto-optimize tip order</span>
          </label>
        </div>
      </aside>

      <section class="viewer">
        <div class="panel status-panel">
          <div class="panel-head">
            <h2>Summary</h2>
          </div>
          <div id="summary-grid" class="summary-grid"></div>
          <p id="status-message" class="status-message" aria-live="polite"></p>
          <p id="warning-message" class="warning-message" aria-live="polite"></p>
        </div>

        <div class="panel chart-panel">
          <svg id="chart" class="chart"></svg>
        </div>
      </section>
    </section>
  </main>
`;

const leftTreeInput = document.querySelector<HTMLTextAreaElement>('#left-tree');
const rightTreeInput = document.querySelector<HTMLTextAreaElement>('#right-tree');
const mappingInput = document.querySelector<HTMLTextAreaElement>('#mapping');
const renderButton = document.querySelector<HTMLButtonElement>('#render-button');
const sampleButton = document.querySelector<HTMLButtonElement>('#sample-button');
const swapButton = document.querySelector<HTMLButtonElement>('#swap-button');
const exportButton = document.querySelector<HTMLButtonElement>('#export-button');
const exportTreeButton = document.querySelector<HTMLButtonElement>('#export-tree-button');
const chart = document.querySelector<SVGSVGElement>('#chart');
const summaryGrid = document.querySelector<HTMLDivElement>('#summary-grid');
const statusMessage = document.querySelector<HTMLParagraphElement>('#status-message');
const warningMessage = document.querySelector<HTMLParagraphElement>('#warning-message');
const leftPrefixesInput = document.querySelector<HTMLInputElement>('#left-prefixes');
const rightPrefixesInput = document.querySelector<HTMLInputElement>('#right-prefixes');
const leafGapInput = document.querySelector<HTMLInputElement>('#leaf-gap');
const treeWidthInput = document.querySelector<HTMLInputElement>('#tree-width');
const connectorOpacityInput = document.querySelector<HTMLInputElement>('#connector-opacity');
const internalLabelsInput = document.querySelector<HTMLInputElement>('#show-internal-labels');
const autoOptimizeInput = document.querySelector<HTMLInputElement>('#auto-optimize-order');
const leafGapValue = document.querySelector<HTMLOutputElement>('#leaf-gap-value');
const treeWidthValue = document.querySelector<HTMLOutputElement>('#tree-width-value');
const connectorOpacityValue = document.querySelector<HTMLOutputElement>('#connector-opacity-value');

if (
  !leftTreeInput ||
  !rightTreeInput ||
  !mappingInput ||
  !renderButton ||
  !sampleButton ||
  !swapButton ||
  !exportButton ||
  !exportTreeButton ||
  !chart ||
  !summaryGrid ||
  !statusMessage ||
  !warningMessage ||
  !leftPrefixesInput ||
  !rightPrefixesInput ||
  !leafGapInput ||
  !treeWidthInput ||
  !connectorOpacityInput ||
  !internalLabelsInput ||
  !autoOptimizeInput ||
  !leafGapValue ||
  !treeWidthValue ||
  !connectorOpacityValue
) {
  throw new Error('The UI could not be initialized.');
}

const ui = {
  leftTreeInput,
  rightTreeInput,
  mappingInput,
  renderButton,
  sampleButton,
  swapButton,
  exportButton,
  exportTreeButton,
  chart,
  summaryGrid,
  statusMessage,
  warningMessage,
  leftPrefixesInput,
  rightPrefixesInput,
  leafGapInput,
  treeWidthInput,
  connectorOpacityInput,
  internalLabelsInput,
  autoOptimizeInput,
  leafGapValue,
  treeWidthValue,
  connectorOpacityValue,
};

let currentTrees: { leftRoot: TreeNode; rightRoot: TreeNode } | null = null;

function setDefaults(): void {
  ui.leftTreeInput.value = sampleLeft;
  ui.rightTreeInput.value = sampleRight;
  ui.mappingInput.value = sampleMapping;
  ui.leftPrefixesInput.value = '';
  ui.rightPrefixesInput.value = '';
}

function parsePrefixes(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function updateRangeLabels(): void {
  ui.leafGapValue.value = ui.leafGapInput.value;
  ui.treeWidthValue.value = ui.treeWidthInput.value;
  ui.connectorOpacityValue.value = Number.parseFloat(ui.connectorOpacityInput.value).toFixed(2);
}

function updateSummary(items: Array<{ label: string; value: string }>): void {
  ui.summaryGrid.innerHTML = items
    .map(
      (item) => `
        <article class="summary-card">
          <span>${item.label}</span>
          <strong>${item.value}</strong>
        </article>
      `,
    )
    .join('');
}

function render(): void {
  try {
    updateRangeLabels();

    const leftRoot = parseNewick(ui.leftTreeInput.value);
    const rightRoot = parseNewick(ui.rightTreeInput.value);
    const metrics = renderTanglegram(ui.chart, leftRoot, rightRoot, ui.mappingInput.value, {
      leafGap: Number.parseInt(ui.leafGapInput.value, 10),
      treeWidth: Number.parseInt(ui.treeWidthInput.value, 10),
      connectorOpacity: Number.parseFloat(ui.connectorOpacityInput.value),
      showInternalLabels: ui.internalLabelsInput.checked,
      autoOptimizeOrder: ui.autoOptimizeInput.checked,
      leftStripPrefixes: parsePrefixes(ui.leftPrefixesInput.value),
      rightStripPrefixes: parsePrefixes(ui.rightPrefixesInput.value),
    });
    currentTrees = { leftRoot, rightRoot };

    updateSummary([
      { label: 'Left taxa', value: metrics.leftLeaves.toString() },
      { label: 'Right taxa', value: metrics.rightLeaves.toString() },
      { label: 'Matched taxa', value: metrics.matched.toString() },
      { label: 'Connector crossings', value: metrics.crossings.toString() },
    ]);

    if (metrics.optimized) {
      ui.statusMessage.textContent = `Rendered successfully. Tip order optimized from ${metrics.baselineCrossings} to ${metrics.crossings} crossings.`;
    } else if (ui.autoOptimizeInput.checked) {
      ui.statusMessage.textContent = `Rendered successfully. Tip order search found no better arrangement than ${metrics.crossings} crossings.`;
    } else {
      ui.statusMessage.textContent = 'Rendered successfully.';
    }

    const warningParts: string[] = [];
    if (metrics.unmatchedLeft.length > 0) {
      warningParts.push(`Unmatched left taxa: ${metrics.unmatchedLeft.join(', ')}`);
    }
    if (metrics.unmatchedRight.length > 0) {
      warningParts.push(`Unmatched right taxa: ${metrics.unmatchedRight.join(', ')}`);
    }
    ui.warningMessage.textContent = warningParts.join(' • ');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown rendering error.';
    currentTrees = null;
    ui.statusMessage.textContent = message;
    ui.warningMessage.textContent = '';
    ui.chart.replaceChildren();
    updateSummary([
      { label: 'Left taxa', value: '—' },
      { label: 'Right taxa', value: '—' },
      { label: 'Matched taxa', value: '—' },
      { label: 'Connector crossings', value: '—' },
    ]);
  }
}

function debounce(callback: () => void, delay: number): () => void {
  let timeoutId: number | undefined;
  return () => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => callback(), delay);
  };
}

function createExportableSvg(svg: SVGSVGElement): SVGSVGElement {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const viewBox = svg.viewBox.baseVal;
  const width = viewBox && viewBox.width > 0 ? viewBox.width : svg.getBoundingClientRect().width;
  const height = viewBox && viewBox.height > 0 ? viewBox.height : svg.getBoundingClientRect().height;
  const exportStyles = `
    .chart-bg { fill: rgba(4, 8, 20, 0.9); }
    .connector-band { fill: rgba(255, 255, 255, 0.02); }
    .branch-line { stroke: rgba(237, 242, 255, 0.78); stroke-width: 2; stroke-linecap: round; fill: none; }
    .connector-line { fill: none; stroke-width: 2.5; stroke-linecap: round; }
    .glass-label-bg {
      fill: rgba(14, 18, 34, 0.82);
      stroke: rgba(255, 255, 255, 0.22);
      stroke-width: 1;
      filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.28));
    }
    .leaf-label {
      fill: #f4f7ff;
      font-size: 13px;
      font-weight: 600;
      paint-order: stroke fill;
      stroke: rgba(8, 10, 20, 0.9);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .internal-label {
      fill: #8ca1de;
      font-size: 11px;
      font-weight: 600;
      paint-order: stroke fill;
      stroke: rgba(8, 10, 20, 0.88);
      stroke-width: 2.5px;
      stroke-linejoin: round;
    }
    .band-title { fill: #8ca1de; font-size: 12px; letter-spacing: 0.12em; }
    text {
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
  `;

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', width.toString());
  clone.setAttribute('height', height.toString());
  clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = exportStyles;
  clone.insertBefore(style, clone.firstChild);

  return clone;
}

function exportSvg(): void {
  const exportableSvg = createExportableSvg(ui.chart);
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(exportableSvg);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tanglegram.svg';
  link.click();
  URL.revokeObjectURL(url);
}

function exportTrees(): void {
  if (!currentTrees) {
    ui.statusMessage.textContent = 'Render a tanglegram before exporting trees.';
    return;
  }

  const content = [
    '# Left tree',
    serializeNewick(currentTrees.leftRoot),
    '',
    '# Right tree',
    serializeNewick(currentTrees.rightRoot),
    '',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tanglegram-trees.txt';
  link.click();
  URL.revokeObjectURL(url);
}

const debouncedRender = debounce(render, 300);

setDefaults();
updateRangeLabels();
render();

ui.renderButton.addEventListener('click', render);
ui.sampleButton.addEventListener('click', () => {
  setDefaults();
  render();
});
ui.swapButton.addEventListener('click', () => {
  const leftValue = ui.leftTreeInput.value;
  ui.leftTreeInput.value = ui.rightTreeInput.value;
  ui.rightTreeInput.value = leftValue;
  render();
});
ui.exportButton.addEventListener('click', exportSvg);
ui.exportTreeButton.addEventListener('click', exportTrees);

[ui.leftTreeInput, ui.rightTreeInput, ui.mappingInput, ui.leftPrefixesInput, ui.rightPrefixesInput].forEach((element) => {
  element.addEventListener('input', debouncedRender);
});
[ui.leafGapInput, ui.treeWidthInput, ui.connectorOpacityInput].forEach((element) => {
  element.addEventListener('input', render);
});
ui.internalLabelsInput.addEventListener('change', render);
ui.autoOptimizeInput.addEventListener('change', render);
