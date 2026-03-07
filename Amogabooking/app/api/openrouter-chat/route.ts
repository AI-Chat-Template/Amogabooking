import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { streamText, convertToModelMessages, UIMessage } from 'ai';
import { flightBookingTools, FLIGHT_ASSISTANT_PROMPT } from '@/lib/openrouter/tools';

// Initialize OpenRouter provider
const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    if (!process.env.OPENROUTER_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'OPENROUTER_API_KEY is not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const result = streamText({
      model: openrouter('anthropic/claude-3-5-haiku-20241022'),
      system: FLIGHT_ASSISTANT_PROMPT,
      messages: await convertToModelMessages(messages),
      tools: flightBookingTools,
      maxSteps: 10, // Allow multi-step tool calls
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('OpenRouter chat error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
