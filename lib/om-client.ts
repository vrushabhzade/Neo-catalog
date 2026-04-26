// lib/om-client.ts

const OM_HOST = (process.env.OM_HOST || 'https://sandbox.open-metadata.org').replace(/\/$/, '');
const OM_TOKEN = process.env.OM_TOKEN;

async function omFetch(endpoint: string, options: RequestInit = {}) {
  const url = `${OM_HOST}/api${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OM_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenMetadata API error: ${response.status} - ${error}`);
  }

  return response.json();
}

export async function searchAssets(query: string, limit: number = 10) {
  console.log('Searching OM assets:', query, limit);
  const data = await omFetch(`/v1/search/query?q=${encodeURIComponent(query)}&limit=${limit}&index=table_search_index`);
  
  return data.hits.hits.map((hit: any) => ({
    id: hit._source.id,
    name: hit._source.name,
    fqn: hit._source.fullyQualifiedName,
    type: hit._source.entityType,
    description: hit._source.description,
    owner: hit._source.owner?.displayName || hit._source.owner?.name || 'Unassigned',
    externalUrl: `${OM_HOST}/${hit._source.entityType}/${hit._source.fullyQualifiedName}`,
  }));
}

export async function getLineage(fqn: string) {
  console.log('Getting lineage for:', fqn);
  const data = await omFetch(`/v1/lineage/table/name/${encodeURIComponent(fqn)}?upstreamDepth=1&downstreamDepth=1`);
  
  return {
    entity: {
      ...data.entity,
      externalUrl: `${OM_HOST}/${data.entity.type}/${data.entity.fullyQualifiedName}`,
    },
    upstream: data.edges
      .filter((edge: any) => edge.toEntity.id === data.entity.id)
      .map((edge: any) => {
        const node = data.nodes.find((n: any) => n.id === edge.fromEntity.id);
        return node ? { id: node.id, name: node.name, type: node.type, externalUrl: `${OM_HOST}/${node.type}/${node.fullyQualifiedName}` } : null;
      })
      .filter(Boolean),
    downstream: data.edges
      .filter((edge: any) => edge.fromEntity.id === data.entity.id)
      .map((edge: any) => {
        const node = data.nodes.find((n: any) => n.id === edge.toEntity.id);
        return node ? { id: node.id, name: node.name, type: node.type, externalUrl: `${OM_HOST}/${node.type}/${node.fullyQualifiedName}` } : null;
      })
      .filter(Boolean),
  };
}

export async function getDQChecks(tableFqn?: string) {
  console.log('Getting DQ checks for table:', tableFqn);
  let url = '/v1/dataQuality/testCases?fields=testCaseResult';
  if (tableFqn) {
    url += `&entityLink=${encodeURIComponent(`<#E::table::${tableFqn}>`)}`;
  }
  
  const data = await omFetch(url);
  
  return data.data.map((testCase: any) => ({
    id: testCase.id,
    name: testCase.name,
    entityLink: testCase.entityLink,
    status: testCase.testCaseResult?.testCaseStatus || 'No Result',
    result: testCase.testCaseResult?.result || 'N/A',
    timestamp: testCase.testCaseResult?.timestamp,
    externalUrl: `${OM_HOST}/table/${tableFqn}/data-quality`,
  }));
}

export async function getTableDetails(fqn: string) {
  console.log('Getting table details for:', fqn);
  const data = await omFetch(`/v1/tables/name/${encodeURIComponent(fqn)}?fields=columns,owner,tags`);
  
  return {
    id: data.id,
    name: data.name,
    fqn: data.fullyQualifiedName,
    description: data.description,
    columns: data.columns.map((c: any) => ({
      name: c.name,
      dataType: c.dataType,
      description: c.description,
      tags: c.tags?.map((t: any) => t.tagFQN) || [],
    })),
    owner: data.owner?.displayName || data.owner?.name || 'Unassigned',
    externalUrl: `${OM_HOST}/table/${data.fullyQualifiedName}`,
  };
}

export async function getSampleData(tableId: string) {
  console.log('Getting sample data for tableId:', tableId);
  const data = await omFetch(`/v1/tables/${tableId}/sampleData`);
  return data;
}

export async function searchUsersOrTeams(query: string, type: 'user' | 'team' = 'user') {
  console.log(`Searching for ${type}s:`, query);
  const index = type === 'user' ? 'user_search_index' : 'team_search_index';
  const data = await omFetch(`/v1/search/query?q=${encodeURIComponent(query)}&index=${index}`);
  
  return data.hits.hits.map((hit: any) => ({
    id: hit._source.id,
    name: hit._source.name,
    displayName: hit._source.displayName || hit._source.name,
    email: hit._source.email,
    teams: hit._source.teams?.map((t: any) => t.name) || [],
    externalUrl: `${OM_HOST}/${type === 'user' ? 'users' : 'teams'}/${hit._source.name}`,
  }));
}

export async function getTableProfile(tableId: string) {
  console.log('Getting profile for tableId:', tableId);
  const data = await omFetch(`/v1/tables/${tableId}/tableProfile`);
  return data;
}

export async function searchGlossary(query: string) {
  console.log('Searching glossary for:', query);
  const data = await omFetch(`/v1/search/query?q=${encodeURIComponent(query)}&index=glossary_term_search_index`);
  
  return data.hits.hits.map((hit: any) => ({
    id: hit._source.id,
    name: hit._source.name,
    fqn: hit._source.fullyQualifiedName,
    displayName: hit._source.displayName || hit._source.name,
    description: hit._source.description,
    glossary: hit._source.glossary?.name,
    externalUrl: `${OM_HOST}/glossary/${hit._source.fullyQualifiedName}`,
  }));
}

