"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, Ref } from "react";
import axios from "axios";
import {
  Bot,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import type { CreatedAgentType } from "./CreateAgent";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: Date;
};

type AgentChatModalProps = {
  agent: CreatedAgentType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type ChatMessageBubbleProps = {
  message: ChatMessage;
  agentName: string;
  agentImage: string;
};

const starterPrompts = [
  "What can you help me with?",
  "Summarize your objective and instructions.",
  "Give me a suggested first task.",
];

function createWelcomeMessage(agentName: string): ChatMessage {
  return {
    id: `welcome-${agentName}`,
    role: "assistant",
    content: `Hi! I'm ${agentName}. What would you like me to help you with?`,
    createdAt: new Date(0),
  };
}

function formatMessageTime(date: Date): string {
  if (date.getTime() === 0) return "Ready to chat";

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getAgentInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "A";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function ChatAvatar({
  role,
  agentName,
  agentImage,
}: {
  role: ChatRole;
  agentName: string;
  agentImage: string;
}) {
  if (role === "user") {
    return (
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-700 text-white"
        aria-label="You"
      >
        <UserRound className="size-4" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background text-violet-700">
      {agentImage ? (
        <img
          src={agentImage}
          alt={`${agentName} avatar`}
          className="size-full object-cover"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/icon.png";
          }}
        />
      ) : (
        <span className="text-xs font-semibold" aria-hidden="true">
          {getAgentInitials(agentName)}
        </span>
      )}
    </span>
  );
}

function ChatMessageBubble({
  message,
  agentName,
  agentImage,
}: ChatMessageBubbleProps) {
  const isUserMessage = message.role === "user";
  const displayName = isUserMessage ? "You" : agentName;

  return (
    <article
      className={`flex w-full items-start gap-3 ${isUserMessage ? "flex-row-reverse" : ""}`}
      aria-label={`${displayName} message`}
    >
      <ChatAvatar
        role={message.role}
        agentName={agentName}
        agentImage={agentImage}
      />

      <div
        className={`flex max-w-[85%] flex-col gap-1.5 ${isUserMessage ? "items-end" : "items-start"}`}
      >
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-medium text-foreground">{displayName}</span>
          <time
            className="text-[11px] text-muted-foreground"
            dateTime={message.createdAt.toISOString()}
          >
            {formatMessageTime(message.createdAt)}
          </time>
        </div>

        <div
          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
            isUserMessage
              ? "rounded-tr-md bg-violet-700 text-white"
              : "rounded-tl-md border bg-card text-card-foreground"
          }`}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>
      </div>
    </article>
  );
}

function TypingIndicator({ agentName }: { agentName: string }) {
  return (
    <div className="flex items-center gap-3" role="status" aria-live="polite">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-violet-700">
        <Bot className="size-4" aria-hidden="true" />
      </span>

      <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border bg-card px-4 py-3">
        <span className="text-xs text-muted-foreground">{agentName} is thinking</span>
        <span className="flex gap-1" aria-hidden="true">
          <span className="size-1.5 animate-pulse rounded-full bg-violet-600" />
          <span className="size-1.5 animate-pulse rounded-full bg-violet-600 [animation-delay:150ms]" />
          <span className="size-1.5 animate-pulse rounded-full bg-violet-600 [animation-delay:300ms]" />
        </span>
      </div>
    </div>
  );
}

function ChatWelcome({
  agentName,
  onPromptSelect,
}: {
  agentName: string;
  onPromptSelect: (prompt: string) => void;
}) {
  return (
    <div className="mx-auto flex min-h-[260px] max-w-lg flex-col items-center justify-center px-4 py-8 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
        <Sparkles className="size-7" aria-hidden="true" />
      </span>

      <h3 className="text-lg font-semibold">Chat with {agentName}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        Send a message to start a conversation. You can ask about this agent or
        give it a task to work on.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {starterPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPromptSelect(prompt)}
            className="rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-violet-400 hover:text-foreground"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageComposer({
  value,
  isAgentReplying,
  onChange,
  onSubmit,
  inputRef,
  onKeyDown,
  onStop,
}: {
  value: string;
  isAgentReplying: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  inputRef: Ref<HTMLTextAreaElement>;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onStop: () => void;
}) {
  const canSend = value.trim().length > 0 && !isAgentReplying;

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border bg-background p-3 shadow-sm">
      <label htmlFor="agent-chat-message" className="sr-only">
        Message {"agent"}
      </label>

      <Textarea
        id="agent-chat-message"
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Message your agent..."
        className="min-h-20 resize-none border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        maxLength={8000}
        disabled={isAgentReplying}
        aria-describedby="agent-chat-composer-help"
      />

      <div className="mt-2 flex items-center justify-between gap-3">
        <p id="agent-chat-composer-help" className="text-[11px] text-muted-foreground">
          Enter to send · Shift+Enter for a new line
        </p>

        {isAgentReplying ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStop}
            className="shrink-0"
          >
            <X className="size-4" />
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            size="sm"
            disabled={!canSend}
            className="shrink-0 bg-violet-700 text-white hover:bg-violet-800"
          >
            <Send className="size-4" />
            Send
          </Button>
        )}
      </div>
    </form>
  );
}

function makeMessage(role: ChatRole, content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: new Date(),
  };
}

export default function AgentChatModal({
  agent,
  open,
  onOpenChange,
}: AgentChatModalProps) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAgentReplying, setIsAgentReplying] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const historyController = new AbortController();
    setPrompt("");
    setNotice(null);
    setIsAgentReplying(false);
    setMessages([createWelcomeMessage(agent.name || "your agent")]);
    setIsLoadingHistory(true);

    void axios
      .get<{ messages: Array<{ id: string; role: ChatRole; content: string; createdAt: string }> }>(
        `/api/agent/${encodeURIComponent(agent.agentId)}/chat`,
        { signal: historyController.signal },
      )
      .then(({ data }) => {
        if (historyController.signal.aborted) return;
        const savedMessages = data.messages.map((message) => ({
          ...message,
          createdAt: new Date(message.createdAt),
        }));
        setMessages(savedMessages.length > 0 ? savedMessages : [createWelcomeMessage(agent.name || "your agent")]);
      })
      .catch((error: unknown) => {
        if (!historyController.signal.aborted) {
          const message = axios.isAxiosError(error)
            ? error.response?.data?.error ?? "Could not load this agent's chat history."
            : "Could not load this agent's chat history.";
          setNotice(String(message));
        }
      })
      .finally(() => {
        if (!historyController.signal.aborted) setIsLoadingHistory(false);
      });

    return () => {
      historyController.abort();
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    };
  }, [open, agent.agentId, agent.name]);

  useEffect(() => {
    if (!open) return;

    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, messages, isAgentReplying]);

  const focusComposer = () => {
    window.setTimeout(() => messageInputRef.current?.focus(), 50);
  };

  const selectStarterPrompt = (starterPrompt: string) => {
    setPrompt(starterPrompt);
    setNotice(null);
    focusComposer();
  };

  const stopReply = () => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    setIsAgentReplying(false);
    setNotice("The response was stopped.");
  };

  const clearConversation = async () => {
    if (isAgentReplying) return;

    setNotice(null);
    try {
      await axios.delete(`/api/agent/${encodeURIComponent(agent.agentId)}/chat`);
      setMessages([createWelcomeMessage(agent.name || "your agent")]);
      setPrompt("");
      focusComposer();
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.error ?? error.message
        : error instanceof Error ? error.message : "Could not clear this agent's chat history.";
      setNotice(String(message));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const message = prompt.trim();
    if (!message || isAgentReplying) return;

    setNotice(null);
    setMessages((currentMessages) => [...currentMessages, makeMessage("user", message)]);
    setPrompt("");
    setIsAgentReplying(true);
    const controller = new AbortController();
    requestControllerRef.current = controller;

    try {
      const result = await axios.post<{ finalOutput: string }>(
        "/api/agent/run",
        { agentId: agent.agentId, input: message },
        { signal: controller.signal },
      );

      if (controller.signal.aborted) return;
      const assistantReply = result.data.finalOutput?.trim();
      if (!assistantReply) throw new Error("The agent returned an empty response.");

      setMessages((currentMessages) => [
        ...currentMessages,
        makeMessage("assistant", assistantReply),
      ]);
      toast.add({
        type: "success",
        title: `${agent.name || "Agent"} replied.`,
      });
    } catch (error: unknown) {
      if (!axios.isCancel(error) && !controller.signal.aborted) {
        const errorMessage = axios.isAxiosError(error)
          ? error.response?.data?.error ?? error.message
          : error instanceof Error ? error.message : "The agent could not complete this request.";
        setNotice(String(errorMessage));
      }
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
        setIsAgentReplying(false);
      }
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!isAgentReplying && prompt.trim()) {
        const form = event.currentTarget.form;
        form?.requestSubmit();
      }
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isAgentReplying) stopReply();
    onOpenChange(nextOpen);
  };

  const handlePromptChange = (value: string) => {
    setPrompt(value);
    if (notice) setNotice(null);
  };

  const agentName = agent.name || "AI Agent";
  const agentImage = agent.agentImage || "/icon.png";
  const visibleMessages = messages.filter((message) => message.content.trim().length > 0);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-slate-950/55 backdrop-blur-sm"
        className="flex h-[min(88dvh,820px)] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden border border-slate-200 bg-white p-0 shadow-2xl shadow-slate-950/25 sm:max-w-5xl"
      >
        <DialogHeader className="flex-row items-center justify-between gap-3 border-b bg-white px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <ChatAvatar
              role="assistant"
              agentName={agentName}
              agentImage={agentImage}
            />

            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-semibold">Chat with {agentName}</DialogTitle>
              <DialogDescription className="truncate">
                {agent.description || "Chat with your AI agent."}
              </DialogDescription>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={clearConversation}
              disabled={isAgentReplying || !messages.some((message) => !message.id.startsWith("welcome-"))}
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <RotateCcw className="size-4" />
            </Button>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close chat"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col bg-slate-50/40">
          <ScrollArea className="min-h-0 flex-1 px-5 py-5 sm:px-8">
            <div
              className="flex min-h-full flex-col gap-5"
              aria-live="polite"
              aria-relevant="additions text"
            >
              {isLoadingHistory ? (
                <p className="py-8 text-center text-sm text-muted-foreground" role="status">
                  Loading this agent&apos;s chat history…
                </p>
              ) : visibleMessages.length <= 1 ? (
                <>
                  {visibleMessages.map((message) => (
                    <ChatMessageBubble
                      key={message.id}
                      message={message}
                      agentName={agentName}
                      agentImage={agentImage}
                    />
                  ))}

                  <ChatWelcome
                    agentName={agentName}
                    onPromptSelect={selectStarterPrompt}
                  />
                </>
              ) : (
                visibleMessages.map((message) => (
                  <ChatMessageBubble
                    key={message.id}
                    message={message}
                    agentName={agentName}
                    agentImage={agentImage}
                  />
                ))
              )}

              {isAgentReplying && <TypingIndicator agentName={agentName} />}

              <div ref={messagesEndRef} aria-hidden="true" className="h-1 shrink-0" />
            </div>
          </ScrollArea>

          <div className="space-y-3 border-t bg-white p-4 sm:p-6">
            {notice && (
              <p
                role="status"
                className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
              >
                {notice}
              </p>
            )}

            <MessageComposer
              value={prompt}
              isAgentReplying={isAgentReplying}
              onChange={handlePromptChange}
              onSubmit={handleSubmit}
              inputRef={messageInputRef}
              onKeyDown={handleComposerKeyDown}
              onStop={stopReply}
            />

            <p className="text-center text-[11px] text-muted-foreground">
              This conversation is saved in this agent&apos;s chat history.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
