import { searchAssets, getLineage, getDQChecks, getTableDetails, getSampleData, searchUsersOrTeams, getTableProfile, searchGlossary } from './om-client'
import { logQueryToNotion, createDQIssue } from './notion-logger'

export async function executeTool(name: string, input: Record<string, any>): Promise<string> {
  try {
    switch (name) {
      case 'search_assets': {
        const results = await searchAssets(input.query, input.limit)
        return JSON.stringify(results, null, 2)
      }
      case 'get_lineage': {
        const lineage = await getLineage(input.fqn)
        return JSON.stringify(lineage, null, 2)
      }
      case 'list_dq_checks': {
        const checks = await getDQChecks(input.tableFqn)
        return JSON.stringify(checks, null, 2)
      }
      case 'notion_log': {
        if (input.type === 'dq_issue') {
          await createDQIssue(input.title, input.tableFqn ?? '', input.severity ?? 'High', input.content)
        } else {
          await logQueryToNotion(input.title, input.content, 'gemini', [])
        }
        return JSON.stringify({ success: true, message: `Saved to Notion: ${input.title}` })
      }
      case 'get_table_schema': {
        const details = await getTableDetails(input.fqn)
        return JSON.stringify(details, null, 2)
      }
      case 'get_sample_data': {
        const sample = await getSampleData(input.tableId)
        return JSON.stringify(sample, null, 2)
      }
      case 'search_people': {
        const people = await searchUsersOrTeams(input.query, input.type)
        return JSON.stringify(people, null, 2)
      }
      case 'get_table_profile': {
        const profile = await getTableProfile(input.tableId)
        return JSON.stringify(profile, null, 2)
      }
      case 'search_glossary': {
        const glossary = await searchGlossary(input.query)
        return JSON.stringify(glossary, null, 2)
      }

      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` })
    }
  } catch (e: any) {
    return JSON.stringify({ error: e.message })
  }
}
