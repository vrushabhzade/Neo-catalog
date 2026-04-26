// lib/notion-logger.ts

const NOTION_API_KEY = process.env.NOTION_API_KEY;
const NOTION_QUERY_LOG_DB_ID = process.env.NOTION_QUERY_LOG_DB_ID;
const NOTION_DQ_ISSUES_DB_ID = process.env.NOTION_DQ_ISSUES_DB_ID;

async function notionFetch(endpoint: string, options: RequestInit = {}) {
  const url = `https://api.notion.com/v1${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${NOTION_API_KEY}`,
      'Notion-Version': '2022-06-28',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Notion API error:', error);
    return null;
  }

  return response.json();
}

export async function logQueryToNotion(title: string, content: string, model: string, tools: string[]) {
  console.log('Logging query to Notion:', title);
  if (!NOTION_QUERY_LOG_DB_ID) return;

  await notionFetch('/pages', {
    method: 'POST',
    body: JSON.stringify({
      parent: { database_id: NOTION_QUERY_LOG_DB_ID },
      properties: {
        Name: { title: [{ text: { content: title } }] },
        Content: { rich_text: [{ text: { content: content.substring(0, 2000) } }] },
        Model: { select: { name: model } },
        Tools: { multi_select: tools.map(t => ({ name: t })) },
      },
    }),
  });
}

export async function createDQIssue(title: string, tableFqn: string, severity: string, content: string) {
  console.log('Creating DQ issue in Notion:', title);
  if (!NOTION_DQ_ISSUES_DB_ID) return;

  await notionFetch('/pages', {
    method: 'POST',
    body: JSON.stringify({
      parent: { database_id: NOTION_DQ_ISSUES_DB_ID },
      properties: {
        Title: { title: [{ text: { content: title } }] },
        Table: { rich_text: [{ text: { content: tableFqn } }] },
        Severity: { select: { name: severity } },
        Description: { rich_text: [{ text: { content: content.substring(0, 2000) } }] },
        Status: { status: { name: 'To Do' } },
      },
    }),
  });
}

