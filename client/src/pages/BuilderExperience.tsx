import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowDownToLine, ArrowRight, Check, CheckCircle2, ChevronDown, Code2, Copy, ExternalLink, Image as ImageIcon, Megaphone, MessageCircle, PenLine, Save, Search, ShieldCheck, Sparkles, Target, Video, WandSparkles, Wrench, BookOpen, BriefcaseBusiness, Users, UserCog, Scale, House, ShoppingCart, Landmark } from "lucide-react";
import { toast } from "sonner";
import { useSupabaseAuth } from "@/contexts/SupabaseAuthContext";
import { trpc } from "@/lib/trpc";
import { trackProductEvent } from "@/lib/productAnalytics";
import { copyText } from "@/lib/copyText";
import { extractPromptVariables, formatPromptExport, getBriefCompleteness, optimizePromptForPlatform, refinePrompt, replacePromptVariables, type OptimizationTarget, type RefineAction } from "@/lib/promptTools";
import { bankingChannels, bankingGoals, bankingUseCases, newCategorySafetyNotes, platformOptions, projectTypesByCategory } from "@/lib/builderOptions";
import { builderIllustrationAssets } from "@/lib/builderAssets";
import { getAssistantLaunchUrl, type AssistantTarget } from "@/lib/promptExports";
import { displayCategoryName } from "@/lib/categoryTaxonomy";
import { getHeroAssetStyle } from "@/lib/heroAssets";

const LIBRARY_BUILDER_TRANSFER_KEY = "promptforge-library-transfer";

type BuilderCategory = { name: string; icon: typeof Megaphone; blurb: string };
const categories: BuilderCategory[] = [
  { name: "Social Media", icon: Megaphone, blurb: "Posts, threads & campaigns" },
  { name: "Writing & Content", icon: PenLine, blurb: "Articles, scripts & stories" },
  { name: "Marketing", icon: WandSparkles, blurb: "Copy that moves people" },
  { name: "Code & Development", icon: Code2, blurb: "Ship clearer software" },
  { name: "Image Generation", icon: ImageIcon, blurb: "Visuals with intention" },
  { name: "Video Generation", icon: Video, blurb: "Scenes, scripts & shorts" },
  { name: "Business & Strategy", icon: BriefcaseBusiness, blurb: "Decisions with direction" },
  { name: "Customer Service", icon: MessageCircle, blurb: "Replies that build trust" },
  { name: "Sales & Copywriting", icon: Target, blurb: "Offers, pages & pitches" },
  { name: "SEO & Blogging", icon: Search, blurb: "Findable, useful content" },
  { name: "Automation & Workflows", icon: Wrench, blurb: "Systems that save time" },
  { name: "Freelancing & Clients", icon: Users, blurb: "Win and serve better" },
  { name: "Education & Learning", icon: BookOpen, blurb: "Explain, teach & learn" },
  { name: "Personal Productivity", icon: CheckCircle2, blurb: "Plan, focus & finish" },
  { name: "Personal Development & Productivity", icon: CheckCircle2, blurb: "Focus, habits & reflective systems" },
  { name: "Banking & Fintech Engagement", icon: Landmark, blurb: "Consent-first customer engagement" },
  { name: "Email Marketing & Sequences", icon: PenLine, blurb: "Campaigns, lifecycle & inbox conversion" },
  { name: "SEO & Content Optimization", icon: Search, blurb: "Search intent, briefs & discoverability" },
  { name: "Finance, Accounting & Admin", icon: BriefcaseBusiness, blurb: "Records, controls & operating routines" },
  { name: "HR / Recruitment & People Ops", icon: UserCog, blurb: "Hiring, onboarding & team systems" },
  { name: "Ecommerce & Product", icon: ShoppingCart, blurb: "Offers, catalogues & product growth" },
  { name: "WhatsApp / Messaging Business", icon: MessageCircle, blurb: "Permission-first business conversations" },
  { name: "Legal / Contracts & Compliance", icon: Scale, blurb: "Plain-language review support" },
  { name: "Real Estate", icon: House, blurb: "Listings, leads & property operations" },
  { name: "Agency / Client Management", icon: BriefcaseBusiness, blurb: "Scoping, communication & delivery" },
  { name: "Healthcare / Wellness", icon: CheckCircle2, blurb: "Safe education & service communication" },
];
const popularCategoryNames = ["Social Media", "Marketing", "Writing & Content", "Code & Development", "Image Generation", "Business & Strategy"];
const popularCategories = popularCategoryNames.map(name => categories.find(category => category.name === name)!).filter(Boolean);
const primaryGoals = ["Get a clear first draft", "Grow an audience", "Generate leads or sales", "Save time on repeat work", "Explain something simply", "Make a stronger decision", "Improve customer experience", "Create a consistent brand voice", "Turn an idea into a plan"];
const imageModels = ["ChatGPT (DALL·E / image tools)", "Gemini", "Grok", "Midjourney", "Stable Diffusion / Flux", "Generic / Other"];
const videoModels = ["HeyGen AI", "Kling AI", "Google Flow", "Grok", "Runway", "Pika", "Luma Dream Machine", "Generic / Other"];
export const BUILDER_EXAMPLES = [
  { title: "Write an Instagram launch post for my clothing brand.", category: "Social Media", projectType: "A launch post", brief: "Write an Instagram launch post for my clothing brand.", audience: "People interested in my clothing brand", platform: "Instagram", goal: "Introduce the brand and invite interest" },
  { title: "Create a cinematic product-image prompt.", category: "Image Generation", projectType: "A product image prompt", brief: "Create a cinematic product-image prompt.", audience: "People considering the product", platform: "Midjourney", goal: "Create a clear cinematic product image direction" },
  { title: "Plan a week of content for my business.", category: "Social Media", projectType: "A content calendar", brief: "Plan a week of content for my business.", audience: "Customers and followers of my business", platform: "Instagram", goal: "Create a practical seven-day content schedule" },
] as const;

const libraryCategoryBuilderAliases: Record<string, string> = {
  SMM: "Social Media",
  "VA Tasks": "Freelancing & Clients",
  "Automation Logic": "Automation & Workflows",
  SEO: "SEO & Blogging",
  "Email Marketing": "Email Marketing & Sequences",
  "Content Strategy": "SEO & Blogging",
  "Video & Shorts": "Video Generation",
  "Blogging & Articles": "SEO & Blogging",
  "Branding & Identity": "Marketing",
  "Ads & Paid Media": "Marketing",
  "ChatGPT Productivity": "Personal Productivity",
  "Personal Development": "Personal Productivity",
  "Finance & Admin": "Finance, Accounting & Admin",
  "Nigeria Business Growth & WhatsApp": "Business & Strategy",
  "SEO & Content Optimization": "SEO & Blogging",
  "Personal Development & Productivity": "Personal Productivity",
};

export const hasSubstantialUserWork = (values: readonly string[]) => values.some(value => value.trim().length >= 24);

export function mapLibraryCategoryToBuilder(category: string) {
  const normalized = category.trim();
  const mapped = libraryCategoryBuilderAliases[normalized];
  if (mapped) return mapped;
  const exact = categories.find(item => item.name.toLowerCase() === normalized.toLowerCase());
  if (exact) return exact.name;
  if (/email/i.test(category)) return "Email Marketing & Sequences";
  if (/banking|fintech/i.test(category)) return "Banking & Fintech Engagement";
  if (/nigeria business growth/i.test(category)) return "Business & Strategy";
  if (/social|smm/i.test(category)) return "Social Media";
  if (/whatsapp|messaging/i.test(category)) return "WhatsApp / Messaging Business";
  if (/seo|blog|content|writing|article/i.test(category)) return "SEO & Blogging";
  if (/image|visual/i.test(category)) return "Image Generation";
  if (/video|shorts/i.test(category)) return "Video Generation";
  if (/customer service|support/i.test(category)) return "Customer Service";
  if (/finance|accounting|admin/i.test(category)) return "Finance, Accounting & Admin";
  if (/sales|copy/i.test(category)) return "Sales & Copywriting";
  if (/ecommerce|product/i.test(category)) return "Ecommerce & Product";
  if (/code|development|automation|workflow/i.test(category)) return "Automation & Workflows";
  if (/hr|recruitment|people/i.test(category)) return "HR / Recruitment & People Ops";
  if (/legal|contract|compliance/i.test(category)) return "Legal / Contracts & Compliance";
  if (/real estate|property/i.test(category)) return "Real Estate";
  if (/freelanc|agency|client/i.test(category)) return "Freelancing & Clients";
  if (/education|learning/i.test(category)) return "Education & Learning";
  if (/personal development|productivity/i.test(category)) return "Personal Productivity";
  return "Business & Strategy";
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="field"><span>{label}</span><div className="select-wrap"><select value={value} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></div></label>;
}

export default function BuilderExperience() {
  const [category, setCategory] = useState("Social Media");
  const [categoryQuery, setCategoryQuery] = useState("");
  const [projectType, setProjectType] = useState(projectTypesByCategory["Social Media"][0]);
  const [brief, setBrief] = useState("");
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState(platformOptions["Social Media"]?.[0] ?? "General format");
  const [goal, setGoal] = useState("");
  const [tone, setTone] = useState("Confident and useful");
  const [length, setLength] = useState("Concise and skimmable");
  const [constraints, setConstraints] = useState("");
  const [references, setReferences] = useState("");
  const [model, setModel] = useState("ChatGPT");
  const [bankingUseCase, setBankingUseCase] = useState<string>(bankingUseCases[0]);
  const [bankingGoal, setBankingGoal] = useState<string>(bankingGoals[0]);
  const [bankingChannel, setBankingChannel] = useState<string>(bankingChannels[0]);
  const [refineAction, setRefineAction] = useState<RefineAction | "none">("none");
  const [optimizationTarget, setOptimizationTarget] = useState<OptimizationTarget | "none">("none");
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [mobileTab, setMobileTab] = useState<"brief" | "preview">("brief");
  const [copied, setCopied] = useState(false);
  const { user } = useSupabaseAuth();
  const savePrompt = trpc.prompts.create.useMutation({ onSuccess: () => { localStorage.removeItem("promptforge-pending-save"); toast.success("Saved to your personal library"); } });
  useEffect(() => {
    if (!user) return;
    const pending = localStorage.getItem("promptforge-pending-save");
    if (!pending) return;
    try { savePrompt.mutate(JSON.parse(pending)); } catch { localStorage.removeItem("promptforge-pending-save"); }
  }, [user]);
  useEffect(() => {
    const raw = localStorage.getItem(LIBRARY_BUILDER_TRANSFER_KEY);
    if (!raw) return;
    try {
      const transfer = JSON.parse(raw) as { title?: string; category?: string; promptBody?: string };
      if (!transfer.promptBody) return;
      const nextCategory = mapLibraryCategoryToBuilder(transfer.category ?? "");
      setCategory(nextCategory);
      setProjectType(transfer.title?.trim() || projectTypesByCategory[nextCategory]?.[0] || "A focused brief");
      setBrief(transfer.promptBody);
      localStorage.removeItem(LIBRARY_BUILDER_TRANSFER_KEY);
      toast.success("Template loaded into the Builder", { description: "Edit the brief, audience, and outcome before using it." });
    } catch { localStorage.removeItem(LIBRARY_BUILDER_TRANSFER_KEY); }
  }, []);

  const isRegulated = category === "Banking & Fintech Engagement";
  const categorySafetyNote = newCategorySafetyNotes[category];
  const availableProjectTypes = projectTypesByCategory[category] ?? projectTypesByCategory["Social Media"];
  const targetOptions = category === "Image Generation" ? imageModels : category === "Video Generation" ? videoModels : platformOptions[category] ?? ["General format"];
  const prompt = useMemo(() => {
    const taskBrief = brief.trim() || "No specific subject or brief supplied yet. Ask for the missing context before drafting.";
    const media = category === "Image Generation" ? `\nMODEL / TARGET AI TOOL: ${model}\nVISUAL DIRECTION\nDefine subject, composition, lighting, materials, mood, and exclusions.\n` : category === "Video Generation" ? `\nMODEL / TARGET AI TOOL: ${model}\nVIDEO DIRECTION\nInclude a hook, scene beats, camera movement, sound, and a clear closing action.\n` : "";
    const regulated = isRegulated ? `\nREGULATED ENGAGEMENT CONTEXT\nSpecific use-case: ${bankingUseCase}.\nCampaign goal: ${bankingGoal}.\nChannel mix: ${bankingChannel}.\nRequire documented consent, minimize personal data, mask identifiers, never request full card/PIN/PAN details, include opt-out and HELP handling, and provide human hand-off.\n` : "";
    return `ROLE\nYou are a senior ${category.toLowerCase()} strategist and editor.\n\nTASK\nCreate ${projectType.toLowerCase()} based on this brief:\n${taskBrief}\n\nAUDIENCE\n${audience.trim() || "Not specified. Do not invent audience facts; ask one focused question if it materially changes the result."}\n\nPLATFORM / FORMAT\n${isRegulated ? bankingChannel : platform}\n\nTONE / VOICE\n${tone}\n\nPRIMARY GOAL\n${isRegulated ? bankingGoal : goal.trim() || "Not specified. Keep the response useful without inventing a business objective."}\n\nLENGTH / STRUCTURE\n${length}\n${regulated}${categorySafetyNote ? `\nSAFETY NOTE\n${categorySafetyNote}\n` : ""}${media}\nDELIVERABLES\n1. Provide one ready-to-use draft or structured output.\n2. Add a concise rationale and, where useful, one variation.\n3. Use specific language and avoid generic filler.\n\nCONSTRAINTS\n${constraints.trim() || "Do not invent facts, proof, prices, timelines, or claims. State material assumptions and flag details that need confirmation."}\n\nEXAMPLES / REFERENCE STYLE\n${references.trim() || "No reference supplied; use clear, practical language suited to the selected audience and format."}\nAsk one focused question only if essential context is missing.`;
  }, [category, projectType, brief, audience, platform, tone, goal, length, constraints, references, isRegulated, categorySafetyNote, bankingUseCase, bankingGoal, bankingChannel, model]);
  const transformedPrompt = useMemo(() => optimizePromptForPlatform(refinePrompt(prompt, refineAction), optimizationTarget), [prompt, refineAction, optimizationTarget]);
  const outputPrompt = useMemo(() => replacePromptVariables(transformedPrompt, variableValues), [transformedPrompt, variableValues]);
  const variables = useMemo(() => extractPromptVariables(transformedPrompt), [transformedPrompt]);
  const completeness = useMemo(() => getBriefCompleteness({ brief, audience, goal: isRegulated ? bankingGoal : goal, constraints }), [brief, audience, goal, constraints, isRegulated, bankingGoal]);

  const changeCategory = (nextCategory: string) => {
    setCategory(nextCategory);
    setProjectType(projectTypesByCategory[nextCategory]?.[0] ?? "A focused brief");
    setPlatform(platformOptions[nextCategory]?.[0] ?? "General format");
    if (nextCategory === "Image Generation") setModel(imageModels[0]);
    if (nextCategory === "Video Generation") setModel(videoModels[0]);
    setCategoryQuery("");
  };
  const selectExample = (example: typeof BUILDER_EXAMPLES[number]) => {
    const hasWork = hasSubstantialUserWork([brief, audience, goal, constraints, references]);
    if (hasWork && !window.confirm("Replace your current brief and key fields with this example?")) return;
    const matchingCategory = categories.find(item => item.name === example.category)?.name ?? "Social Media";
    setCategory(matchingCategory);
    setProjectType(example.projectType ?? projectTypesByCategory[matchingCategory]?.[0] ?? "A focused brief");
    setBrief(example.brief);
    setAudience(example.audience);
    setPlatform(example.platform);
    if (matchingCategory === "Image Generation") setModel("Midjourney");
    if (matchingCategory === "Video Generation") setModel(videoModels[0]);
    setGoal(example.goal);
    setConstraints("");
    setReferences("");
    setCategoryQuery("");
    setMobileTab("brief");
  };
  const copy = async () => {
    const result = await copyText(outputPrompt);
    if (result === "copied") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      trackProductEvent("prompt_copy", { category, source: "builder" });
    } else toast.error("Copy unavailable", { description: "Your browser blocked clipboard access. Select and copy the prompt from Preview." });
  };
  const openAssistant = async (target: AssistantTarget) => {
    const popup = window.open(getAssistantLaunchUrl(target, outputPrompt), "_blank");
    if (popup) popup.opener = null;
    const result = await copyText(outputPrompt);
    toast.success("Prompt ready for another AI tool", { description: `${result === "copied" ? "The prompt was copied." : "Copy was blocked; copy it from Preview."} Continue in the separate service${popup ? " and paste if needed" : "; if no tab opened, allow pop-ups"}.` });
  };
  const exportPrompt = (format: "md" | "txt" | "json" | "notion") => {
    const exported = formatPromptExport(outputPrompt, format, brief.trim().slice(0, 90) || projectType);
    const blob = new Blob([exported.content], { type: exported.mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `promptforge-prompt.${exported.extension}`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${format.toUpperCase()}`, { description: "Your prompt file is ready." });
  };
  const save = () => {
    const payload = { title: brief.trim().slice(0, 120) || projectType || "Untitled prompt", category, content: outputPrompt };
    if (!user) {
      localStorage.setItem("promptforge-pending-save", JSON.stringify(payload));
      toast.info("Sign in to save", { description: "Your prompt is held here and will be saved after you sign in." });
      return;
    }
    savePrompt.mutate(payload);
  };
  const reset = () => {
    changeCategory("Social Media");
    setBrief(""); setAudience(""); setGoal(""); setTone("Confident and useful"); setLength("Concise and skimmable"); setConstraints(""); setReferences(""); setOptimizationTarget("none"); setRefineAction("none"); setVariableValues({});
    toast.info("Brief cleared", { description: "Your category is back to Social Media." });
  };

  return <main className="builder-page builder-experience">
    <section className="builder-hero" style={getHeroAssetStyle() as CSSProperties} aria-labelledby="builder-title"><div className="eyebrow"><span className="pulse"/> PROMPT WORKSHOP</div><h1 id="builder-title">Better AI results start with <em>a clearer prompt.</em></h1><p>Describe your task, customize the details, and copy a structured prompt into your preferred AI tool.</p></section>
      <div className="builder-mobile-tabs" role="group" aria-label="Builder workspace tabs">
        <button id="builder-tab-brief" type="button" aria-pressed={mobileTab === "brief"} aria-controls="builder-panel-brief" onClick={() => setMobileTab("brief")}>Brief</button>
        <button id="builder-tab-preview" type="button" aria-pressed={mobileTab === "preview"} aria-controls="builder-panel-preview" onClick={() => setMobileTab("preview")}>Preview</button>
    </div>
    <section className="workbench builder-workbench" aria-label="Prompt Builder workspace">
      <div className={`materials builder-materials${mobileTab === "brief" ? " mobile-panel-active" : " mobile-panel-hidden"}`} id="builder-panel-brief">
        <div className="builder-section-heading"><div><div className="section-kicker">01 / YOUR BRIEF</div><h2>Start with the real task.</h2><p>Give the model the subject, context, and change you want it to make.</p></div><span>Editable throughout</span></div>
        <label className="field main-brief-field"><span>What do you want to create?</span><textarea value={brief} onChange={event => setBrief(event.target.value)} placeholder="Example: Write a launch post for my clothing brand that introduces the new collection." rows={5} aria-describedby="brief-help"/><small id="brief-help">Describe your task, product, idea, or desired result.</small></label>
        <section className="example-briefs" aria-labelledby="examples-heading"><div className="mini-section-heading"><strong id="examples-heading">Start from an example</strong><span>Loads editable fields</span></div><div className="example-brief-grid">{BUILDER_EXAMPLES.map(example => <button key={example.title} type="button" onClick={() => selectExample(example)}><span>{example.title}</span><ArrowRight size={14}/></button>)}</div></section>
        <section className="builder-category-section" aria-labelledby="category-heading"><div className="mini-section-heading"><div><strong id="category-heading">Choose a category</strong><span className="selected-category">Selected: {displayCategoryName(category)}</span></div><span>All {categories.length} categories available</span></div><div className="category-grid builder-popular-grid">{popularCategories.map(item => <button type="button" key={item.name} aria-pressed={category === item.name} className={category === item.name ? "category selected" : "category"} onClick={() => changeCategory(item.name)}><item.icon size={18}/><span>{displayCategoryName(item.name)}</span><small>{item.blurb}</small></button>)}</div><label className="field category-search-field"><span>Search all categories</span><input type="search" list="promptforge-builder-categories" value={categoryQuery} onChange={event => { const value = event.target.value; setCategoryQuery(value); const normalized = value.trim().toLowerCase(); const match = categories.find(item => item.name.toLowerCase() === normalized || displayCategoryName(item.name).toLowerCase() === normalized); if (match) changeCategory(match.name); }} placeholder="Type a category, e.g. Email Marketing" autoComplete="off"/><datalist id="promptforge-builder-categories">{categories.map(item => <option key={item.name} value={item.name}/>)}</datalist></label></section>
        <section className="builder-essential-fields" aria-labelledby="essential-fields-heading"><div className="mini-section-heading"><strong id="essential-fields-heading">Add the essentials</strong><span>These details shape the output</span></div>
          <div className="fields-grid"><SelectField label="Deliverable or project type" value={projectType} onChange={setProjectType} options={availableProjectTypes}/>
            {isRegulated && <><SelectField label="Banking use case" value={bankingUseCase} onChange={setBankingUseCase} options={[...bankingUseCases]}/><SelectField label="Intended outcome" value={bankingGoal} onChange={setBankingGoal} options={[...bankingGoals]}/><SelectField label="Platform / channel mix" value={bankingChannel} onChange={setBankingChannel} options={[...bankingChannels]}/></>}
            <label className="field"><span>Who is it for?</span><input value={audience} onChange={event => setAudience(event.target.value)} placeholder="e.g. first-time customers comparing options"/></label>
            {!isRegulated && <><SelectField label={category === "Image Generation" || category === "Video Generation" ? "Target AI tool" : "Platform / format"} value={category === "Image Generation" || category === "Video Generation" ? model : platform} onChange={category === "Image Generation" || category === "Video Generation" ? setModel : setPlatform} options={targetOptions}/><label className="field"><span>What should it help achieve?</span><select value={goal} onChange={event => setGoal(event.target.value)}><option value="">Choose an intended outcome</option>{primaryGoals.map(item => <option key={item}>{item}</option>)}</select></label></>}
          </div>
          {(isRegulated || categorySafetyNote) && <div className="compliance-note" role="note"><ShieldCheck size={17}/><div><strong>{isRegulated ? "Compliance-first mode" : "Category safety note"}</strong><span>{isRegulated ? "Consent, privacy minimization, opt-out language, secure hand-off, and human escalation are built into this brief." : categorySafetyNote}</span></div></div>}
        </section>
        <details className="advanced-fields"><summary><span>Advanced details</span><span>Tone, length, constraints & references</span></summary><div className="fields-grid"><SelectField label="Tone / voice" value={tone} onChange={setTone} options={isRegulated ? ["Professional and reassuring", "Clear and educational", "Warm and human", "Concise and action-oriented"] : ["Confident and useful", "Warm and conversational", "Bold and punchy", "Clear and educational", "Playful"]}/><SelectField label="Length / structure" value={length} onChange={setLength} options={["Concise and skimmable", "Detailed step-by-step", "Short-form social format", "Long-form structured brief"]}/><label className="field advanced-wide"><span>Important constraints</span><textarea value={constraints} onChange={event => setConstraints(event.target.value)} placeholder="Facts to verify, required disclosures, exclusions, privacy or approval rules…" rows={3}/></label><label className="field advanced-wide"><span>Examples or reference style</span><textarea value={references} onChange={event => setReferences(event.target.value)} placeholder="Paste an approved example, reference, or style cue…" rows={3}/></label></div></details>
      </div>
      <aside className={`output-panel builder-output-panel${mobileTab === "preview" ? " mobile-panel-active" : " mobile-panel-hidden"}`} id="builder-panel-preview"><div className="output-head"><div><div className="section-kicker">LIVE PREVIEW</div><h2>Your prompt</h2></div><span className="status"><span className="status-dot"/> Updates as you type</span></div><div className="prompt-card builder-prompt-card"><pre>{outputPrompt}</pre></div>
        <section className="prompt-completeness" aria-labelledby="completeness-heading"><div className="completeness-heading"><strong id="completeness-heading">Brief completeness</strong><span>Helpful checks, not a quality score</span></div><ul>{completeness.checks.map(check => <li key={check.id} className={check.complete ? "complete" : "incomplete"}><span aria-hidden="true">{check.complete ? <Check size={13}/> : <span className="check-empty"/>}</span><div><strong>{check.label}</strong>{!check.complete && <small>{check.suggestion}</small>}</div></li>)}</ul></section>
        <div className="preview-controls"><label className="field"><span>Target AI tool</span><div className="select-wrap"><select value={optimizationTarget} onChange={event => setOptimizationTarget(event.target.value as OptimizationTarget | "none")}><option value="none">General output</option>{["ChatGPT", "Claude", "Gemini", "Grok", "Midjourney", "Flux"].map(target => <option key={target}>{target}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></div></label><p>Open in another service; you may need to paste the copied prompt.</p></div>
        {variables.length > 0 && <div className="variable-strip"><strong>Fill prompt variables</strong><div className="variable-fields">{variables.map(variable => <input key={variable} value={variableValues[variable] ?? ""} onChange={event => setVariableValues(current => ({ ...current, [variable]: event.target.value }))} placeholder={variable} aria-label={`Fill ${variable}`}/>)}</div></div>}
        <div className="builder-primary-actions"><button className="copy-primary" type="button" onClick={() => void copy()}><Copy size={16}/>{copied ? "Prompt copied" : "Copy prompt"}</button><button className="save-secondary" type="button" onClick={save} disabled={savePrompt.isPending}><Save size={15}/>{savePrompt.isPending ? "Saving…" : "Save"}</button></div>
        <div className="builder-secondary-actions"><details className="action-menu"><summary><ExternalLink size={14}/> Open in… <ChevronDown size={14}/></summary><div className="action-menu-panel"><button type="button" onClick={() => void openAssistant("chatgpt")}>ChatGPT <ExternalLink size={13}/></button><button type="button" onClick={() => void openAssistant("gemini")}>Gemini <ExternalLink size={13}/></button><button type="button" onClick={() => void openAssistant("claude")}>Claude <ExternalLink size={13}/></button></div></details><details className="action-menu"><summary><ArrowDownToLine size={14}/> Export <ChevronDown size={14}/></summary><div className="action-menu-panel"><button type="button" onClick={() => exportPrompt("md")}>Markdown</button><button type="button" onClick={() => exportPrompt("txt")}>Plain text</button><button type="button" onClick={() => exportPrompt("json")}>JSON</button><button type="button" onClick={() => exportPrompt("notion")}>Notion-ready Markdown</button></div></details><details className="action-menu"><summary><Sparkles size={14}/> Refine & reset <ChevronDown size={14}/></summary><div className="action-menu-panel action-refine-panel"><label className="field"><span>Refinement</span><select value={refineAction} onChange={event => setRefineAction(event.target.value as RefineAction | "none")}><option value="none">No refinement</option><option value="shorter">Make shorter</option><option value="formal">More formal</option><option value="creative">More creative</option><option value="examples">Add examples</option><option value="simplify">Simplify</option><option value="constraints">Strengthen constraints</option></select></label><button type="button" onClick={reset}>Clear this brief <ArrowRight size={13}/></button></div></details></div>
        <p className="output-tip" role="status" aria-live="polite" aria-atomic="true"><Check size={15}/>{copied ? "Prompt copied" : " Copy and exports use this exact preview."}</p>
      </aside>
    </section>
    <section className="builder-callout"><div className="callout-copy"><div className="eyebrow">THE PROMPTFORGE METHOD</div><h2>Clear briefs.<br/><em>Better direction.</em></h2><p>Give your idea a role, audience, format, tone, and finish line—then leave with a useful first draft.</p><a href="/library" className="text-link">Browse the prompt library <ArrowRight size={16}/></a></div><picture><source media="(max-width: 720px)" srcSet={builderIllustrationAssets.mobile}/><img src={builderIllustrationAssets.desktop} alt="Abstract prompt-building workbench" width={1440} height={960} loading="lazy" decoding="async" fetchPriority="low"/></picture></section>
  </main>;
}
