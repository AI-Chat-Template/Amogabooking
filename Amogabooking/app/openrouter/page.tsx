"use client";

import { useEffect, useRef } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Response } from "@/components/ai-elements/response";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { useOpenRouterChat } from "@/hooks/use-openrouter-chat";
import ChatInput from "@/components/chat-input";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";

const SUGGESTIONS = [
  "Find me flights from San Francisco to Los Angeles",
  "What's the status of flight UA123?",
  "Tell me about SFO airport",
  "What's the baggage allowance for United Airlines economy?",
  "Book a flight from New York to Miami",
];

export default function OpenRouterChatPage() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    setMessages,
    append,
  } = useOpenRouterChat({
    onError: (err) => console.error("Chat error:", err),
  });

  // Focus the input on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const sendMessage = (text: string) => {
    append({ role: "user", content: text });
  };

  const handleNewChat = () => {
    setMessages([]);
  };

  // Determine status for ChatInput component
  const status = isLoading ? "streaming" : "ready";

  return (
    <div className="flex flex-col w-full max-w-2xl pt-12 pb-24 mx-auto stretch">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Flight Booking Agent</h1>
        <p className="text-muted-foreground">Powered by OpenRouter (Direct)</p>
      </div>

      {/* Error display */}
      {error && (
        <div className="text-sm mb-4 p-4 rounded-lg border border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400">
          <div className="flex items-start gap-2">
            <span className="font-medium">Error:</span>
            <span className="flex-1">{error.message}</span>
          </div>
        </div>
      )}

      {messages.length === 0 && (
        <div className="mb-8 space-y-4">
          <div className="text-center">
            <h2 className="text-lg font-semibold mb-2">
              How can I help you today?
            </h2>
            <p className="text-muted-foreground text-sm">
              Try one of these suggestions or ask anything about flights
            </p>
          </div>
          <Suggestions>
            {SUGGESTIONS.map((suggestion) => (
              <Suggestion
                key={suggestion}
                suggestion={suggestion}
                onClick={(s) => sendMessage(s)}
              />
            ))}
          </Suggestions>
        </div>
      )}

      <Conversation className="mb-10">
        <ConversationContent>
          {messages.map((message, index) => {
            const isLastMessage = index === messages.length - 1;

            return (
              <div key={message.id}>
                <Message from={message.role as "user" | "assistant"}>
                  <MessageContent
                    className={
                      message.role === "assistant" ? "w-full" : undefined
                    }
                  >
                    {/* Render text content */}
                    {message.content && (
                      <Response>{message.content}</Response>
                    )}

                    {/* Render tool invocations */}
                    {message.toolInvocations?.map((toolInvocation) => {
                      const { toolCallId, toolName, args, state } = toolInvocation;
                      
                      // Map tool state to component state
                      const toolState = state === "result" ? "output-available" : "loading";

                      return (
                        <Tool
                          key={toolCallId}
                          className="hover:bg-secondary/25 transition-colors"
                        >
                          <ToolHeader
                            type={`tool-${toolName}` as any}
                            state={toolState}
                          />
                          <ToolContent>
                            {args && <ToolInput input={args} />}
                            <ToolOutput
                              output={
                                state === "result"
                                  ? renderToolOutput(toolName, toolInvocation.result)
                                  : undefined
                              }
                            />
                          </ToolContent>
                        </Tool>
                      );
                    })}

                    {/* Loading indicator for assistant */}
                    {message.role === "assistant" &&
                      isLastMessage &&
                      isLoading &&
                      !message.content && (
                        <Shimmer className="text-sm">
                          Processing your request...
                        </Shimmer>
                      )}
                  </MessageContent>
                </Message>
              </div>
            );
          })}

          {/* Loading indicator when waiting for response */}
          {isLoading &&
            messages.length > 0 &&
            messages[messages.length - 1].role === "user" && (
              <Message from="assistant">
                <MessageContent>
                  <Shimmer className="text-sm">
                    Processing your request...
                  </Shimmer>
                </MessageContent>
              </Message>
            )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm border-t p-4">
        <div className="max-w-2xl mx-auto flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleNewChat}
            className="shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <form onSubmit={handleSubmit} className="flex-1 flex gap-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              placeholder="Ask about flights..."
              className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e as any);
                }
              }}
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              Send
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

// Helper function to render tool outputs with proper formatting
function renderToolOutput(toolName: string, output: any) {
  if (!output) return null;

  // Check if this is an error output
  if (output?.error) {
    return (
      <div className="text-sm p-3 rounded-md bg-red-500/10 border border-red-500/30 text-red-400">
        <span className="font-medium">Error:</span> {output.error}
      </div>
    );
  }

  switch (toolName) {
    case "searchFlights": {
      const flights = output?.flights || [];
      return (
        <div className="p-3 space-y-3">
          <p className="text-sm font-medium">{output?.message}</p>
          {flights.map((flight: any) => (
            <div
              key={flight.flightNumber}
              className="p-3 bg-background/50 border rounded-md space-y-1 text-sm"
            >
              <div className="font-medium">
                {flight.airline} - {flight.flightNumber}
              </div>
              <div className="text-muted-foreground">
                {flight.from} → {flight.to}
              </div>
              <div className="text-muted-foreground">
                Departure: {new Date(flight.departure).toLocaleString()}
              </div>
              <div>
                Status:{" "}
                <span
                  className={
                    flight.status === "On Time"
                      ? "text-green-600"
                      : "text-orange-600"
                  }
                >
                  {flight.status}
                </span>
              </div>
              <div className="font-medium">${flight.price}</div>
            </div>
          ))}
        </div>
      );
    }

    case "checkFlightStatus": {
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium">Flight {output.flightNumber}</div>
          <div>
            Status:{" "}
            <span
              className={
                output.status?.includes("On Time")
                  ? "text-green-600"
                  : "text-orange-600"
              }
            >
              {output.status}
            </span>
          </div>
          <div className="text-muted-foreground">
            {output.from} → {output.to}
          </div>
          <div className="text-muted-foreground">Gate: {output.gate}</div>
        </div>
      );
    }

    case "getAirportInfo": {
      if (output?.error) {
        return (
          <div className="p-3 text-sm">
            <div className="text-red-500">{output.error}</div>
            <div className="text-muted-foreground">{output.suggestion}</div>
          </div>
        );
      }
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium">
            {output.name} ({output.code})
          </div>
          <div className="text-muted-foreground">{output.city}</div>
          <div className="text-muted-foreground">
            Timezone: {output.timezone}
          </div>
          <div className="text-muted-foreground">
            Terminals: {output.terminals}
          </div>
        </div>
      );
    }

    case "bookFlight": {
      if (!output.success) {
        return (
          <div className="p-3 text-sm text-red-500">{output.error}</div>
        );
      }
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium text-green-600">{output.message}</div>
          <div>Confirmation: {output.confirmationNumber}</div>
          <div>Passenger: {output.passengerName}</div>
          <div>Flight: {output.flightNumber}</div>
          <div>Seat: {output.seatNumber}</div>
        </div>
      );
    }

    case "checkBaggageAllowance": {
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium">
            {output.airline} - {output.class} Class
          </div>
          <div>Carry-on bags: {output.carryOnBags}</div>
          <div>Checked bags: {output.checkedBags}</div>
          <div>Max weight: {output.maxWeightPerBag}</div>
          <div className="text-muted-foreground">
            Oversize fee: {output.oversizeFee}
          </div>
        </div>
      );
    }

    default:
      return (
        <div className="p-3 text-sm">
          <pre className="whitespace-pre-wrap text-xs">
            {JSON.stringify(output, null, 2)}
          </pre>
        </div>
      );
  }
}
