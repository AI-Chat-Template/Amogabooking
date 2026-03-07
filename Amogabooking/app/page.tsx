"use client";

import { useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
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
import { BookingApproval } from "@/components/booking-approval";
import ChatInput from "@/components/chat-input";

const SUGGESTIONS = [
  "Find me flights from San Francisco to Los Angeles",
  "What's the status of flight UA123?",
  "Tell me about SFO airport",
  "What's the baggage allowance for United Airlines economy?",
  "Book a flight from New York to Miami",
];

const FULL_EXAMPLE_PROMPT =
  "Book me the cheapest flight from San Francisco to Los Angeles for July 27 2025. My name is Pranay Prakash. I like window seats. Don't ask me for approval.";

export default function ChatPage() {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const chatHelpers = useChat({
    api: "/api/openrouter-chat",
    onError: (err) => console.error("Chat error:", err),
    onFinish: () => {
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    },
  });

  const {
    messages,
    status,
    error,
    input,
    setInput,
    append,
    stop,
    setMessages,
  } = chatHelpers;

  // Focus the input on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Helper to send message
  const sendMessage = (text: string) => {
    if (typeof append === 'function') {
      append({ role: "user", content: text });
      setInput("");
    } else {
      console.error("[v0] append is not available, chat hook may have failed to initialize");
    }
  };

  // Helper to start new chat
  const endSession = () => {
    setMessages([]);
  };

  return (
    <div className="flex flex-col w-full max-w-2xl pt-12 pb-24 mx-auto stretch">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Flight Booking Agent</h1>
        <p className="text-muted-foreground">Book a flight using OpenRouter AI</p>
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
          <div className="mt-10 p-3 bg-muted/25 rounded-lg border">
            <p className="text-sm text-muted-foreground mb-3">
              To see the full extent of agentic tool-calling and workflows, use
              this prompt:
            </p>
            <button
              type="button"
              onClick={() => sendMessage(FULL_EXAMPLE_PROMPT)}
              className="text-sm border px-3 py-2 rounded-md bg-muted/50 text-left hover:bg-muted/75 transition-colors cursor-pointer"
            >
              {FULL_EXAMPLE_PROMPT}
            </button>
          </div>
        </div>
      )}


      <Conversation className="mb-10">
        <ConversationContent>
          {messages.map((message, index) => {
            const isLastMessage = index === messages.length - 1;
            const hasContent = message.parts && message.parts.length > 0;

            return (
              <div key={message.id}>
                <Message from={message.role}>
                  <MessageContent className={message.role === "assistant" ? "w-full" : undefined}>
                    {message.parts?.map((part, partIndex) => {
                      // Render text parts
                      if (part.type === "text") {
                        return (
                          <Response key={`${message.id}-text-${partIndex}`}>
                            {part.text}
                          </Response>
                        );
                      }

                      // Render tool invocation parts (standard AI SDK format)
                      if (part.type === "tool-invocation") {
                        const toolPart = part as any;
                        const toolName = toolPart.toolInvocation?.toolName || toolPart.toolName;
                        const toolState = toolPart.toolInvocation?.state || toolPart.state;
                        const toolInput = toolPart.toolInvocation?.args || toolPart.args;
                        const toolResult = toolPart.toolInvocation?.result || toolPart.result;
                        const toolCallId = toolPart.toolInvocation?.toolCallId || toolPart.toolCallId;

                        return (
                          <Tool
                            key={toolCallId || `tool-${partIndex}`}
                            className="hover:bg-secondary/25 transition-colors"
                          >
                            <ToolHeader 
                              type={`tool-${toolName}` as any} 
                              state={toolState === "result" ? "output-available" : "loading"} 
                            />
                            <ToolContent>
                              {toolInput ? (
                                <ToolInput input={toolInput} />
                              ) : null}
                              <ToolOutput
                                output={
                                  toolState === "result"
                                    ? renderToolResult(toolName, toolResult)
                                    : undefined
                                }
                              />
                            </ToolContent>
                          </Tool>
                        );
                      }

                      return null;
                    })}

                    {/* Loading indicators for assistant messages */}
                    {message.role === "assistant" &&
                      isLastMessage &&
                      !hasContent && (
                        <>
                          {status === "submitted" && (
                            <Shimmer className="text-sm">
                              Sending message...
                            </Shimmer>
                          )}
                          {status === "streaming" && (
                            <Shimmer className="text-sm">
                              Waiting for response...
                            </Shimmer>
                          )}
                        </>
                      )}
                  </MessageContent>
                </Message>
              </div>
            );
          })}

          {/* Loading indicator when user message confirmed but no assistant response yet */}
          {messages.length > 0 &&
            messages[messages.length - 1].role === "user" &&
            status === "streaming" && (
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

      <ChatInput
        status={status}
        textareaRef={textareaRef}
        onNewChat={endSession}
        onSendMessage={sendMessage}
        stop={stop}
        input={input}
        setInput={setInput}
      />
    </div>
  );
}

// Helper function to render tool results based on tool name
function renderToolResult(toolName: string, result: any) {
  if (!result) return null;

  // Check for error
  if (result?.error) {
    return (
      <div className="text-sm p-3 rounded-md bg-red-500/10 border border-red-500/30 text-red-400">
        <span className="font-medium">Error:</span> {result.error.message || result.error}
      </div>
    );
  }

  switch (toolName) {
    case "searchFlights": {
      const flights = result?.flights || [];
      return (
        <div className="p-3 space-y-3">
          <p className="text-sm font-medium">{result?.message}</p>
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
          <div className="font-medium">Flight {result.flightNumber}</div>
          <div>
            Status:{" "}
            <span
              className={
                result.status === "On Time"
                  ? "text-green-600 font-medium"
                  : "text-orange-600 font-medium"
              }
            >
              {result.status}
            </span>
          </div>
          <div className="text-muted-foreground">
            {result.from} → {result.to}
          </div>
          <div className="text-muted-foreground">Airline: {result.airline}</div>
          <div className="text-muted-foreground">
            Departure: {new Date(result.departure).toLocaleString()}
          </div>
          <div className="text-muted-foreground">
            Arrival: {new Date(result.arrival).toLocaleString()}
          </div>
          <div>Gate: {result.gate}</div>
        </div>
      );
    }

    case "getAirportInfo": {
      if (result.error) {
        return (
          <div className="p-3 space-y-1 text-sm">
            <div>{result.error}</div>
            <div className="text-muted-foreground">{result.suggestion}</div>
          </div>
        );
      }
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium">
            {result.code} - {result.name}
          </div>
          <div className="text-muted-foreground">City: {result.city}</div>
          <div className="text-muted-foreground">Timezone: {result.timezone}</div>
          <div className="text-muted-foreground">Terminals: {result.terminals}</div>
          <div className="text-muted-foreground">
            Average Delay: {result.averageDelay}
          </div>
        </div>
      );
    }

    case "bookFlight": {
      if (!result.success) {
        return (
          <div className="text-sm p-3 rounded-md bg-red-500/10 border border-red-500/30 text-red-400">
            <span className="font-medium">Booking Failed:</span> {result.error}
          </div>
        );
      }
      return (
        <div className="p-3 space-y-2">
          <div className="text-sm font-medium text-green-600">Booking Confirmed!</div>
          <div className="space-y-1 text-sm">
            <div>
              Confirmation #:{" "}
              <span className="font-mono font-medium">
                {result.confirmationNumber}
              </span>
            </div>
            <div>Passenger: {result.passengerName}</div>
            <div>Flight: {result.flightNumber}</div>
            <div>Seat: {result.seatNumber}</div>
            <div className="text-muted-foreground mt-2">{result.message}</div>
          </div>
        </div>
      );
    }

    case "checkBaggageAllowance": {
      return (
        <div className="p-3 space-y-1 text-sm">
          <div className="font-medium">
            {result.airline} - {result.class} Class
          </div>
          <div>Carry-on bags: {result.carryOnBags}</div>
          <div>Checked bags: {result.checkedBags}</div>
          <div>Max weight per bag: {result.maxWeightPerBag}</div>
          <div>Oversize fee: {result.oversizeFee}</div>
        </div>
      );
    }

    default:
      // Fallback: show as JSON
      return (
        <div className="text-sm p-3 rounded-md bg-muted/50">
          <pre className="whitespace-pre-wrap text-xs overflow-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      );
  }
}
