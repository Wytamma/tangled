export interface TreeNode {
  id: string;
  name: string;
  length?: number;
  children: TreeNode[];
}

let nodeCounter = 0;

function createNode(): TreeNode {
  nodeCounter += 1;
  return {
    id: `node-${nodeCounter}`,
    name: '',
    children: [],
  };
}

function applyToken(node: TreeNode, token: string): void {
  const trimmed = token.trim();
  if (!trimmed) {
    return;
  }

  const colonIndex = trimmed.lastIndexOf(':');
  if (colonIndex > -1) {
    node.name = trimmed.slice(0, colonIndex).trim();
    const parsedLength = Number.parseFloat(trimmed.slice(colonIndex + 1));
    if (!Number.isNaN(parsedLength)) {
      node.length = parsedLength;
    }
    return;
  }

  node.name = trimmed;
}

export function parseNewick(source: string): TreeNode {
  const input = source.trim();
  if (!input) {
    throw new Error('Newick input is empty.');
  }

  nodeCounter = 0;
  const root = createNode();
  let current = root;
  const ancestors: TreeNode[] = [];
  let token = '';

  for (const character of input) {
    switch (character) {
      case '(':
        if (token.trim()) {
          throw new Error('Unexpected label before an opening parenthesis.');
        }
        const child = createNode();
        current.children.push(child);
        ancestors.push(current);
        current = child;
        break;
      case ',': {
        applyToken(current, token);
        token = '';
        const parent = ancestors.at(-1);
        if (!parent) {
          throw new Error('Unexpected comma in Newick input.');
        }
        const sibling = createNode();
        parent.children.push(sibling);
        current = sibling;
        break;
      }
      case ')': {
        applyToken(current, token);
        token = '';
        const parent = ancestors.pop();
        if (!parent) {
          throw new Error('Unexpected closing parenthesis in Newick input.');
        }
        current = parent;
        break;
      }
      case ';':
        applyToken(current, token);
        token = '';
        break;
      default:
        token += character;
        break;
    }
  }

  if (ancestors.length > 0) {
    throw new Error('Unbalanced parentheses in Newick input.');
  }

  if (token.trim()) {
    applyToken(current, token);
  }

  if (root.children.length === 1 && !root.name) {
    return root.children[0];
  }

  return root;
}

export function getLeaves(root: TreeNode): TreeNode[] {
  if (root.children.length === 0) {
    return [root];
  }

  return root.children.flatMap((child) => getLeaves(child));
}

export function getMaxDepth(root: TreeNode, depth = 0): number {
  if (root.children.length === 0) {
    return depth;
  }

  return Math.max(...root.children.map((child) => getMaxDepth(child, depth + 1)));
}

export function serializeNewick(root: TreeNode): string {
  const renderNode = (node: TreeNode): string => {
    const children = node.children.length > 0
      ? `(${node.children.map((child) => renderNode(child)).join(',')})`
      : '';
    const label = node.name ?? '';
    const length = typeof node.length === 'number' ? `:${node.length}` : '';
    return `${children}${label}${length}`;
  };

  return `${renderNode(root)};`;
}
