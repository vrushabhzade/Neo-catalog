export type TaskType =
  | 'catalog_query'
  | 'lineage_query'
  | 'dq_analysis'
  | 'summarise_doc'
  | 'embed_query'
  | 'general'

export function detectTask(message: string): TaskType {
  const m = message.toLowerCase()
  if (m.includes('lineage') || m.includes('upstream') || m.includes('downstream')) return 'lineage_query'
  if (m.includes('quality') || m.includes('dq') || m.includes('failed check') || m.includes('test case') || m.includes('status')) return 'dq_analysis'
  if (m.includes('summarise') || m.includes('summarize') || m.includes('tldr')) {
    // If it mentions specific assets, it's probably a catalog query that needs tools
    if (m.includes('catalog') || m.includes('table') || m.includes('schema')) return 'catalog_query'
    return 'summarise_doc'
  }
  if (m.includes('similar to') || m.includes('related to') || m.includes('semantic')) return 'embed_query'
  if (m.includes('find') || m.includes('search') || m.includes('show me') || m.includes('list') || m.includes('what are')) return 'catalog_query'
  return 'general'
}

