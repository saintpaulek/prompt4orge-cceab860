/* Workshop Noir style: charcoal workbench surfaces, steel neutrals, ember-orange actions, and a split builder layout that makes the prompt feel forged in real time. */
/* Pricing and WhatsApp Business CTA publish marker. */
/* Builder preview and platform catalog publish marker: final propagation check. */
/* Favicon refresh marker: PromptForge emblem metadata. */
/* Site-wide professional upgrade propagation marker: 11946cef-refresh-2. */
import { lazy, Suspense, useState } from "react";
import type React from "react";
import { Link, useLocation } from "wouter";
import { Copy, RotateCcw, Save, Sparkles, ArrowRight, Check, LockKeyhole, Search, Menu, X, ChevronDown, Hammer, BookOpen, Mail, Info, UserRound, WandSparkles, Video, Image as ImageIcon, Code2, Megaphone, PenLine, BriefcaseBusiness, Star, Phone, MessageCircle, Send, CheckCircle2, Users, Target, Wrench, Lightbulb, ExternalLink, Landmark, Sun, Moon, Monitor, ShieldCheck, GraduationCap, HeartPulse, Building2, Scale, ShoppingCart, UserCog, House, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import BuilderExperience from "@/pages/BuilderExperience";
import { useSupabaseAuth } from "@/contexts/SupabaseAuthContext";
import { trpc } from "@/lib/trpc";
import { WHATSAPP_BUSINESS_URL, WHATSAPP_PRICING_URL, WHATSAPP_UNLOCK_MODAL_URL } from "@/lib/contactLinks";
import { useTheme } from "@/contexts/ThemeContext";
import { getMobileNavActiveItem, mobileNavTooltips } from "@/lib/mobileNavigation";
import { getFullAccessTooltip, hasFullAccess } from "@/lib/accessStatus";
import { getGoogleAvatarUrl } from "@/lib/googleAuth";
import { getMobileMenuAccessibility } from "@/lib/mobileAppExperience";

const AuthPage = lazy(() => import("@/pages/Auth"));
const AccountPage = lazy(() => import("@/pages/Account"));
const AdminUnlocksPage = lazy(() => import("@/pages/AdminUnlocks"));
const GuidePages = lazy(() => import("@/pages/GuidePages"));
const AuthorPage = lazy(() => import("@/pages/AuthorPage"));
const BlogPages = lazy(() => import("@/pages/BlogPages"));
const PromptLibrary = lazy(() => import("@/pages/PromptLibrary"));
const MobileNativeControls = lazy(() => import("@/components/MobileNativeControls"));
function MobileAppNavigation({ location, hasAccount, isUnlocked, onUnlock }: { location: string; hasAccount: boolean; isUnlocked: boolean; onUnlock: () => void }) {
  const activeItem = getMobileNavActiveItem(location);
  return <nav className="mobile-app-nav" aria-label="Primary app navigation">
    <Link href="/" className={`mobile-app-nav-item${activeItem === "forge" ? " active" : ""}`} aria-current={activeItem === "forge" ? "page" : undefined} data-tooltip={mobileNavTooltips.forge} aria-label="Forge: open the prompt builder"><Hammer size={18}/><span>Forge</span></Link>
    <Link href="/library" className={`mobile-app-nav-item${activeItem === "library" ? " active" : ""}`} aria-current={activeItem === "library" ? "page" : undefined} data-tooltip={mobileNavTooltips.library} aria-label="Library: browse ready-to-use prompts"><BookOpen size={18}/><span>Library</span></Link>
    {isUnlocked ? <Link href="/account" className="mobile-app-nav-item mobile-full-access-nav" data-tooltip="Your account has full access" aria-label="Full access: open account settings"><CheckCircle2 size={18}/><span>Full access</span></Link> : <button className={`mobile-app-nav-item mobile-unlock-nav${activeItem === "access" ? " active" : ""}`} onClick={onUnlock} type="button" data-tooltip={mobileNavTooltips.access} aria-label="Access: view lifetime access options"><LockKeyhole size={18}/><span>Access</span></button>}
    <Link href={hasAccount ? "/account" : "/auth"} className={`mobile-app-nav-item${activeItem === "account" ? " active" : ""}`} aria-current={activeItem === "account" ? "page" : undefined} data-tooltip={hasAccount ? mobileNavTooltips.account : "Sign in to PromptForge"} aria-label={hasAccount ? "Account: manage your account" : "Sign in: open account access"}><UserRound size={18}/><span>{hasAccount ? "Account" : "Sign in"}</span></Link>
  </nav>;
}

function Layout({ children, onUnlock }: { children: React.ReactNode; onUnlock: () => void }) {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [location] = useLocation();
  const { user, signOut } = useSupabaseAuth();
  const { themePreference, toggleTheme } = useTheme();
  const profile = trpc.profile.me.useQuery(undefined, { enabled: !!user, retry: false });
  const fullAccess = hasFullAccess(profile.data?.isUnlocked);
  const fullAccessTooltip = getFullAccessTooltip(profile.data?.unlockedAt);
  const avatarUrl = getGoogleAvatarUrl(user);
  const nav = [{ href: "/", label: "Builder" }, { href: "/library", label: "Library" }, { href: "/blog", label: "Blog" }, { href: "/pricing", label: "Pricing" }, { href: "/about", label: "About" }, { href: "/contact", label: "Contact" }];
  const mobileMenuAccessibility = getMobileMenuAccessibility(open);
  return <div className="app-shell">
    <header className="topbar">
      <Link href="/" className="brand" aria-label="PromptForge home"><span className="brand-wordmark" aria-hidden="true"><span>PROMPT</span><b>FORGE</b></span></Link>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={mobileMenuAccessibility.expanded} aria-controls={mobileMenuAccessibility.controls}>{open ? <X size={20}/> : <Menu size={20}/>}</button>
      <nav id={mobileMenuAccessibility.controls} className={open ? "nav open" : "nav"}>{nav.map(n => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`nav-link${location === n.href ? " active" : ""}`} aria-current={location === n.href ? "page" : undefined}>{n.label}</Link>)}<button className="theme-toggle" data-mode={themePreference} onClick={() => toggleTheme?.()} aria-label={`Theme: ${themePreference}. Switch theme mode`} title={`Theme: ${themePreference}. Click to switch`}>{themePreference === "dark" ? <Moon size={16}/> : themePreference === "light" ? <Sun size={16}/> : <Monitor size={16}/>}<span>{themePreference === "dark" ? "Night" : themePreference === "light" ? "Day" : "System"}</span></button>{fullAccess ? <Link href="/account" className="full-access-status" aria-label="Full access active: open account settings" aria-describedby="full-access-tooltip"><CheckCircle2 size={15}/> Full access<span className="full-access-tooltip" id="full-access-tooltip" role="tooltip">{fullAccessTooltip}</span></Link> : <button className="unlock-button" onClick={onUnlock}>Unlock full access <ArrowRight size={15}/></button>}{user ? <div className="account-wrap"><button className={`signin account-trigger${location === "/account" || location.startsWith("/admin/") ? " active" : ""}`} onClick={() => setAccountOpen(!accountOpen)}><span className="avatar">{avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer"/> : (user.user_metadata?.display_name || user.email || "P").slice(0,1).toUpperCase()}</span>{(user.user_metadata?.display_name || user.email || "Account").split(" ")[0]} <ChevronDown size={13}/></button>{accountOpen && <div className="account-menu"><div className={`account-status${fullAccess ? " unlocked" : ""}`}>{fullAccess ? "FULL ACCESS" : "FREE ACCOUNT"}</div><Link href="/library" onClick={() => setAccountOpen(false)}>My Library</Link><Link href="/account" onClick={() => setAccountOpen(false)}>Account settings</Link>{profile.data?.role === "admin" && <Link href="/admin/unlocks" onClick={() => setAccountOpen(false)}>Admin unlocks</Link>}<button onClick={() => { void signOut(); setAccountOpen(false); toast.success("Signed out"); }}><RotateCcw size={13}/> Sign out</button></div>}</div> : <Link href="/auth" className={`signin${location === "/auth" ? " active" : ""}`} aria-current={location === "/auth" ? "page" : undefined}><UserRound size={15}/> Sign in</Link>}</nav>
    </header>
    {children}
    <footer className="footer"><div className="footer-brand"><span className="footer-wordmark" aria-label="PromptForge"><span>PROMPT</span><b>FORGE</b></span><div><strong>PromptForge</strong><span>Production-ready prompts, without the blank page.</span></div></div><div className="footer-links"><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/library">Library</Link></div><small>© 2026 PromptForge.</small></footer>
    <Suspense fallback={null}><MobileNativeControls/></Suspense>
    <MobileAppNavigation location={location} hasAccount={!!user} isUnlocked={fullAccess} onUnlock={onUnlock}/>
  </div>;
}

function Builder() {
  return <BuilderExperience />;
}

export type { AssistantTarget } from "@/lib/promptExports";
export { getAssistantLaunchUrl, downloadPrompt } from "@/lib/promptExports";
export { bankingUseCases, bankingGoals, bankingChannels } from "@/lib/builderOptions";

function PricingPage() {
  const benefits = [
    "Build prompts and use the live preview",
    "Browse and copy available free prompt content",
    "Open member-only prompt content after existing access is confirmed",
    "Customize, export, or open available prompts in supported AI tools",
    "Save prompts to your account when signed in",
  ];
  return <main className="simple-page pricing-page philosophy-room">
    <section className="page-intro editorial-intro">
      <div className="intro-side">ACCESS / PLANS<br/><span>FREE & LIFETIME</span></div>
      <div><div className="eyebrow">PRICING</div><h1>Clear access. Useful prompts.</h1><p>Build with the free Builder and browse available prompts. Lifetime access adds the full text of member-only prompts after the existing code is confirmed.</p></div>
    </section>
    <section className="pricing-feature-grid">
      <article className="pricing-card"><div className="section-kicker">FREE ACCESS <span>Start here</span></div><h2>Build and explore.</h2><p>Create prompts with the live preview, browse available free content, and sign in if you want to save your work.</p><div className="pricing-label">FREE</div><Link href="/" className="forge-button">Open Builder <ArrowRight size={15}/></Link></article>
      <article className="pricing-card pricing-card-featured"><div className="eyebrow">LIFETIME ACCESS</div><h2>See member-only prompts.</h2><p>Includes free access plus the full text of member-only prompts after your existing access code is confirmed.</p><div className="price price-pair"><strong>₦10,000</strong><span>/</span><strong>$10</strong><small>one time</small></div><a className="forge-button" href={WHATSAPP_PRICING_URL} target="_blank" rel="noreferrer">Get lifetime access via WhatsApp <ArrowRight size={15}/></a></article>
    </section>
    <section className="pricing-comparison"><div className="section-kicker">FREE VS LIFETIME <span>Actual access in PromptForge</span></div><h2>What each plan includes</h2><div className="pricing-table-wrap"><table className="pricing-table" aria-label="Free and Lifetime access comparison"><thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col">Lifetime</th></tr></thead><tbody>
      <tr><th scope="row">Builder and live prompt preview</th><td>Available</td><td>Available</td></tr>
      <tr><th scope="row">Free prompt content</th><td>Browse and use</td><td>Browse and use</td></tr>
      <tr><th scope="row">Member-only prompt content</th><td>Preview only</td><td>Full text after access is confirmed</td></tr>
      <tr><th scope="row">Copy, customize, export, and open in supported tools</th><td>For available free content</td><td>For free and unlocked content</td></tr>
      <tr><th scope="row">Save prompts</th><td>Sign in required</td><td>Sign in required</td></tr>
    </tbody></table></div></section>
    <section className="pricing-includes"><div className="section-kicker">PROMPTFORGE FEATURES <span>Available according to your access</span></div><div className="pricing-benefits">{benefits.map((benefit, index) => <div key={benefit}><b>0{index + 1}</b><span>{benefit}</span></div>)}</div></section>
    <section className="pricing-note"><ShieldCheck size={19}/><span>The existing purchase arrangement remains on WhatsApp. Follow the payment instructions shared there; allow 6–24 hours for payment verification. Once verified, redeem the issued code from your <Link href="/account">Account</Link>.</span></section>
    <p className="already-have-code">Already have a code? <Link href="/account">Redeem it</Link> <ArrowRight size={14}/></p>
  </main>;
}

function AboutPage() {
  const differences = [
    { icon: Wrench, title: "A real workbench", body: "Start with the outcome, audience, tone, and format—not a blank page or a wall of theory." },
    { icon: BookOpen, title: "A deeper shelf", body: "Browse prompt templates by task and category, then preview or customize available prompts in the Builder." },
    { icon: Target, title: "Built for momentum", body: "Every prompt is shaped to give an AI model enough direction to make the next step useful." },
  ];
  const audiences = ["Creators", "Marketers", "Freelancers", "Developers", "Operators", "Small teams"];
  return <main className="simple-page about-page philosophy-room">
    <section className="page-intro editorial-intro about-hero"><div className="intro-side">WORKSHOP / 02<br/><span>WHY WE FORGE</span></div><div><div className="eyebrow">THE MISSION</div><h1>Professional prompt engineering, <em>made human.</em></h1><p>PromptForge turns the gap between an idea and a useful AI result into a clear, repeatable brief.</p><div className="about-hero-actions"><Link href="/" className="forge-button"><Sparkles size={17}/> Open the Builder <ArrowRight size={15}/></Link><Link href="/contact" className="text-link">Talk to the team <ArrowRight size={15}/></Link></div></div></section>
    <section className="about-story"><div className="section-kicker">WHY WE BUILT THIS <span>A stronger starting point.</span></div><div className="about-story-grid"><div className="about-story-lead"><span className="story-number">01</span><h2>Good ideas deserve a useful first draft.</h2></div><div><p>Most people do not need another formula to memorize. They need a practical way to make context visible and move from rough thought to usable work.</p><p>PromptForge gives creators, marketers, freelancers, developers, and small teams a strong starting structure—then leaves the judgment and personality with you.</p></div></div></section>
    <section className="about-differences"><div className="section-kicker">WHAT MAKES IT DIFFERENT <span>Less ceremony. More making.</span></div><div className="about-feature-grid">{differences.map(item => <article className="about-feature" key={item.title}><item.icon size={21}/><span className="feature-index">0{differences.indexOf(item) + 1}</span><h3>{item.title}</h3><p>{item.body}</p></article>)}</div></section>
    <section className="about-audience"><div><div className="eyebrow">WHO IT’S FOR</div><h2>For people who make things happen.</h2><p>Use PromptForge whenever the next step needs a clearer brief.</p></div><div className="audience-list">{audiences.map((item, index) => <span key={item}><b>0{index + 1}</b>{item}</span>)}</div></section>
    <section className="about-note"><div className="about-note-mark"><Lightbulb size={20}/></div><div><div className="section-kicker">A NOTE FROM THE WORKSHOP <span>Keep it useful.</span></div><h2>Tools should make you feel more capable, not more complicated.</h2><p>PromptForge is built to help you reach the useful part of the work sooner.</p></div></section>
    <section className="about-stories"><div className="section-kicker">EXAMPLE WORKFLOWS <span>Illustrative scenarios, not customer testimonials.</span></div><div className="story-grid"><article><span className="story-quote">01 / FROM BLANK PAGE</span><h3>Turn a loose idea into a brief you can actually use.</h3><p>Start with a simple project type, add the audience and outcome, and leave with a structured first draft ready for review.</p><span className="story-result"><CheckCircle2 size={15}/> Outline the next step</span></article><article><span className="story-quote">02 / FROM REPEAT WORK</span><h3>Make the good process easier to repeat.</h3><p>Use the library and builder together to create a reliable starting point for content, client work, campaigns, and everyday operations.</p><span className="story-result"><CheckCircle2 size={15}/> Structure repeat work</span></article><article><span className="story-quote">03 / FROM TOO MANY TOOLS</span><h3>Keep the thinking in one useful workshop.</h3><p>Save your strongest work orders, refine them when the brief changes, and build a personal shelf that gets better with use.</p><span className="story-result"><CheckCircle2 size={15}/> Organize useful prompts</span></article></div></section>
    <section className="about-story guide-section"><div className="section-kicker">PROMPT ENGINEERING FIELD GUIDE <span>A practical starting point.</span></div><div className="about-story-grid"><div className="about-story-lead"><span className="story-number">04</span><h2>Give the model a brief it can work with.</h2></div><div><p>A strong AI prompt makes the outcome, audience, format, tone, and constraints visible. Start with the result you need, then add only the context that helps someone make a better decision.</p><p>Use the <Link href="/">AI prompt Builder</Link> to turn a rough idea into a structured first draft, or browse the <Link href="/library">PromptForge library</Link> for ready-to-adapt prompt templates. Continue with <Link href="/guides/prompt-engineering-basics">the prompt-engineering basics guide</Link>, <Link href="/guides/prompt-engineering-for-marketing">the marketing workflow guide</Link>, or <Link href="/guides/evaluate-and-improve-ai-prompts">the prompt evaluation guide</Link>. For a worked example, read the <Link href="/guides/promptforge-workflow-case-study">PromptForge workflow case study</Link>.</p></div></div></section>
    <section className="about-cta"><div><div className="eyebrow">READY WHEN YOU ARE</div><h2>Bring the rough idea.</h2><p>The workshop is open. Start with the Builder, or tell us what would make it more useful for you.</p></div><div className="about-hero-actions"><Link href="/" className="forge-button">Start forging <ArrowRight size={15}/></Link><Link href="/contact" className="text-link">Contact PromptForge <ArrowRight size={15}/></Link></div></section>
  </main>;
}

function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const contact = trpc.contact.submit.useMutation({ onSuccess: () => { setSent(true); setForm({ name: "", email: "", subject: "", message: "" }); }, onError: error => toast.error(error.message || "Message could not be sent") });
  const update = (key: keyof typeof form, value: string) => { setSent(false); setForm(current => ({ ...current, [key]: value })); };
  const submit = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); contact.mutate(form); };
  const whatsappUrl = WHATSAPP_BUSINESS_URL;
  return <main className="simple-page contact-page commission-desk">
    <section className="page-intro editorial-intro"><div className="intro-side">WORKSHOP / 03<br/><span>OPEN COMMISSION</span></div><div><div className="eyebrow">SAY HELLO</div><h1>Questions, ideas, <em>partnerships?</em></h1><p>Messages are read personally. Support hours: Monday–Saturday, 8:00 AM–8:00 PM GMT+1.</p></div></section>
    <section className="contact-layout"><div className="contact-side"><div className="section-kicker">DIRECT LINE <span>Choose a channel.</span></div><div className="contact-cards"><a className="contact-card" href="mailto:saintpaulek@gmail.com"><span className="contact-icon"><Mail size={19}/></span><span><small>EMAIL</small><strong>saintpaulek@gmail.com</strong></span><ExternalLink size={15}/></a><a className="contact-card" href="tel:+2347069573528"><span className="contact-icon"><Phone size={19}/></span><span><small>PHONE</small><strong>+234 706 957 3528</strong></span><ExternalLink size={15}/></a><a className="contact-card whatsapp-card" href={whatsappUrl} target="_blank" rel="noreferrer"><span className="contact-icon"><MessageCircle size={19}/></span><span><small>WHATSAPP</small><strong>+234 706 957 3528</strong></span><ExternalLink size={15}/></a></div><a className="whatsapp-button" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Chat on WhatsApp <ArrowRight size={15}/></a><div className="contact-response"><CheckCircle2 size={18}/><span><strong>Personal replies.</strong> Support hours: Monday–Saturday, 8:00 AM–8:00 PM GMT+1.</span></div></div><form className="form-card contact-form" onSubmit={submit} noValidate><div className="form-head"><div className="section-kicker">INCOMING NOTE <span>Share the brief.</span></div><div className="form-rule"/></div><label className="field"><span>Name</span><input required minLength={2} value={form.name} onChange={event => update("name", event.target.value)} placeholder="Your name"/></label><label className="field"><span>Email</span><input required type="email" value={form.email} onChange={event => update("email", event.target.value)} placeholder="you@example.com"/></label><label className="field"><span>Subject</span><input required minLength={3} value={form.subject} onChange={event => update("subject", event.target.value)} placeholder="What can we help with?"/></label><label className="field"><span>Message</span><textarea required minLength={10} value={form.message} onChange={event => update("message", event.target.value)} placeholder="Tell us a little more..." rows={7}/></label>{sent && <div className="form-success"><CheckCircle2 size={17}/> Message sent. Thanks for reaching out—we’ll be in touch soon.</div>}<button className="forge-button" type="submit" disabled={contact.isPending}>{contact.isPending ? <><span className="button-spinner"/> Sending note…</> : <><Send size={17}/> Send message</>}</button><p className="form-footnote">Sent securely to saintpaulek@gmail.com.</p></form></section>
    <section className="contact-faq"><div className="section-kicker">QUICK ANSWERS <span>Before you send a note.</span></div><div className="faq-grid"><details><summary>When is support available?</summary><p>Support is available Monday–Saturday, 8:00 AM–8:00 PM GMT+1.</p></details><details><summary>Can I ask about partnerships or custom work?</summary><p>Yes. Share the context, what you are trying to make, and the kind of collaboration you have in mind.</p></details><details><summary>Can I use WhatsApp instead?</summary><p>Absolutely. Use the Chat on WhatsApp button for a direct conversation with PromptForge.</p></details><details><summary>What should I include in my message?</summary><p>A little context, your goal, and any deadline or constraint will help us reply with a useful next step.</p></details></div></section>
    <a className="whatsapp-float" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Chat with PromptForge on WhatsApp"><MessageCircle size={22}/><span>Chat on WhatsApp</span></a>
  </main>;
}

function StaticPage({ type }: { type: "auth" }) { return <main className="simple-page narrow"><div className="page-intro editorial-intro"><div className="intro-side">WORKSHOP / 02<br/><span>MEMBER ACCESS</span></div><div><div className="eyebrow">YOUR WORKSHOP</div><h1>Pick up where you left off.</h1><p>Sign in to keep saved prompts, unlock status, and your best materials synced across devices.</p></div></div><div className="info-card"><div className="info-mark" aria-hidden="true">PF</div><h2>Email and password</h2><p>Authentication is ready to connect. For now, explore the builder and library as a guest.</p><button className="forge-button" onClick={() => toast.info("Sign-in connection coming next")}><ArrowRight size={17}/> Continue</button></div></main>; }

function ForgeSectionTransition({ routeKey, children }: { routeKey: string; children: React.ReactNode }) {
  return <div key={routeKey} className="forge-section-transition" data-route={routeKey}>{children}</div>;
}

export default function Home() { const [location, navigate] = useLocation(); const [unlockOpen, setUnlockOpen] = useState(false); const page = location === "/library" ? <PromptLibrary/> : location === "/blog" || location.startsWith("/blog/") ? <BlogPages/> : location === "/pricing" ? <PricingPage/> : location === "/about" ? <AboutPage/> : location === "/contact" ? <ContactPage/> : location === "/author/promptforge-editorial-team" ? <AuthorPage/> : location.startsWith("/guides/") ? <GuidePages/> : location === "/auth" ? <AuthPage/> : location === "/account" ? <AccountPage/> : location.startsWith("/admin/unlocks") ? <AdminUnlocksPage/> : <Builder/>; const isForgeSection = location === "/" || location === "/library"; return <Layout onUnlock={() => setUnlockOpen(true)}><Suspense fallback={<div className="route-loading" role="status">Loading the workshop…</div>}>{isForgeSection ? <ForgeSectionTransition routeKey={location}>{page}</ForgeSectionTransition> : page}</Suspense>{unlockOpen && <div className="modal-backdrop" onClick={() => setUnlockOpen(false)}><div className="unlock-modal" onClick={e => e.stopPropagation()}><button className="close-modal" onClick={() => setUnlockOpen(false)}><X size={18}/></button><div className="eyebrow">LIFETIME ACCESS</div><h2>Unlock the whole workshop.</h2><p>Get every prompt in the library plus unlimited forging for a one-time payment.</p><div className="price price-pair"><strong>₦10,000</strong><span>/</span><strong>$10</strong><small>one time</small></div><a className="forge-button" href={WHATSAPP_UNLOCK_MODAL_URL} target="_blank" rel="noreferrer">Unlock PromptForge <ArrowRight size={16}/></a><div className="code-line">Have an unlock code? <button onClick={() => { setUnlockOpen(false); navigate("/account"); }}>Redeem code</button></div></div></div>}</Layout> }
