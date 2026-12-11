import type { CaseStudy, Problem } from '../types/problem';

/**
 * Generate a clean, RFC-ready Markdown comparison between two case studies.
 * Isolated in its own module as a clean seam for future export formats.
 */
export function generateComparisonMarkdown(
  problem: Problem,
  left: CaseStudy,
  right: CaseStudy,
): string {
  const formatList = (items: string[]) =>
    items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : '- None noted';

  return [
    `# Architecture Comparison: ${problem.title}`,
    '',
    `> Comparing **${left.company} (${left.publishedYear})** vs **${right.company} (${right.publishedYear})**`,
    '',
    '## Summary',
    '',
    `| Dimension | ${left.company} (${left.publishedYear}) | ${right.company} (${right.publishedYear}) |`,
    '| --- | --- | --- |',
    `| **Chosen Approach** | ${left.chosenApproach} | ${right.chosenApproach} |`,
    `| **Scale** | ${left.scaleMetric} | ${right.scaleMetric} |`,
    `| **Previous Stack** | ${left.previousStack.join(', ') || '—'} | ${right.previousStack.join(', ') || '—'} |`,
    `| **New Stack** | ${left.newStack.join(', ') || '—'} | ${right.newStack.join(', ') || '—'} |`,
    '',
    `## ${left.company}: ${left.title}`,
    `- **Source**: ${left.sourceUrl}`,
    `- **Summary**: ${left.summary}`,
    '',
    '### Key Trade-offs',
    formatList(left.keyTradeoffs),
    '',
    `## ${right.company}: ${right.title}`,
    `- **Source**: ${right.sourceUrl}`,
    `- **Summary**: ${right.summary}`,
    '',
    '### Key Trade-offs',
    formatList(right.keyTradeoffs),
    '',
  ].join('\n');
}
