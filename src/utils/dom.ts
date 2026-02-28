// Helper to highlight a range by wrapping text nodes
export const highlightRange = (range: Range, color: string, id: string) => {
  const root = range.commonAncestorContainer;
  const startContainer = range.startContainer;
  const endContainer = range.endContainer;
  const startOffset = range.startOffset;
  const endOffset = range.endOffset;

  // Helper to wrap text node
  const wrapTextNode = (node: Node, start: number, end: number) => {
    const span = document.createElement('span');
    span.style.backgroundColor = color;
    span.dataset.highlightId = id;
    span.className = 'minimal-notes-highlight'; // Useful for finding them later
    
    // Split key logic:
    // If we duplicate the text node logic, we might invalid other ranges.
    // Normalized way:
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    range.surroundContents(span);
    return span;
  };

  // 1. If start and end are same node
  if (startContainer === endContainer && startContainer.nodeType === Node.TEXT_NODE) {
    wrapTextNode(startContainer, startOffset, endOffset);
    return;
  }

  // 2. Traversal
  const nodeIterator = document.createNodeIterator(
    root,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const nodes: Node[] = [];
  let currentNode;
  while (currentNode = nodeIterator.nextNode()) {
    nodes.push(currentNode);
  }

  nodes.forEach(node => {
    let start = 0;
    let end = node.textContent?.length || 0;

    if (node === startContainer) {
      start = startOffset;
    }
    if (node === endContainer) {
      end = endOffset;
    }
    
    // Avoid empty wraps
    if (start < end) {
      wrapTextNode(node, start, end);
    }
  });
  
  // Clean up selection
  window.getSelection()?.removeAllRanges();
};

// Helper to get XPath for a node
export const getXPath = (node: Node): string => {
  if (node.nodeType === Node.DOCUMENT_NODE) return '/';
  
  const parent = node.parentNode;
  if (!parent) return '';

  const siblings = Array.from(parent.childNodes);
  // The original `let index = 0;` was unused.
  // The `pathIndex` is calculated within the loop using `siblings.filter(...).indexOf(...)`.
  // Removing the unused `index` variable.
  for (const sibling of siblings) {
    if (sibling === node) {
      const tag = node.nodeType === Node.ELEMENT_NODE 
        ? (node as Element).tagName.toLowerCase() 
        : 'text()';
      // XPath is 1-indexed
      const pathIndex = siblings.filter(n => 
        (n.nodeType === node.nodeType && (n.nodeType !== Node.ELEMENT_NODE || (n as Element).tagName === (node as Element).tagName))
      ).indexOf(node as ChildNode) + 1;
      
      return `${getXPath(parent)}/${tag}[${pathIndex}]`;
    }
  }
  return '';
};

// Evaluate XPath to get node
export const getNodeByXPath = (path: string, root: Node = document): Node | null => {
  try {
    const evaluator = document.createExpression(path, null);
    const result = evaluator.evaluate(root, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
    return result.singleNodeValue;
  } catch (e) {
    console.error('Invalid XPath:', path, e);
    return null;
  }
};

export interface SerializedHighlight {
  id: string;
  startXPath: string;
  startOffset: number;
  endXPath: string;
  endOffset: number;
  color: string;
  text: string;
  pageUrl: string; // To ensure we only load relevant highlights
}

export const serializeSelection = (selection: Selection, color: string): SerializedHighlight | null => {
  if (selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  
  return {
    id: crypto.randomUUID(),
    startXPath: getXPath(range.startContainer),
    startOffset: range.startOffset,
    endXPath: getXPath(range.endContainer),
    endOffset: range.endOffset,
    color,
    text: selection.toString(),
    pageUrl: window.location.href
  };
};

// Function to recreate a Range from serialized data
export const deserializeRange = (data: SerializedHighlight): Range | null => {
  const startNode = getNodeByXPath(data.startXPath);
  const endNode = getNodeByXPath(data.endXPath);
  
  if (!startNode || !endNode) {
    console.warn('Could not find nodes for highlight', data);
    return null;
  }

  const range = document.createRange();
  try {
    range.setStart(startNode, data.startOffset);
    range.setEnd(endNode, data.endOffset);
    return range;
  } catch (e) {
    console.error('Failed to set range', e);
    return null;
  }
};
