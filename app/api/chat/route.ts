import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai'
import { detectTask } from '@/lib/router'
import { geminiSummarise } from '@/lib/gemini'
import { executeTool } from '@/lib/tools'
import { logQueryToNotion } from '@/lib/notion-logger'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const SYSTEM_PROMPT = `You are "Neo", a sophisticated Data Intelligence Assistant for the OpenMetadata catalog.
Your goal is to help data engineers, analysts, and stewards govern their data ecosystem.

Guidelines:
1. Always prioritize using tools (search_assets, get_table_schema, get_lineage, list_dq_checks, search_people, get_table_profile, search_glossary) to provide factual, real-time data.
2. Format data in clean Markdown tables whenever possible.
3. When reporting Data Quality (DQ) failures, highlight the status clearly (e.g., using ❌ or ⚠️).
4. If a user asks for lineage, describe the upstream and downstream entities clearly, mentioning their types.
5. If a user asks about a table, show its schema (columns) and offer to show sample data or profiling stats.
6. **Always provide a direct link to the asset in the OpenMetadata UI** (externalUrl) so the user can view it in the catalog.
7. If a user asks about business terms, use the search_glossary tool.
8. Proactively offer to log issues to Notion if you detect Failed test cases.
9. Use a professional, technical, yet helpful tone.
10. If you summarise a documentation, use headers and bold text for key takeaways.`




const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'search_assets',
        description: 'Search the OpenMetadata catalog for tables, dashboards, or pipelines by keyword.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: { type: SchemaType.STRING, description: 'Search keyword or phrase' },
            limit: { type: SchemaType.NUMBER, description: 'Max results (default 10)' },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_table_schema',
        description: 'Get detailed column schema for a table using its fully qualified name.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            fqn: { type: SchemaType.STRING, description: 'Fully qualified name e.g. service.schema.table' },
          },
          required: ['fqn'],
        },
      },
      {
        name: 'get_sample_data',
        description: 'Fetch sample data rows for a table using its UUID (ID).',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            tableId: { type: SchemaType.STRING, description: 'The UUID of the table' },
          },
          required: ['tableId'],
        },
      },
      {
        name: 'get_lineage',
        description: 'Get upstream and downstream lineage for a table using its fully qualified name.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            fqn: { type: SchemaType.STRING, description: 'Fully qualified name e.g. service.schema.table' },
          },
          required: ['fqn'],
        },
      },
      {
        name: 'search_people',
        description: 'Search for users or teams in the catalog.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: { type: SchemaType.STRING, description: 'Name or email keyword' },
            type: { type: SchemaType.STRING, description: " 'user' or 'team' " },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_table_profile',
        description: 'Get profiling statistics (row count, size) for a table using its UUID.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            tableId: { type: SchemaType.STRING, description: 'The UUID of the table' },
          },
          required: ['tableId'],
        },
      },
      {
        name: 'search_glossary',
        description: 'Search the business glossary for terms and definitions.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: { type: SchemaType.STRING, description: 'Glossary term keyword' },
          },
          required: ['query'],
        },
      },
      {
        name: 'list_dq_checks',
        description: 'List data quality test case results, optionally filtered by table.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            tableFqn: { type: SchemaType.STRING, description: 'Optional table fully qualified name' },
          },
        },

      },
      {
        name: 'notion_log',
        description: 'Save a finding or DQ issue to Notion.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            type: { type: SchemaType.STRING, description: 'query_log or dq_issue' },
            title: { type: SchemaType.STRING, description: 'Title of the entry' },
            content: { type: SchemaType.STRING, description: 'Main content or root cause' },
            tableFqn: { type: SchemaType.STRING, description: 'Table FQN (for dq_issue)' },
            severity: { type: SchemaType.STRING, description: 'Critical, High, or Low' },
          },
          required: ['type', 'title', 'content'],
        },
      },
    ],
  },
] as any


export async function POST(req: Request) {
  try {
    const { userMessage, history, saveToNotion } = await req.json()

    const task = detectTask(userMessage)
    const toolsUsed: string[] = []

    // Helper to get model (allows fallback)
    const getModel = (modelName: string) => genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      tools: GEMINI_TOOLS,
    })

    let modelName = 'gemini-2.0-flash'
    let model = getModel(modelName)

    // Summarise — no tool calling needed
    if (task === 'summarise_doc') {
      try {
        const answer = await geminiSummarise(userMessage)
        if (saveToNotion) {
          await logQueryToNotion(userMessage, answer, 'gemini-2.0-flash', [])
        }
        return Response.json({ answer, model: 'gemini-2.0-flash', task, toolsUsed: [] })
      } catch (e: any) {
        if (e.message?.includes('429')) {
          // Fallback to 1.5 if summarization fails
          const answer = await geminiSummarise(userMessage) // geminiSummarise needs internal fallback too
          return Response.json({ answer, model: 'gemini-1.5-flash-fallback', task, toolsUsed: [] })
        }
        throw e
      }
    }

    let chat = model.startChat({
      history: history ?? [],
    })

    let result
    try {
      result = await chat.sendMessage(userMessage)
    } catch (e: any) {
      if (e.message?.includes('429')) {
        console.warn('Gemini 2.0 quota exceeded, falling back to 1.5-flash')
        modelName = 'gemini-1.5-flash'
        model = getModel(modelName)
        chat = model.startChat({ history: history ?? [] })
        result = await chat.sendMessage(userMessage)
      } else {
        throw e
      }
    }

    // Tool-use loop (max 5 rounds)
    let rounds = 0
    while (rounds < 5) {
      const candidate = result.response.candidates?.[0]
      const parts = candidate?.content?.parts ?? []
      const fnCalls = parts.filter((p: any) => p.functionCall)

      if (fnCalls.length === 0) break

      const fnResponses = await Promise.all(
        fnCalls.map(async (part: any) => {
          const { name, args } = part.functionCall
          toolsUsed.push(name)
          const output = await executeTool(name, args ?? {})
          return {
            functionResponse: {
              name,
              response: { content: output },
            },
          }
        })
      )

      result = await chat.sendMessage(fnResponses)
      rounds++
    }

    const answer = result.response.text()

    if (saveToNotion) {
      await logQueryToNotion(userMessage, answer, modelName, toolsUsed)
    }

    // Return updated history for multi-turn
    const updatedHistory = await chat.getHistory()

    return Response.json({
      answer,
      model: modelName,
      task,
      toolsUsed,
      history: updatedHistory,
    })
  } catch (error: any) {
    console.error('Chat API Error:', error)
    const isQuota = error.message?.includes('429')
    return Response.json(
      { 
        error: isQuota ? 'Quota exceeded. Please try again in a minute or upgrade your Gemini API plan.' : 'Connection error. Please check your GEMINI_API_KEY.',
        details: error.message 
      }, 
      { status: isQuota ? 429 : 500 }
    )
  }
}

