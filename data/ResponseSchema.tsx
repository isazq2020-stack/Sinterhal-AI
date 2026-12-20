
import { Type } from "@google/genai";

export type ClarificationQuestion = {
  id: string;
  question: string;
  type: "single_select" | "multi_select" | "text";
  options: string[];
  allowCustom: boolean;
  customPlaceholder: string;
};

export const AgentConfigRespSchema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      enum: ["needs_clarification", "ready"],
    },

    clarificationQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },

          question: { type: Type.STRING },

          type: {
            type: Type.STRING,
            enum: ["single_select", "multi_select", "text"],
          },

          options: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
            },
          },

          allowCustom: {
            type: Type.BOOLEAN,
          },

          customPlaceholder: {
            type: Type.STRING,
          },
        },
        required: [
          "id",
          "question",
          "type",
          "options",
          "allowCustom",
          "customPlaceholder",
        ],
      },
    },

    config: {
      type: Type.OBJECT,
      description: "A structured draft when clarification is needed and a complete agent configuration when ready.",
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        goal: { type: Type.STRING },
        trigger: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ["manual", "scheduled", "event"] },
            details: { type: Type.STRING },
            time: { type: Type.STRING, description: "Local run time in 24-hour HH:mm format; used for scheduled triggers." },
            frequency: { type: Type.STRING, enum: ["hourly", "daily", "weekly", "monthly"] },
          },
          required: ["type", "details"],
        },
        skills: { type: Type.ARRAY, items: { type: Type.STRING } },
        requiredToolkits: {
          type: Type.ARRAY,
          description: "Composio integrations this agent needs to access for the requested task. Use only the canonical toolkit slugs listed in the enum; return an empty array when no external account integration is needed.",
          items: {
            type: Type.STRING,
            enum: [
              "github",
              "reddit",
              "notion",
              "googlesheets",
              "gmail",
              "slack",
              "googlecalendar",
              "googledocs",
            ],
          },
        },
        tools: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                enum: ["google_search", "serp_search", "browserbase", "gmail", "slack", "google_calendar", "notion"],
              },
              purpose: { type: Type.STRING },
            },
            required: ["name", "purpose"],
          },
        },
        steps: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              instruction: { type: Type.STRING },
              tool: {
                type: Type.STRING,
                enum: ["none", "google_search", "serp_search", "browserbase", "gmail", "slack", "google_calendar", "notion"],
              },
              requiresApproval: { type: Type.BOOLEAN },
            },
            required: ["id", "instruction", "tool", "requiresApproval"],
          },
        },
        output: {
          type: Type.OBJECT,
          properties: {
            destination: { type: Type.STRING },
            format: { type: Type.STRING },
          },
          required: ["destination", "format"],
        },
      },
      required: ["name", "description", "goal", "trigger", "skills", "requiredToolkits", "tools", "steps", "output"],
    },
  },

  required: ["status", "clarificationQuestions", "config"],
};

type GeminiSchemaNode = {
  type?: string;
  description?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, GeminiSchemaNode>;
  items?: GeminiSchemaNode;
};

const GEMINI_TO_JSON_SCHEMA_TYPE: Record<string, string> = {
  OBJECT: "object",
  ARRAY: "array",
  STRING: "string",
  BOOLEAN: "boolean",
  NUMBER: "number",
  INTEGER: "integer",
};

/** Converts the Gemini response schema into standard JSON Schema for OpenAI-compatible providers. */
function toStandardJsonSchema(node: GeminiSchemaNode): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (node.type) out.type = GEMINI_TO_JSON_SCHEMA_TYPE[node.type] ?? node.type.toLowerCase();
  if (node.description) out.description = node.description;
  if (Array.isArray(node.enum)) out.enum = node.enum;
  if (Array.isArray(node.required)) out.required = node.required;
  if (node.properties) {
    out.properties = Object.fromEntries(
      Object.entries(node.properties).map(([key, value]) => [key, toStandardJsonSchema(value)]),
    );
  }
  if (node.items) out.items = toStandardJsonSchema(node.items);
  return out;
}

export const AgentConfigJsonSchema = toStandardJsonSchema(
  AgentConfigRespSchema as unknown as GeminiSchemaNode,
);
