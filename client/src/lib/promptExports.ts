import { toast } from "sonner";
import { formatPromptExport, type PromptExportFormat } from "@/lib/promptTools";

export type AssistantTarget = "chatgpt" | "gemini" | "claude";

export const getAssistantLaunchUrl = (target: AssistantTarget, prompt: string) => {
  const encoded = encodeURIComponent(prompt);
  if (target === "chatgpt") return `https://chatgpt.com/?q=${encoded}`;
  if (target === "gemini") return `https://gemini.google.com/app?prompt=${encoded}`;
  return `https://claude.ai/new?q=${encoded}`;
};

export const downloadPrompt = (prompt: string, format: PromptExportFormat) => {
  const exported = formatPromptExport(prompt, format);
  const blob = new Blob([exported.content], { type: exported.mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `promptforge-prompt.${exported.extension}`;
  anchor.click();
  URL.revokeObjectURL(url);
  toast.success(`Exported ${format.toUpperCase()}`, { description: "Your prompt file is ready." });
};
