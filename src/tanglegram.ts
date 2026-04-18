import { getLeaves, getMaxDepth, type TreeNode } from './newick';

export interface RenderOptions {
  leafGap: number;
  treeWidth: number;
  connectorOpacity: number;
  showInternalLabels: boolean;
  autoOptimizeOrder: boolean;
  leftStripPrefixes: string[];
  rightStripPrefixes: string[];
}

export interface RenderMetrics {
  leftLeaves: number;
  rightLeaves: number;
  matched: number;
  unmatchedLeft: string[];
  unmatchedRight: string[];
  crossings: number;
  baselineCrossings: number;
  optimized: boolean;
}

interface LayoutNode {
  node: TreeNode;
  x: number;
  y: number;
  children: LayoutNode[];
}

interface PositionedLeaf {
  label: string;
  normalizedLabel: string;
  x: number;
  y: number;
}

interface LabelNormalizers {
  left: (value: string) => string;
  right: (value: string) => string;
}

interface MatchMaps {
  leftToRight: Map<string, string>;
  rightToLeft: Map<string, string[]>;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase();
}

function stripPrefixes(value: string, prefixes: string[]): string {
  let stripped = value;
  let changed = true;

  while (changed) {
    changed = false;

    for (const prefix of prefixes) {
      if (prefix && stripped.startsWith(prefix)) {
        stripped = stripped.slice(prefix.length);
        changed = true;
        break;
      }
    }
  }

  return stripped;
}

function createLabelNormalizer(prefixes: string[]): (value: string) => string {
  const normalizedPrefixes = prefixes
    .map((prefix) => normalizeLabel(prefix))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  return (value: string) => stripPrefixes(normalizeLabel(value), normalizedPrefixes);
}

function parseMappingInput(raw: string, normalizers: LabelNormalizers): Map<string, string> {
  const explicit = new Map<string, string>();

  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.trim();
    if (!cleaned || cleaned.startsWith('#')) {
      continue;
    }

    const parts = cleaned.split(/\s*(?:=>|=|,|\t)\s*/).filter(Boolean);
    if (parts.length < 2) {
      continue;
    }

    explicit.set(normalizers.left(parts[0]), normalizers.right(parts[1]));
  }

  return explicit;
}

function cloneTree(root: TreeNode): TreeNode {
  return {
    id: root.id,
    name: root.name,
    length: root.length,
    children: root.children.map((child) => cloneTree(child)),
  };
}

function copyTree(target: TreeNode, source: TreeNode): void {
  target.id = source.id;
  target.name = source.name;

  if (typeof source.length === 'number') {
    target.length = source.length;
  } else {
    delete target.length;
  }

  target.children = source.children.map((child) => cloneTree(child));
}

function collectNormalizedLeafLabels(root: TreeNode, normalizeLeafLabel: (value: string) => string): string[] {
  return getLeaves(root).map((leaf) => normalizeLeafLabel(leaf.name || leaf.id));
}

function createOrderMap(labels: string[]): Map<string, number> {
  return new Map(labels.map((label, index) => [label, index]));
}

function getMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

function buildMatchMaps(
  leftLabels: string[],
  rightLabels: string[],
  mappingText: string,
  normalizers: LabelNormalizers,
): MatchMaps {
  const explicit = parseMappingInput(mappingText, normalizers);
  const rightSet = new Set(rightLabels);
  const leftToRight = new Map<string, string>();
  const rightToLeft = new Map<string, string[]>();

  leftLabels.forEach((leftLabel) => {
    const targetLabel = explicit.get(leftLabel) ?? leftLabel;
    if (!rightSet.has(targetLabel)) {
      return;
    }

    leftToRight.set(leftLabel, targetLabel);
    const existing = rightToLeft.get(targetLabel) ?? [];
    existing.push(leftLabel);
    rightToLeft.set(targetLabel, existing);
  });

  return { leftToRight, rightToLeft };
}

function computeCrossingsFromOrders(
  leftLabels: string[],
  rightPositions: Map<string, number>,
  leftToRight: Map<string, string>,
): number {
  const pairs = leftLabels.flatMap((leftLabel, index) => {
    const targetLabel = leftToRight.get(leftLabel);
    const rightIndex = targetLabel ? rightPositions.get(targetLabel) : undefined;

    if (rightIndex === undefined) {
      return [];
    }

    return [{ leftY: index, rightY: rightIndex }];
  });

  return countCrossings(pairs);
}

function getSubtreeScore(
  labels: string[],
  side: 'left' | 'right',
  sameSidePositions: Map<string, number>,
  oppositePositions: Map<string, number>,
  matchMaps: MatchMaps,
): number {
  const matchedPositions = labels.flatMap((label) => {
    if (side === 'left') {
      const targetLabel = matchMaps.leftToRight.get(label);
      const position = targetLabel ? oppositePositions.get(targetLabel) : undefined;
      return position === undefined ? [] : [position];
    }

    const sourceLabels = matchMaps.rightToLeft.get(label) ?? [];
    return sourceLabels.flatMap((sourceLabel) => {
      const position = oppositePositions.get(sourceLabel);
      return position === undefined ? [] : [position];
    });
  });

  if (matchedPositions.length > 0) {
    return getMedian(matchedPositions);
  }

  const fallbackPositions = labels.flatMap((label) => {
    const position = sameSidePositions.get(label);
    return position === undefined ? [] : [position];
  });

  return fallbackPositions.length > 0 ? getMedian(fallbackPositions) : Number.POSITIVE_INFINITY;
}

function reorderTreeChildren(
  node: TreeNode,
  side: 'left' | 'right',
  normalizeLeafLabel: (value: string) => string,
  sameSidePositions: Map<string, number>,
  oppositePositions: Map<string, number>,
  matchMaps: MatchMaps,
): { changed: boolean; leafLabels: string[] } {
  if (node.children.length === 0) {
    return {
      changed: false,
      leafLabels: [normalizeLeafLabel(node.name || node.id)],
    };
  }

  const childData = node.children.map((child, index) => {
    const result = reorderTreeChildren(
      child,
      side,
      normalizeLeafLabel,
      sameSidePositions,
      oppositePositions,
      matchMaps,
    );

    return {
      child,
      originalIndex: index,
      leafLabels: result.leafLabels,
      score: getSubtreeScore(result.leafLabels, side, sameSidePositions, oppositePositions, matchMaps),
      changed: result.changed,
    };
  });

  const reordered = [...childData].sort((a, b) => a.score - b.score || a.originalIndex - b.originalIndex);
  const selfChanged = reordered.some((entry, index) => entry.originalIndex !== index);

  node.children = reordered.map((entry) => entry.child);

  return {
    changed: selfChanged || childData.some((entry) => entry.changed),
    leafLabels: reordered.flatMap((entry) => entry.leafLabels),
  };
}

function optimizeTreeOrder(
  leftRoot: TreeNode,
  rightRoot: TreeNode,
  mappingText: string,
  normalizers: LabelNormalizers,
): { baselineCrossings: number; optimized: boolean } {
  const initialLeftLabels = collectNormalizedLeafLabels(leftRoot, normalizers.left);
  const initialRightLabels = collectNormalizedLeafLabels(rightRoot, normalizers.right);
  const initialMatches = buildMatchMaps(initialLeftLabels, initialRightLabels, mappingText, normalizers);
  const baselineCrossings = computeCrossingsFromOrders(
    initialLeftLabels,
    createOrderMap(initialRightLabels),
    initialMatches.leftToRight,
  );

  let bestCrossings = baselineCrossings;
  let bestLeftRoot = cloneTree(leftRoot);
  let bestRightRoot = cloneTree(rightRoot);

  for (let iteration = 0; iteration < 8; iteration += 1) {
    const currentLeftLabels = collectNormalizedLeafLabels(leftRoot, normalizers.left);
    const currentRightLabels = collectNormalizedLeafLabels(rightRoot, normalizers.right);
    const currentMatches = buildMatchMaps(currentLeftLabels, currentRightLabels, mappingText, normalizers);

    const leftChanged = reorderTreeChildren(
      leftRoot,
      'left',
      normalizers.left,
      createOrderMap(currentLeftLabels),
      createOrderMap(currentRightLabels),
      currentMatches,
    ).changed;

    const reorderedLeftLabels = collectNormalizedLeafLabels(leftRoot, normalizers.left);
    const rightChanged = reorderTreeChildren(
      rightRoot,
      'right',
      normalizers.right,
      createOrderMap(currentRightLabels),
      createOrderMap(reorderedLeftLabels),
      buildMatchMaps(reorderedLeftLabels, currentRightLabels, mappingText, normalizers),
    ).changed;

    const reorderedRightLabels = collectNormalizedLeafLabels(rightRoot, normalizers.right);
    const crossings = computeCrossingsFromOrders(
      reorderedLeftLabels,
      createOrderMap(reorderedRightLabels),
      buildMatchMaps(reorderedLeftLabels, reorderedRightLabels, mappingText, normalizers).leftToRight,
    );

    if (crossings < bestCrossings) {
      bestCrossings = crossings;
      bestLeftRoot = cloneTree(leftRoot);
      bestRightRoot = cloneTree(rightRoot);
    }

    if (!leftChanged && !rightChanged) {
      break;
    }
  }

  copyTree(leftRoot, bestLeftRoot);
  copyTree(rightRoot, bestRightRoot);

  return {
    baselineCrossings,
    optimized: bestCrossings < baselineCrossings,
  };
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, tag);
}

function appendLine(
  parent: SVGElement,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  className: string,
): void {
  const line = createSvgElement('line');
  line.setAttribute('x1', x1.toFixed(2));
  line.setAttribute('y1', y1.toFixed(2));
  line.setAttribute('x2', x2.toFixed(2));
  line.setAttribute('y2', y2.toFixed(2));
  line.setAttribute('class', className);
  parent.append(line);
}

function appendText(
  parent: SVGElement,
  x: number,
  y: number,
  text: string,
  className: string,
  anchor: 'start' | 'middle' | 'end',
): void {
  const label = createSvgElement('text');
  label.setAttribute('x', x.toFixed(2));
  label.setAttribute('y', y.toFixed(2));
  label.setAttribute('class', className);
  label.setAttribute('text-anchor', anchor);
  label.textContent = text;
  parent.append(label);
}

function appendGlassLabel(
  parent: SVGElement,
  x: number,
  y: number,
  text: string,
  textClassName: string,
  anchor: 'start' | 'middle' | 'end',
): void {
  const group = createSvgElement('g');
  group.setAttribute('class', 'glass-label');

  const label = createSvgElement('text');
  label.setAttribute('x', x.toFixed(2));
  label.setAttribute('y', y.toFixed(2));
  label.setAttribute('class', textClassName);
  label.setAttribute('text-anchor', anchor);
  label.textContent = text;
  group.append(label);
  parent.append(group);

  const bounds = label.getBBox();
  const background = createSvgElement('rect');
  background.setAttribute('x', (bounds.x - 12).toFixed(2));
  background.setAttribute('y', (bounds.y - 6).toFixed(2));
  background.setAttribute('width', (bounds.width + 24).toFixed(2));
  background.setAttribute('height', (bounds.height + 12).toFixed(2));
  background.setAttribute('rx', '12');
  background.setAttribute('ry', '12');
  background.setAttribute('class', 'glass-label-bg');
  group.insertBefore(background, label);
}

function layoutTree(
  root: TreeNode,
  side: 'left' | 'right',
  rootX: number,
  leafX: number,
  topPadding: number,
  leafGap: number,
  normalizeLeafLabel: (value: string) => string,
): { root: LayoutNode; leaves: PositionedLeaf[] } {
  let leafIndex = 0;
  const maxDepth = Math.max(getMaxDepth(root), 1);
  const depthSpan = Math.abs(leafX - rootX);

  const build = (node: TreeNode, depth: number): LayoutNode => {
    const children = node.children.map((child) => build(child, depth + 1));
    const ratio = depth / maxDepth;
    const x = side === 'left'
      ? rootX + depthSpan * ratio
      : rootX - depthSpan * ratio;

    if (children.length === 0) {
      const y = topPadding + leafIndex * leafGap;
      leafIndex += 1;
      return { node, x, y, children };
    }

    const y = children.reduce((sum, child) => sum + child.y, 0) / children.length;
    return { node, x, y, children };
  };

  const layoutRoot = build(root, 0);
  const leaves: PositionedLeaf[] = [];

  const collectLeaves = (node: LayoutNode): void => {
    if (node.children.length === 0) {
      leaves.push({
        label: node.node.name || node.node.id,
        normalizedLabel: normalizeLeafLabel(node.node.name || node.node.id),
        x: node.x,
        y: node.y,
      });
      return;
    }

    node.children.forEach(collectLeaves);
  };

  collectLeaves(layoutRoot);

  return { root: layoutRoot, leaves };
}

function drawTree(
  parent: SVGElement,
  node: LayoutNode,
  side: 'left' | 'right',
  showInternalLabels: boolean,
): void {
  if (node.children.length > 0) {
    const childYs = node.children.map((child) => child.y);
    appendLine(parent, node.x, Math.min(...childYs), node.x, Math.max(...childYs), 'branch-line');

    for (const child of node.children) {
      appendLine(parent, node.x, child.y, child.x, child.y, 'branch-line');
      drawTree(parent, child, side, showInternalLabels);
    }

    if (showInternalLabels && node.node.name) {
      const labelOffset = side === 'left' ? -10 : 10;
      appendGlassLabel(
        parent,
        node.x + labelOffset,
        node.y - 6,
        node.node.name,
        'internal-label',
        side === 'left' ? 'end' : 'start',
      );
    }
  } else {
    const labelOffset = side === 'left' ? -10 : 10;
    appendGlassLabel(
      parent,
      node.x + labelOffset,
      node.y + 4,
      node.node.name || node.node.id,
      'leaf-label',
      side === 'left' ? 'end' : 'start',
    );
  }
}

function countCrossings(pairs: Array<{ leftY: number; rightY: number }>): number {
  const sorted = [...pairs].sort((a, b) => a.leftY - b.leftY);
  let crossings = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      if (sorted[i].rightY > sorted[j].rightY) {
        crossings += 1;
      }
    }
  }

  return crossings;
}

export function renderTanglegram(
  svg: SVGSVGElement,
  leftRoot: TreeNode,
  rightRoot: TreeNode,
  mappingText: string,
  options: RenderOptions,
): RenderMetrics {
  svg.replaceChildren();

  const leftLeafCount = getLeaves(leftRoot).length;
  const rightLeafCount = getLeaves(rightRoot).length;
  const leafCount = Math.max(leftLeafCount, rightLeafCount, 1);

  const paddingX = 36;
  const paddingY = 36;
  const treeWidth = options.treeWidth;
  const connectorGap = Math.max(180, Math.round(treeWidth * 0.9));
  const width = paddingX * 2 + treeWidth * 2 + connectorGap;
  const height = paddingY * 2 + Math.max(leafCount - 1, 1) * options.leafGap;
  const leftRootX = paddingX;
  const leftLeafX = paddingX + treeWidth;
  const rightRootX = width - paddingX;
  const rightLeafX = width - paddingX - treeWidth;
  const normalizers: LabelNormalizers = {
    left: createLabelNormalizer(options.leftStripPrefixes),
    right: createLabelNormalizer(options.rightStripPrefixes),
  };

  const optimizationResult = options.autoOptimizeOrder
    ? optimizeTreeOrder(leftRoot, rightRoot, mappingText, normalizers)
    : {
        baselineCrossings: computeCrossingsFromOrders(
          collectNormalizedLeafLabels(leftRoot, normalizers.left),
          createOrderMap(collectNormalizedLeafLabels(rightRoot, normalizers.right)),
          buildMatchMaps(
            collectNormalizedLeafLabels(leftRoot, normalizers.left),
            collectNormalizedLeafLabels(rightRoot, normalizers.right),
            mappingText,
            normalizers,
          ).leftToRight,
        ),
        optimized: false,
      };

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Tanglegram comparing two phylogenetic trees');

  const background = createSvgElement('rect');
  background.setAttribute('x', '0');
  background.setAttribute('y', '0');
  background.setAttribute('width', width.toString());
  background.setAttribute('height', height.toString());
  background.setAttribute('rx', '18');
  background.setAttribute('class', 'chart-bg');
  svg.append(background);

  const connectorBand = createSvgElement('rect');
  connectorBand.setAttribute('x', leftLeafX.toString());
  connectorBand.setAttribute('y', '0');
  connectorBand.setAttribute('width', (rightLeafX - leftLeafX).toString());
  connectorBand.setAttribute('height', height.toString());
  connectorBand.setAttribute('class', 'connector-band');
  svg.append(connectorBand);

  const leftLayout = layoutTree(
    leftRoot,
    'left',
    leftRootX,
    leftLeafX,
    paddingY,
    options.leafGap,
    normalizers.left,
  );
  const rightLayout = layoutTree(
    rightRoot,
    'right',
    rightRootX,
    rightLeafX,
    paddingY,
    options.leafGap,
    normalizers.right,
  );

  const branchGroup = createSvgElement('g');
  branchGroup.setAttribute('class', 'branches');
  svg.append(branchGroup);

  const connectorGroup = createSvgElement('g');
  connectorGroup.setAttribute('class', 'connectors');
  svg.append(connectorGroup);

  drawTree(branchGroup, leftLayout.root, 'left', options.showInternalLabels);
  drawTree(branchGroup, rightLayout.root, 'right', options.showInternalLabels);

  const mapping = parseMappingInput(mappingText, normalizers);
  const rightLeafMap = new Map(rightLayout.leaves.map((leaf) => [leaf.normalizedLabel, leaf]));

  const matchedPairs: Array<{ leftY: number; rightY: number }> = [];
  const matchedRightLabels = new Set<string>();
  const unmatchedLeft: string[] = [];

  leftLayout.leaves.forEach((leftLeaf, index) => {
    const targetLabel = mapping.get(leftLeaf.normalizedLabel) ?? leftLeaf.normalizedLabel;
    const rightLeaf = rightLeafMap.get(targetLabel);

    if (!rightLeaf) {
      unmatchedLeft.push(leftLeaf.label);
      return;
    }

    matchedRightLabels.add(rightLeaf.normalizedLabel);
    matchedPairs.push({ leftY: leftLeaf.y, rightY: rightLeaf.y });

    const path = createSvgElement('path');
    const bandWidth = rightLeafX - leftLeafX;
    const controlOffset = Math.max(50, bandWidth * 0.35);
    const d = [
      `M ${leftLeaf.x} ${leftLeaf.y}`,
      `C ${leftLeaf.x + controlOffset} ${leftLeaf.y},`,
      `${rightLeaf.x - controlOffset} ${rightLeaf.y},`,
      `${rightLeaf.x} ${rightLeaf.y}`,
    ].join(' ');

    const hue = Math.round((index / Math.max(leftLayout.leaves.length, 1)) * 300 + 20);
    path.setAttribute('d', d);
    path.setAttribute('class', 'connector-line');
    path.style.stroke = `hsla(${hue}, 82%, 58%, ${options.connectorOpacity})`;
    connectorGroup.append(path);
  });

  const unmatchedRight = rightLayout.leaves
    .filter((leaf) => !matchedRightLabels.has(leaf.normalizedLabel))
    .map((leaf) => leaf.label);

  appendText(svg, width / 2, 24, 'Shared taxa', 'band-title', 'middle');

  return {
    leftLeaves: leftLeafCount,
    rightLeaves: rightLeafCount,
    matched: matchedPairs.length,
    unmatchedLeft,
    unmatchedRight,
    crossings: countCrossings(matchedPairs),
    baselineCrossings: optimizationResult.baselineCrossings,
    optimized: optimizationResult.optimized,
  };
}
