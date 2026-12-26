import { askLabwareAgent, type AgentAskBody } from '../../lib/labwareAgent.ts';

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: AgentAskBody;
  try {
    body = (await req.json()) as AgentAskBody;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const result = await askLabwareAgent(body);
  return Response.json(result.payload, { status: result.status });
};
