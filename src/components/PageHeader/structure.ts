import type { Document } from '@contentful/rich-text-types';

// Much of the writing uses the formatting at hand instead of the real thing: a
// bold line as a heading, typed dashes and numbers as a list, and "Role: …" on
// lines of their own. This gives those their real structure, so they look the
// part and a screen reader can move by heading and list. No words are changed.

export const FACTS = 'facts';

type Node = {
  nodeType: string;
  data?: any;
  content?: Node[];
  value?: string;
  marks?: { type: string }[];
};

type Line = Node[];

const BULLET = /^\s*[-–•]\s+/;
const NUMBER = /^\s*(\d{1,2})[.)]\s+/;
const FACT = /^\s*(role|tech|tools|when|year|period)\s*:\s*(\S.*?)\s*$/i;
const HEADING_LENGTH = 90;

const hasMark = (node: Node, type: string) => !!node.marks?.some(mark => mark.type === type);
const textOf = (line: Line) => line.map(node => node.value ?? '').join('');
const isBlank = (line: Line) => line.every(node => node.nodeType === 'text' && !node.value?.trim());

/** A bold line of its own. One ending in a colon may just lead in to a list, so that has to be allowed. */
const isHeading = (line: Line, colons: boolean) => {
  const text = textOf(line).trim();
  return (
    line.every(node => node.nodeType === 'text' && (hasMark(node, 'bold') || !node.value?.trim())) &&
    text.length <= HEADING_LENGTH &&
    !FACT.test(text) &&
    !/[.,;]$/.test(text) &&
    (colons || !text.endsWith(':'))
  );
};

/** "Role: …" in plain text. One with a link stays in the text, where the link works. */
const isFact = (line: Line) => line.every(node => node.nodeType === 'text') && FACT.test(textOf(line));

const startsWith = (line: Line, pattern: RegExp) => line[0]?.nodeType === 'text' && pattern.test(line[0].value ?? '');
const without = (line: Line, pattern: RegExp): Line => [
  { ...line[0], value: (line[0].value ?? '').replace(pattern, '') },
  ...line.slice(1),
];

const linesOf = (paragraph: Node): Line[] => {
  const lines: Line[] = [[]];
  (paragraph.content ?? []).forEach(node => {
    if (node.nodeType !== 'text') {
      lines[lines.length - 1].push(node);
      return;
    }
    (node.value ?? '').split('\n').forEach((value, i) => {
      if (i > 0) lines.push([]);
      if (value) lines[lines.length - 1].push({ ...node, value });
    });
  });
  return lines;
};

const paragraphOf = (lines: Line[]): Node => ({
  nodeType: 'paragraph',
  data: {},
  content: lines.flatMap((line, i) => (i > 0 ? [{ nodeType: 'text', value: '\n', marks: [], data: {} }, ...line] : line)),
});

const listOf = (lines: Line[], pattern: RegExp): Node => ({
  nodeType: pattern === NUMBER ? 'ordered-list' : 'unordered-list',
  data: {},
  content: lines.map(line => ({
    nodeType: 'list-item',
    // Numbers stay as typed, also where the text skips one.
    data: pattern === NUMBER ? { value: Number(textOf(line).match(NUMBER)?.[1]) } : {},
    content: [paragraphOf([without(line, pattern)])],
  })),
});

const splitParagraph = (paragraph: Node, headingType: string, colons: boolean, first: boolean): Node[] => {
  if (paragraph.content?.some(node => hasMark(node, 'code'))) return [paragraph];

  const lines = linesOf(paragraph);
  const out: Node[] = [];
  let text: Line[] = [];
  const flush = () => {
    while (text.length && isBlank(text[0])) text.shift();
    while (text.length && isBlank(text[text.length - 1])) text.pop();
    if (text.length) out.push(paragraphOf(text));
    text = [];
  };

  let i = 0;
  while (i < lines.length) {
    const run = (matches: (line: Line) => boolean) => {
      let end = i;
      while (end < lines.length && matches(lines[end])) end += 1;
      return lines.slice(i, end);
    };
    const facts = first && !out.length && !text.length ? run(isFact) : [];
    const pattern = [BULLET, NUMBER].find(p => run(line => startsWith(line, p) && !isHeading(line, colons)).length > 1);

    if (facts.length > 1) {
      out.push({
        nodeType: FACTS,
        data: { facts: facts.map(line => textOf(line).match(FACT)!.slice(1, 3)) },
        content: [],
      });
      i += facts.length;
    } else if (pattern) {
      const items = run(line => startsWith(line, pattern) && !isHeading(line, colons));
      flush();
      out.push(listOf(items, pattern));
      i += items.length;
    } else if (!isBlank(lines[i]) && isHeading(lines[i], colons)) {
      flush();
      const title = lines[i].map(node => ({ ...node, marks: node.marks?.filter(mark => mark.type !== 'bold') }));
      out.push({ nodeType: headingType, data: {}, content: title });
      i += 1;
    } else {
      text.push(lines[i]);
      i += 1;
    }
  }
  flush();
  return out;
};

const levelOf = (node: Node) => Number(node.nodeType.match(/^heading-(\d)$/)?.[1] ?? 0);

/** Deeper than any level the editor offers, so a bold line belongs to the heading above it. */
const PROMOTED = 7;

export const giveStructure = (document: Document): Document => {
  const nodes = (document.content ?? []) as unknown as Node[];
  const colons = !nodes.some(levelOf);
  const firstText = nodes.findIndex(node => node.nodeType === 'paragraph' && !linesOf(node).every(isBlank));

  // The page's title is the only first level. Under it the levels follow each
  // other without gaps, whichever ones the text picked for their looks.
  const above: number[] = [];
  const content = nodes
    .flatMap((node, i) =>
      node.nodeType === 'paragraph' ? splitParagraph(node, `heading-${PROMOTED}`, colons, i === firstText) : [node]
    )
    .map(node => {
      const level = levelOf(node);
      if (!level) return node;
      while (above.length && above[above.length - 1] >= level) above.pop();
      above.push(level);
      return { ...node, nodeType: `heading-${Math.min(above.length + 1, 6)}` };
    });

  return { ...document, content: content as unknown as Document['content'] };
};

/** `Role`, `Tools` and the like, each with its value. */
export type Fact = [label: string, value: string];
