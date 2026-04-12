export interface BlogPost {
  slug: string
  title: string
  description: string
  keywords: string[]
  date: string
  readingTime: number
  category: string
  content: string
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'agent-first-documentation-revolution',
    title: 'The Agent-First Documentation Revolution: Why Traditional Docs Are Failing AI',
    description:
      'Discover why traditional documentation is failing AI agents and learn the 10 essential rules for creating agent-first documentation that drives traffic and conversions.',
    keywords: [
      'agent-first documentation',
      'AI documentation',
      'GEO optimization',
      'generative engine optimization',
      'AI-friendly docs',
      'documentation for AI agents',
    ],
    date: 'March 2025',
    readingTime: 7,
    category: 'Strategy',
    content: `## The Documentation Paradigm Shift You Can't Ignore

Something fundamental is changing in how users discover and consume technical documentation. The rise of AI agents, from ChatGPT and Claude to specialized coding assistants, has created a new consumption pattern that most documentation is failing to serve.

The reality: **AI agents are becoming the primary interface between your product and your users.** When a developer asks "How do I authenticate with this API?" they're increasingly asking an AI, not reading your docs directly. When a product manager needs to understand feature limitations, they query their AI assistant first.

This shift demands a new approach to documentation. Welcome to the era of **agent-first documentation**.

## Why Traditional Documentation Is Failing the AI Economy

Traditional documentation was designed for human readers who browse, scan, and navigate through pages. It assumes:

- Readers will explore your information architecture
- Users will click through multiple pages to gather context
- Humans can infer meaning from partial information
- Visual design and navigation aids comprehension

**AI agents work differently.** They retrieve content in chunks, not pages. They can't "browse" your site structure. They have no visual context. And critically, they have zero ability to "figure it out" when information is implicit or fragmented.

### The Retrieval Problem

Modern AI systems use Retrieval-Augmented Generation (RAG) to answer questions. The flow:

1. A user asks an AI: "How do I handle rate limits in the Stripe API?"
2. The AI searches documentation for relevant chunks
3. It retrieves 3-5 text segments based on semantic similarity
4. It synthesizes an answer from those chunks

**The problem?** Most documentation chunks fail this test. They contain phrases like "as mentioned above" or "see the authentication section," references that make perfect sense to a human reader but are meaningless to an AI retrieving isolated content.

### The Real Cost of Poor AI Documentation

When your documentation fails AI agents, the consequences cascade:

- **Users get wrong answers** and churn
- **AI assistants recommend competitors** with better-structured docs
- **Your support burden increases** as users can't self-serve
- **Your product appears less mature** in AI-driven discovery

Companies like Resend have recognized this shift. By creating structured, agent-optimized documentation, they've become the default recommendation when users ask AI assistants about email APIs. The documentation itself has become a competitive moat.

## The 10 Rules of Agent-First Documentation

Based on how AI agents actually consume documentation, we've identified **10 rules** that determine whether Claude, GPT, Cursor, and other agents can effectively use your docs. These rules are organized into four categories:

### Structure
How your docs are organized for machine consumption.

- **Rule 1: Self-Contained Sections** — Every section must make sense on its own. No "see above" or "click here" links that leave agents with incomplete context.
- **Rule 2: Clear Headings & Hierarchy** — Headings should describe what the section covers. "Create a Payment Intent" instead of "Payment Intents." Pages should explain purpose before diving into code.

### Code Quality
Can agents turn your docs into working code?

- **Rule 3: Structured Parameters & Fields** — API parameters belong in tables (Name, Type, Required, Description), not buried in prose paragraphs where agents frequently miss them.
- **Rule 4: Runnable Examples** — Every code example needs a language tag, import statements, and expected output. Copy-paste ready, not pseudocode.
- **Rule 5: Explicit Prerequisites** — Every guide states what's needed before starting. No "simply" or "obviously" hiding missing context.

### Trust & Clarity
Can agents trust what they read?

- **Rule 6: Error Handling Guidance** — Common errors documented with causes and fixes. Without this, agents hallucinate solutions or tell users to "contact support."
- **Rule 7: Consistent Terminology** — One term per concept, everywhere. If "token" and "API key" and "credential" all mean the same thing, agents treat them as different concepts.
- **Rule 8: Versioning & Freshness** — Version numbers, last-updated dates, deprecation notices. Undated docs lead agents to recommend deprecated methods.

### Agent Compatibility
Is your site machine-readable?

- **Rule 9: Machine-Readable Assets** — OpenAPI specs, JSON schemas, llms.txt, sitemap.xml. These let agents understand your API programmatically instead of guessing.
- **Rule 10: Semantic & Crawlable Structure** — Clean URLs, heading anchors, callouts for warnings, safety boundaries documented. No content locked behind JavaScript rendering.

## SEO vs. GEO: Optimizing for Two Kinds of Search

As you implement these rules, you're simultaneously optimizing for two discovery mechanisms:

**SEO (Search Engine Optimization)** ensures humans can find your documentation through traditional search. It focuses on keyword-rich titles, backlinks, page speed, and structured data markup.

**GEO (Generative Engine Optimization)** ensures AI agents can find, understand, and accurately represent your documentation. It focuses on semantic clarity, self-contained content chunks, structured data that machines can parse, and consistent terminology.

The 10 rules address both. Action-oriented headings help humans scan and AI retrieve. Self-contained sections serve fragmented readers and RAG systems. Structured tables help both human comprehension and machine parsing.

## The Business Case for Agent-First Documentation

Investing in agent-first documentation delivers measurable business outcomes:

### Reduced Support Costs
When AI agents can accurately answer user questions from your documentation, support ticket volume drops. Users self-serve through their preferred interface.

### Increased Product Adoption
Clear, actionable documentation reduces friction in the user journey. When AI assistants can confidently guide users through setup and common tasks, more users reach activation.

### Competitive Differentiation
In AI-driven product discovery, documentation quality directly influences recommendations. Products with well-structured, agent-friendly docs are more likely to be suggested by AI assistants.

### Future-Proofing
The trend toward AI-mediated interaction is accelerating. Documentation optimized for agents today will serve an increasing share of your user base tomorrow.

## Getting Started: Your 30-Day Plan

Transforming your documentation doesn't require a complete rewrite:

**Week 1: Audit**
- Run your docs through the GrounDocs audit
- Identify which of the 10 rules you're violating
- Prioritize fixes based on user impact

**Week 2: Quick Wins**
- Fix "see above" references (Rule 1)
- Convert parameter descriptions to tables (Rule 3)
- Add language tags to code blocks (Rule 4)

**Week 3: Content Improvements**
- Rewrite headings to be task-oriented (Rule 2)
- Add prerequisites to guide pages (Rule 5)
- Document common errors with fixes (Rule 6)

**Week 4: Structural Changes**
- Standardize terminology (Rule 7)
- Add version indicators and dates (Rule 8)
- Publish OpenAPI spec and llms.txt (Rule 9)

## The Future Is Agent-First

The documentation landscape is undergoing its most significant shift since the move from printed manuals to web-based help. AI agents aren't just a new consumption channel... they're becoming the primary channel for technical information discovery.

Companies that recognize this shift and invest in agent-first documentation will capture disproportionate value. Those that don't will find their products increasingly invisible in an AI-mediated world.

The 10 rules provide a concrete framework for this transformation. In the following articles, we'll dive deep into each rule with practical guidance and before/after examples.`,
  },
  {
    slug: 'documentation-discoverability-framework',
    title: 'Structure That AI Can Navigate: Rules 1, 2, and 10',
    description:
      'Master the structural foundation of agent-first documentation. Learn how self-contained sections, clear headings, and semantic structure help AI agents find and use your content.',
    keywords: [
      'documentation structure',
      'self-contained sections',
      'clear headings',
      'semantic structure',
      'AI documentation navigation',
      'crawlable documentation',
    ],
    date: 'March 2025',
    readingTime: 8,
    category: 'Structure',
    content: `## The Discovery Problem in AI-First Documentation

A developer types into ChatGPT, "How do I implement OAuth2 authentication for the GitHub API?" The AI retrieves chunks from GitHub's documentation, synthesizes an answer, and presents it.

But what if the chunk it retrieves says "As described in the previous section, you'll need to configure your OAuth application"? What if the headings are just "Overview" and "Details"? What if the content is only accessible after JavaScript renders the page?

**The AI gets nothing useful.** This is the structure problem. Before an AI can answer a question, it needs docs that are organized for machine consumption, not just human browsing.

Three rules form the structural foundation of agent-first docs:

1. **Rule 1: Self-Contained Sections** — No dependencies on external context
2. **Rule 2: Clear Headings & Hierarchy** — Task-oriented navigation
3. **Rule 10: Semantic & Crawlable Structure** — Machine-readable markup and clean URLs

---

## Rule 1: Self-Contained Sections

### The Principle

Every section must make sense on its own. No "see above," "as mentioned earlier," or references to content that won't be retrieved along with the section.

### Why This Is Rule #1

Self-containment is the single highest-impact rule because it determines whether *any* other optimization matters. You can have perfect headings, perfect code examples, perfect metadata. But if the retrieved chunk says "Using the method described above..." the AI has nothing to work with.

AI agents retrieve individual pages or sections. If a section says "see above" or "click here," the agent gets incomplete context and produces wrong answers. That's not a minor inconvenience. That's your product giving bad advice through every AI assistant on the planet.

### Before and After

**Broken (context-dependent):**
\`\`\`markdown
## OAuth 2.0

For production applications, use this instead. It provides better security
than the method described in the previous section.
\`\`\`

**Fixed (self-contained):**
\`\`\`markdown
## How to authenticate with OAuth 2.0

OAuth 2.0 authentication is recommended for production applications that
act on behalf of users. It provides better security than API key
authentication because tokens are scoped, time-limited, and revocable.

Use OAuth 2.0 when:
- Your app acts on behalf of users
- You need granular permission scopes
- You need to comply with enterprise security requirements
\`\`\`

The fixed version stands alone. An AI retrieving it has everything needed to explain OAuth 2.0 authentication.

### How to Fix

1. **Search for dangerous phrases:** "see above," "as mentioned," "click here," "the following section," "previous page"
2. **Restate context inline.** Instead of "see above," repeat the key point in one sentence
3. **Use descriptive link text.** Instead of "click here," write "See the Authentication Guide for OAuth setup"
4. **Make every section a complete answer.** Imagine it's the *only* chunk the AI will see

---

## Rule 2: Clear Headings & Hierarchy

### The Principle

Headings should describe the task, not just the topic. And pages should explain purpose before diving into mechanics.

### Why Headings Make or Break AI Retrieval

AI agents use headings to decide what a section covers. Vague headings like "Overview" or "Details" force agents to read entire pages, wasting tokens and increasing error rates.

When users ask AI assistants questions, they phrase them as tasks:
- "How do I send an email with attachments?"
- "What's the best way to paginate through results?"
- "How do I handle webhook verification?"

If your headings mirror these patterns, semantic search retrieves your content with higher confidence.

### Before and After

**Poor (topic labels):**
\`\`\`
# Authentication
## API Keys
## OAuth
## JWT Tokens
\`\`\`

**Better (task-oriented):**
\`\`\`
# How to authenticate with the API
## How to authenticate using API keys
## How to set up OAuth 2.0 authentication
## How to verify JWT tokens
\`\`\`

### Intent Before Mechanics

Rule 2 also checks whether pages explain *why* before *how*. Start each page with a 1-sentence purpose statement:

**Without intent:**
\`\`\`markdown
## Webhooks

POST /webhooks/create

Parameters:
- url (string, required)
- events (array, required)
\`\`\`

**With intent:**
\`\`\`markdown
## How to receive real-time events with webhooks

Webhooks let your application receive instant notifications when events
happen in your account, like a payment completing or a subscription
canceling. Instead of polling the API, webhooks push events to your server.

POST /webhooks/create
...
\`\`\`

### Implementation Guidelines

1. **Start with verbs:** "How to," "Create," "Configure," "Set up"
2. **Include full context:** "How to authenticate" becomes "How to authenticate with OAuth 2.0"
3. **Match user vocabulary:** Use the terms your users use, not internal jargon
4. **Be specific:** "How to handle errors" becomes "How to handle 429 rate limit errors"

---

## Rule 10: Semantic & Crawlable Structure

### The Principle

Your documentation needs clean URLs, proper heading anchors, callouts for warnings and tips, safety boundaries documented, and comparison sections for decision-making. No content locked behind JavaScript rendering.

### Why Crawlability Matters

Agents crawl and index your docs like search engines do. JS-only rendering, messy URLs with query parameters, missing heading anchors, and no callouts all reduce discoverability and comprehension.

### What This Rule Checks

**Clean URLs:** \`/docs/authentication\` instead of \`/docs?page=auth&section=2#content\`

**Callouts and admonitions:**
\`\`\`markdown
> **Warning:** This action is irreversible. Deleting a workspace removes
> all projects, members, and billing history permanently.
\`\`\`

**Safety boundaries:** Rate limits, destructive actions, billing implications documented clearly.

**Decision docs:** "When to use X vs Y" comparisons so agents can answer architecture questions.

### Before and After

**No safety context:**
\`\`\`markdown
## Delete workspace

DELETE /workspaces/{id}
\`\`\`

**With safety context:**
\`\`\`markdown
## How to delete a workspace

> **Warning:** This action is irreversible. All projects, members, and
> billing history will be permanently removed. Consider exporting data first.

DELETE /workspaces/{id}

**Rate limit:** 5 requests per minute
**Required permission:** workspace_admin
\`\`\`

---

## Measuring Structure Quality

How do you know if your structural improvements are working?

1. **Self-containment audit:** Search for "see above," "click here," "as mentioned" across all pages. Target: zero instances
2. **Heading coverage:** Audit that all H2/H3 headings describe tasks, not topics
3. **Crawl test:** Run an httpx fetch on your docs pages. If content requires JavaScript to render, you're invisible to most agents
4. **URL quality:** Check for query parameters and fragments in page URLs

---

## Common Structure Anti-Patterns

### The Mystery Heading
\`\`\`markdown
## Advanced Topics
\`\`\`
What topics? What makes them advanced? An AI has no idea if this is relevant.

### The Context-Dependent Section
\`\`\`markdown
## Error Handling

As mentioned in the authentication section, always check for 401 errors.
\`\`\`
The AI retrieving this chunk has no access to the authentication section.

### The JS-Only Page
A page that returns \`<div id="root"></div>\` and loads everything via JavaScript. Most AI crawlers get nothing.

### The Kitchen Sink
\`\`\`markdown
## Everything You Need to Know
\`\`\`
Too broad to retrieve accurately for specific queries.

---

## The Structure-First Mindset

Structure is the foundation. Without self-contained sections, clear headings, and crawlable markup, no other optimization matters. Fix structure first, then move on to code quality and trust signals.

The next article covers Rules 3, 4, and 5: making your code examples, parameters, and guides actually work for AI agents.`,
  },
  {
    slug: 'self-contained-documentation-answerability',
    title: 'Code That AI Can Use: Rules 3, 4, and 5',
    description:
      'Learn how to structure API parameters, write runnable code examples, and make prerequisites explicit so AI agents can generate working code from your docs.',
    keywords: [
      'API parameter documentation',
      'runnable code examples',
      'documentation prerequisites',
      'complete code examples',
      'AI code generation',
      'developer documentation',
    ],
    date: 'March 2025',
    readingTime: 10,
    category: 'Code Quality',
    content: `## The Gap Between Reading and Doing

A developer asks their AI assistant: "How do I send an email with the Resend API?"

The AI retrieves documentation that explains what Resend is, why transactional email matters, and the different sending methods available.

But the developer's actual need is:
- The exact endpoint to call
- The exact headers to include
- The exact format of the request body
- What a successful response looks like

**This is the code quality gap.** Documentation that explains concepts without enabling action. Three rules close this gap:

1. **Rule 3: Structured Parameters & Fields** — Parameters in tables, not prose
2. **Rule 4: Runnable Examples** — Copy-paste ready code, not pseudocode
3. **Rule 5: Explicit Prerequisites** — What you need before you start

---

## Rule 3: Structured Parameters & Fields

### The Principle

API parameters belong in tables with consistent columns: Name, Type, Required, Description. Not buried in prose paragraphs.

### Why Tables Beat Prose

Agents need to extract parameter names, types, and requirements to generate correct API calls. Parameters buried in prose paragraphs are frequently missed or misinterpreted.

Consider this:

**Parameters in prose (bad):**
\`\`\`markdown
The send endpoint accepts a from field which should be an email address,
and a to field which can be either a single email or an array of emails.
You can optionally include a subject line and either an html or text body.
The reply_to field is optional.
\`\`\`

An AI parsing this has to extract structure from natural language. It might miss that \`to\` can be an array. It might not realize \`html\` and \`text\` are alternatives.

**Parameters in a table (good):**
\`\`\`markdown
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| from | string | Yes | Sender email address |
| to | string or string[] | Yes | Recipient email(s) |
| subject | string | Yes | Email subject line |
| html | string | No* | HTML email body |
| text | string | No* | Plain text email body |
| reply_to | string | No | Reply-to address |

*Either html or text must be provided.
\`\`\`

The table is unambiguous. An AI can extract every parameter, its type, and whether it's required in a single pass. No inference needed.

### Implementation Guidelines

1. **Consistent columns:** Name, Type, Required, Description. Every endpoint, every time.
2. **Type precision:** Don't say "string" when you mean "ISO 8601 date string." Don't say "object" when you can describe the shape.
3. **Required vs optional:** Binary. No "recommended" or "usually needed." Required or not.
4. **Footnotes for constraints:** "Must be between 1 and 100" or "Mutually exclusive with \`text\`"

---

## Rule 4: Runnable Examples

### The Principle

Every code example needs three things: a language tag, all necessary import statements, and expected output or response. Make every example copy-paste ready.

### Why Incomplete Examples Break AI

Agents generate code by adapting examples from docs. Incomplete examples, missing imports, no language tag, no expected output, cause agents to produce broken code that frustrates developers.

**The chain of failures:**
1. Example has no imports -> agent generates code without imports -> code fails on first run
2. Example has no language tag -> agent can't determine which SDK is being shown
3. Example has no expected output -> agent can't verify if the generated code works correctly

### Before and After

**Incomplete (broken for AI):**
\`\`\`
// Send an email
resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'user@example.com',
  subject: 'Hello',
  html: '<p>Welcome!</p>'
});
\`\`\`

**Complete (AI-ready):**
\`\`\`javascript
import { Resend } from 'resend';

const resend = new Resend('re_123456789');

const { data, error } = await resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'user@example.com',
  subject: 'Hello World',
  html: '<p>Welcome to Resend!</p>',
});

// Expected response:
// { id: 'ae2014de-c168-4c61-8267-70d2662a1ce8' }

// Error response (invalid API key):
// { statusCode: 401, message: 'API key is invalid' }
\`\`\`

The complete example has: language tag (\`javascript\`), import statement, initialization with API key, the actual API call, and both success and error responses.

### Multi-Language Examples

If your API has SDKs in multiple languages, show at least the two most popular:

\`\`\`python
import resend

resend.api_key = "re_123456789"

params = {
    "from": "onboarding@resend.dev",
    "to": "user@example.com",
    "subject": "Hello World",
    "html": "<p>Welcome to Resend!</p>",
}

email = resend.Emails.send(params)
print(email)  # {'id': 'ae2014de-c168-4c61-8267-70d2662a1ce8'}
\`\`\`

### Implementation Guidelines

1. **Language tags on every code block.** \`\`\`javascript, \`\`\`python, \`\`\`bash. Never bare \`\`\`
2. **Include all imports.** Even the obvious ones
3. **Show initialization.** API client setup with a placeholder key
4. **Show the expected response.** Comment with the actual JSON response
5. **Show error cases.** At least the most common error (authentication failure)

---

## Rule 5: Explicit Prerequisites

### The Principle

Every guide states what's needed before starting. No "simply" or "obviously" hiding missing context.

### Why Vague Language Is Dangerous

When an agent follows a guide without knowing prerequisites, it generates instructions that fail at step 1. Vague language like "simply" or "obviously" hides missing context that the agent can't infer.

**The problem words:** "simply," "just," "obviously," "typically," "you may want to," "as you might expect," "it works like"

These words signal that the author is skipping steps they consider obvious. But AI agents don't know what's obvious. They take documentation literally.

### Before and After

**Vague prerequisites:**
\`\`\`markdown
## Setting Up Webhooks

You can easily configure webhooks in the dashboard.
Simply navigate to the webhooks section and add your endpoint URL.
\`\`\`

An agent following this will generate instructions that skip the dashboard login, assume the user knows where the webhooks section is, and miss required configuration like event types and signing secrets.

**Explicit prerequisites:**
\`\`\`markdown
## How to set up webhooks

### Prerequisites

Before you begin, ensure you have:
- A verified account with admin permissions
- A publicly accessible HTTPS endpoint to receive events
- Your webhook signing secret (found in Dashboard > API Keys)

### Step 1: Add your endpoint

1. Log in to the dashboard at https://app.example.com
2. Navigate to Settings > Webhooks
3. Click "Add Endpoint"
4. Enter your endpoint URL (must be HTTPS)
5. Select the events you want to receive
\`\`\`

### Detecting Prerequisite Gaps

Look for these patterns in your docs:

- Pages that jump straight into code without setup context
- Guides that use "simply" or "just" (red flags for skipped steps)
- Tutorials with more than 2 "you may want to" phrases
- How-to pages that don't mention required permissions or account types

### Implementation Guidelines

1. **Start every guide with a "Prerequisites" section.** List exactly what's needed
2. **Be specific about versions.** "Node.js 18+" not "a recent version of Node"
3. **Link to setup pages.** "Get your API key from the dashboard" with a direct link
4. **Replace vague phrases.** "Simply" becomes step-by-step instructions. "Obviously" becomes an explicit statement
5. **State the expected outcome.** "After completing this guide, you'll have a working webhook endpoint that receives payment events"

---

## Measuring Code Quality

### The GrounDocs Scoring Approach

The GrounDocs audit checks these three rules across every page:

- **Rule 3:** What percentage of pages with API parameters use structured tables?
- **Rule 4:** What percentage of code examples have language tags, imports, and expected output?
- **Rule 5:** What percentage of guide pages state prerequisites and avoid vague language?

### Quick Self-Test

Pick your most important API endpoint. Check:
- [ ] Parameters in a table with Name, Type, Required, Description columns?
- [ ] Code example with language tag, imports, initialization, expected response?
- [ ] Prerequisites section listing what's needed before starting?
- [ ] No "simply," "just," or "obviously" hiding skipped steps?

If any of these fail, your docs are producing broken AI-generated code for that endpoint.

---

## The Code Quality Mindset

Write documentation as if the reader is a machine that will follow your instructions literally. Because increasingly, it is.

Every missing import is a compilation error. Every parameter buried in prose is a missed field. Every "simply" is a skipped step that breaks the user's integration.

The next article covers Rules 6, 7, and 8: building trust through error docs, consistent terminology, and version clarity.`,
  },
  {
    slug: 'operable-documentation-ai-agents',
    title: 'Trust Signals for AI: Rules 6, 7, and 8',
    description:
      'Build trust with AI agents through error documentation, consistent terminology, and version clarity. When agents trust your docs, users get better answers.',
    keywords: [
      'error documentation',
      'consistent terminology',
      'version clarity',
      'AI trust signals',
      'documentation quality',
      'troubleshooting docs',
    ],
    date: 'March 2025',
    readingTime: 10,
    category: 'Trust & Clarity',
    content: `## The Trust Problem in AI-Mediated Documentation

A developer asks their AI assistant: "What's the best way to delete a user account?"

The AI retrieves documentation and responds: "Call DELETE /users/{id} to remove the user."

What the AI doesn't know, because the documentation doesn't state it, is that this action is irreversible, deletes all associated data, cannot be undone even by support, and should be confirmed with the user first.

**This is the trust problem.** AI agents need documentation they can trust to give safe, accurate, and current advice. Three rules build that trust:

1. **Rule 6: Error Handling Guidance** — Documented problems with documented solutions
2. **Rule 7: Consistent Terminology** — One term per concept, no marketing noise
3. **Rule 8: Versioning & Freshness** — Dated, versioned, and deprecation-aware

---

## Rule 6: Error Handling Guidance

### The Principle

Common errors should be documented with their causes and step-by-step fixes. Without this, agents either hallucinate solutions or tell users to "contact support." Neither is helpful.

### Why Error Docs Are High-ROI

Error documentation is the most underinvested area in most docs, and the highest-ROI fix. Why?

When things work, users don't need docs. When things break, users desperately need docs. And they're asking AI for help.

If your error docs exist and are well-structured, the AI gives your users a correct fix. If they don't, the AI makes something up. Your users try the hallucinated fix, it doesn't work, and they open a support ticket (or churn).

### Before and After

**No error docs:**
\`\`\`markdown
## Send Email

POST /v1/emails/send

Returns the email ID on success.
\`\`\`

**With error docs:**
\`\`\`markdown
## How to send an email

POST /v1/emails/send

### Success response
\\\`\\\`\\\`json
{ "id": "ae2014de-c168-4c61-8267-70d2662a1ce8" }
\\\`\\\`\\\`

### Common errors

#### 401 Unauthorized
**What it means:** Your API key is missing or invalid.
**How to fix:**
1. Check that you're including the Authorization header
2. Verify your API key starts with \\\`re_\\\`
3. Regenerate your key at Dashboard > API Keys if needed

#### 422 Validation Error
**What it means:** Required fields are missing or malformed.
**How to fix:**
1. Ensure \\\`from\\\`, \\\`to\\\`, and \\\`subject\\\` are all present
2. Check that email addresses are valid format
3. Verify that either \\\`html\\\` or \\\`text\\\` body is provided

#### 429 Rate Limited
**What it means:** You've exceeded 100 requests per second.
**How to fix:**
1. Implement exponential backoff starting at 1 second
2. Check the \\\`Retry-After\\\` header for exact wait time
3. Consider batching sends for bulk operations
\`\`\`

### Implementation Guidelines

1. **List every error code** your API can return for each endpoint
2. **Include the exact error message** so agents can pattern-match
3. **Provide step-by-step fixes,** not just explanations of what went wrong
4. **Create a dedicated troubleshooting page** for errors that span multiple endpoints
5. **Include the HTTP status code** as a heading so it's easily retrievable

---

## Rule 7: Consistent Terminology

### The Principle

Use one term per concept everywhere. Remove marketing language from technical docs. Separate conceptual, how-to, and reference content into distinct sections.

### Why Terminology Matters for AI

Inconsistent terminology confuses agents. If "token," "API key," and "credential" all mean the same thing in different parts of your docs, agents may treat them as three different concepts. This leads to wrong answers:

*"You'll need both an API key for authentication and a token for authorization"* ...when actually they're the same thing called different names on different pages.

### Common Terminology Traps

**Authentication credentials:**
\`\`\`
Page 1: "Generate an API key in the dashboard"
Page 2: "Include your access token in the header"
Page 3: "Store your credentials securely"
\`\`\`

Three different terms for the same thing. Pick one. Use it everywhere.

**Workspace entities:**
\`\`\`
Page 1: "Create a new workspace"
Page 2: "Your organization settings"
Page 3: "Team management"
Page 4: "Project configuration"
\`\`\`

Is a workspace the same as an organization? Is a team inside a workspace? These distinctions matter to agents trying to generate correct API calls.

### The Anti-Pattern Problem

Marketing language wastes agent context with no useful information:

**Bad:** "Our seamless, world-class API lets you leverage next-generation email delivery to supercharge your customer engagement."

**Good:** "The Email API lets you send transactional and marketing emails. It supports HTML and plain text, handles bounces automatically, and provides delivery webhooks."

The first sentence gives an agent zero actionable information. The second tells it exactly what the API does.

### Content Type Separation

Rule 7 also checks whether your docs separate conceptual content from how-to guides from API reference:

- **Conceptual:** What webhooks are and when to use them
- **How-to:** Step-by-step guide to setting up a webhook endpoint
- **Reference:** POST /webhooks/create endpoint specification

Mixing these in one page confuses retrieval. An agent looking for the endpoint spec retrieves a long page about webhook concepts.

### Implementation Guidelines

1. **Create a terminology glossary.** Define each term once, use it consistently
2. **Search and replace synonyms.** If you chose "API key," find every "token" and "credential" and replace
3. **Remove marketing language.** "Seamless," "world-class," "leverage," "synergy," "revolutionary" have no place in technical docs
4. **Separate content types.** Label pages as "Concept," "Guide," or "Reference"

---

## Rule 8: Versioning & Freshness

### The Principle

Agents need to know which API version or SDK version documentation refers to. Undated, unversioned docs lead agents to recommend deprecated methods or incompatible code.

### Why Freshness Is a Trust Signal

When an agent retrieves documentation that says "Use the /v1/charge endpoint"... is that still current? Was it replaced by /v2/payment_intents three years ago? Without version info and dates, the agent has no way to know.

Stale documentation is worse than no documentation. At least with no docs, the agent says "I don't know." With outdated docs, the agent confidently recommends deprecated code.

### What Good Versioning Looks Like

**In page metadata:**
\`\`\`yaml
---
title: "How to create a payment"
api_version: "v2"
last_updated: "2025-03-15"
---
\`\`\`

**In content:**
\`\`\`markdown
## How to create a payment (API v2)

> **Note:** This guide covers API v2. For v1 migration instructions,
> see [Migrating from v1 to v2](/guides/migration-v1-v2).

> **Deprecated:** The \\\`/v1/charges\\\` endpoint is deprecated as of
> January 2024. Use \\\`/v2/payment_intents\\\` instead.
\`\`\`

### What This Rule Checks

The GrounDocs audit looks for:
- **Version references:** API version numbers, SDK versions, semantic versioning
- **Page metadata:** Frontmatter, meta descriptions, structured data
- **Deprecation notices:** Clear markers for outdated content
- **Freshness signals:** Last-updated dates, changelog references

### Implementation Guidelines

1. **Add version numbers** to every API reference page: "API v2" not just "API"
2. **Include last-updated dates** on every page, either in frontmatter or visibly on the page
3. **Mark deprecated features clearly.** Use a callout: "Deprecated: Use X instead"
4. **Add meta descriptions** to every page that describe scope and version
5. **Link to changelogs** so agents can check what changed between versions

---

## Measuring Trust Quality

### Quick Self-Test

For your most important endpoint:
- [ ] Every possible error code documented with fix steps?
- [ ] Same term used for the same concept on every page?
- [ ] No marketing language in technical content?
- [ ] API version number stated clearly?
- [ ] Last-updated date present?
- [ ] Deprecated features marked with alternatives?

### The Support Ticket Test

Check your most recent support tickets. How many could have been avoided if:
- The error was documented with fix steps (Rule 6)?
- The terminology was clear enough for AI to answer correctly (Rule 7)?
- The version was stated so the AI recommended current code (Rule 8)?

---

## The Trust Mindset

Trust is earned page by page. Every undocumented error is a support ticket waiting to happen. Every synonym is a potential AI misinterpretation. Every undated page is a risk of recommending deprecated code.

The good news: trust signals are straightforward to add. Error docs, consistent terms, version numbers. Not glamorous, but extremely high-impact.

The next article covers Rules 9 and 10: making your documentation machine-readable and fully crawlable for AI agents.`,
  },
  {
    slug: 'trustability-layer-agent-documentation',
    title: 'Machine-Readable Docs: Rules 9 and 10 for AI Agent Compatibility',
    description:
      'Make your documentation directly consumable by AI agents with machine-readable assets, semantic structure, and crawlable markup. The complete agent compatibility guide.',
    keywords: [
      'machine-readable documentation',
      'OpenAPI specification',
      'llms.txt',
      'semantic structure',
      'crawlable documentation',
      'AI agent compatibility',
    ],
    date: 'March 2025',
    readingTime: 9,
    category: 'Agent Compatibility',
    content: `## Beyond Human-Readable: Documentation as a Data Source

Most documentation is written for humans to read. But AI agents don't "read" your docs the way humans do. They parse, extract, and index structured data. They crawl URLs, follow sitemaps, and process machine-readable specifications.

Rules 1-8 optimize how your content is written. Rules 9 and 10 optimize how your content is *accessed* by machines.

1. **Rule 9: Machine-Readable Assets** — OpenAPI specs, JSON schemas, llms.txt
2. **Rule 10: Semantic & Crawlable Structure** — Clean URLs, callouts, safety docs, decision docs

---

## Rule 9: Machine-Readable Assets

### The Principle

Machine-readable formats like OpenAPI specs, JSON Schema, llms.txt, and sitemap.xml let agents understand your API programmatically. No guessing about parameter types, required fields, or valid values.

### Why Machine-Readable Beats Prose

Even with perfect parameter tables (Rule 3), an agent still has to parse HTML or Markdown to extract your API structure. An OpenAPI spec gives it the exact same information in a format it can consume directly:

**Prose (agent must parse):**
\`\`\`markdown
The \`from\` parameter is a required string containing the sender's
email address. The \`to\` parameter can be either a string or array
of strings for multiple recipients.
\`\`\`

**OpenAPI (agent consumes directly):**
\`\`\`yaml
parameters:
  from:
    type: string
    format: email
    required: true
    description: Sender email address
  to:
    oneOf:
      - type: string
        format: email
      - type: array
        items:
          type: string
          format: email
    required: true
    description: Recipient email address(es)
\`\`\`

The OpenAPI version is unambiguous, machine-parseable, and includes format validation.

### The Four Machine-Readable Assets

**1. OpenAPI / Swagger Specification**

The most impactful machine-readable asset for API products. An OpenAPI spec describes every endpoint, parameter, request body, response, and error code in a standard format.

Modern AI agents (Claude, GPT, Cursor) can consume OpenAPI specs directly to generate correct API calls without reading your docs at all.

**2. llms.txt**

A newer standard specifically designed for AI agent discovery. Your \`llms.txt\` file tells AI agents:
- What your product does
- Where to find documentation
- What capabilities are available
- How to authenticate

Place it at \`yourdomain.com/llms.txt\`, similar to \`robots.txt\`.

**3. sitemap.xml**

Tells crawlers which pages exist and how they're organized. Without a sitemap, agents may miss important pages that aren't linked from the homepage.

**4. Structured Data Blocks**

JSON and YAML code blocks in your docs. When agents encounter:
\`\`\`json
{
  "id": "ae2014de-c168-4c61-8267-70d2662a1ce8",
  "status": "sent",
  "from": "onboarding@resend.dev",
  "to": ["user@example.com"],
  "created_at": "2025-03-15T10:30:00Z"
}
\`\`\`

They can extract the response schema directly, including field names, types, and example values.

### Implementation Guidelines

1. **Publish an OpenAPI spec.** If you have a REST API, this is the single highest-impact thing you can do
2. **Add an llms.txt file.** Takes 30 minutes, makes your product discoverable by AI agents
3. **Ensure sitemap.xml exists** and includes all documentation pages
4. **Use typed code blocks.** Tag JSON as \`json\`, YAML as \`yaml\`, not generic \`text\`

---

## Rule 10: Semantic & Crawlable Structure

### The Principle

Your documentation needs clean URLs, proper heading anchors, callouts for warnings and tips, safety boundaries documented, and comparison sections for decision-making.

### The Crawlability Problem

The GrounDocs crawler, like most AI agent crawlers, uses httpx (no JavaScript execution). If your docs require JavaScript to render, most agents see an empty page with a \`<div id="root"></div>\`.

This affects a surprising number of documentation sites:
- Single-page apps that render everything client-side
- Help centers with heavy JavaScript frameworks
- Documentation behind login walls or cookie consent that requires JS interaction

### What Makes Docs Crawlable

**Clean URLs:**
- Good: \`/docs/authentication\`, \`/api/emails/send\`
- Bad: \`/docs?page=auth&tab=2\`, \`/#/authentication\`

**Heading anchors:**
- Every H2 and H3 should generate an anchor link
- This lets agents link to specific sections, not just pages

**Server-side rendering:**
- Content should be available in the initial HTML response
- Don't require JavaScript to render documentation text

### Callouts and Admonitions

Standardized callout formats help agents prioritize information:

\`\`\`markdown
> **Warning:** This endpoint has a rate limit of 100 requests per minute.
> Exceeding this limit returns 429 Too Many Requests.

> **Tip:** Use batch sending for more than 50 emails. It's faster and
> counts as a single API call against your rate limit.

> **Note:** This feature is only available on the Pro plan and above.
\`\`\`

AI agents recognize these patterns and can:
- Warn users about limitations before they hit them
- Suggest optimizations from tips
- Filter advice based on the user's plan

### Safety Boundaries

Document anything that could cause harm if an agent doesn't mention it:

- **Irreversible actions:** "This cannot be undone"
- **Billing implications:** "This action will incur charges"
- **Rate limits:** Exact numbers, not "be careful about rate limiting"
- **Required permissions:** What role or scope is needed
- **Dry-run options:** If available, mention them before the destructive action

### Decision Documentation

"When to use X vs Y" sections are extremely valuable for AI agents because users frequently ask comparison questions:

\`\`\`markdown
## When to use webhooks vs polling

| Feature | Webhooks | Polling |
|---------|----------|---------|
| Real-time | Yes, instant | No, depends on interval |
| Setup complexity | Medium (need public endpoint) | Low |
| Reliability | Need retry handling | Simple but slow |
| Resource usage | Low (event-driven) | High (constant requests) |

**Use webhooks when** you need instant updates and can maintain a public endpoint.
**Use polling when** you need a simple integration and near-real-time is acceptable.
\`\`\`

---

## Measuring Agent Compatibility

### Machine-Readable Checklist
- [ ] OpenAPI spec published and up to date?
- [ ] llms.txt file at root domain?
- [ ] sitemap.xml includes all doc pages?
- [ ] JSON/YAML code blocks properly tagged?

### Crawlability Checklist
- [ ] Docs render without JavaScript?
- [ ] URLs are clean (no query params, no hash routing)?
- [ ] Headings have anchor links?
- [ ] Callouts use standard format (warning, note, tip)?
- [ ] Destructive actions have safety warnings?
- [ ] Comparison sections exist for key decisions?

---

## The Agent Compatibility Mindset

Think of your documentation as an API that AI agents consume. Machine-readable assets are the endpoint definitions. Semantic structure is the response format. Crawlability is the availability SLA.

If your docs are invisible to machines, they're invisible to a growing percentage of your users. The fix is surprisingly straightforward: publish specs, render server-side, use standard callouts. Not glamorous engineering. But it determines whether AI agents can recommend your product.`,
  },
  {
    slug: 'agent-first-documentation-checklist',
    title: 'The Complete Agent-First Documentation Checklist: 10 Rules to Transform Your Docs',
    description:
      'The complete 10-rule checklist for agent-first documentation. Transform your docs for the AI economy with this actionable implementation guide and scoring framework.',
    keywords: [
      'documentation checklist',
      'agent-first docs checklist',
      'AI documentation guide',
      'documentation transformation',
      'GEO checklist',
      'implementation guide',
    ],
    date: 'March 2025',
    readingTime: 12,
    category: 'Strategy',
    content: `## Your Roadmap to Agent-First Documentation

You've learned about the four pillars of agent-first documentation: Structure, Code Quality, Trust & Clarity, and Agent Compatibility. Now it's time to put it into practice.

This article provides:
- A complete checklist of all 10 rules
- Priority-based implementation phases
- Before/after examples for each rule
- A scoring framework to track progress

---

## The Complete 10-Rule Checklist

### Structure

#### Rule 1: Self-Contained Sections
- [ ] No "see above" or "as mentioned earlier" references
- [ ] No "click here" links without describing the destination
- [ ] Each section provides enough context to answer a question independently
- [ ] Prerequisite knowledge is restated, not referenced

**Quick test:** Pull any section out of context. Does it still make sense?

#### Rule 2: Clear Headings & Hierarchy
- [ ] Headings describe tasks: "Create a Payment Intent" not "Payment Intents"
- [ ] Headings start with verbs: "How to," "Set up," "Configure"
- [ ] Pages explain purpose before diving into code
- [ ] H2/H3 hierarchy is logical and consistent

**Quick test:** Can you imagine a user asking an AI the exact text of your heading?

### Code Quality

#### Rule 3: Structured Parameters & Fields
- [ ] API parameters in tables with Name, Type, Required, Description
- [ ] Consistent table format across all endpoints
- [ ] Type precision: "ISO 8601 date string" not just "string"
- [ ] Required/optional clearly marked

**Quick test:** Can an AI extract every parameter and its type from the table in one pass?

#### Rule 4: Runnable Examples
- [ ] Every code block has a language tag
- [ ] All import statements included
- [ ] API client initialization shown
- [ ] Expected success response documented
- [ ] Common error responses documented
- [ ] Multi-language examples for key endpoints

**Quick test:** Can a developer copy-paste the example and have it run?

#### Rule 5: Explicit Prerequisites
- [ ] Every guide has a "Prerequisites" or "Before you begin" section
- [ ] Specific versions stated: "Node.js 18+" not "recent version"
- [ ] Required accounts, permissions, and API keys listed
- [ ] No "simply," "just," or "obviously" hiding skipped steps
- [ ] Expected outcome stated at the top

**Quick test:** Could someone with zero prior knowledge follow this guide?

### Trust & Clarity

#### Rule 6: Error Handling Guidance
- [ ] Every API error code documented for each endpoint
- [ ] Error messages included verbatim for pattern matching
- [ ] Step-by-step fix instructions for each error
- [ ] Dedicated troubleshooting page for common issues

**Quick test:** When a user asks an AI "I'm getting error X," can it find the fix?

#### Rule 7: Consistent Terminology
- [ ] One term per concept used everywhere
- [ ] No marketing language in technical content
- [ ] Conceptual, how-to, and reference content separated
- [ ] Glossary available for key terms

**Quick test:** Search for "token" and "API key." Do they mean the same thing?

#### Rule 8: Versioning & Freshness
- [ ] API version numbers on reference pages
- [ ] Last-updated dates on every page
- [ ] Deprecated features clearly marked with alternatives
- [ ] Meta descriptions on every page

**Quick test:** Can an AI tell which version of your API a page describes?

### Agent Compatibility

#### Rule 9: Machine-Readable Assets
- [ ] OpenAPI/Swagger spec published and current
- [ ] llms.txt file at root domain
- [ ] sitemap.xml includes all documentation pages
- [ ] JSON/YAML code blocks properly tagged with language

**Quick test:** Does your site have /openapi.json and /llms.txt?

#### Rule 10: Semantic & Crawlable Structure
- [ ] Clean URLs without query parameters or hash routing
- [ ] Content renders without JavaScript
- [ ] Callouts use standard format (warning, note, tip)
- [ ] Destructive actions have safety warnings
- [ ] "When to use X vs Y" comparison sections exist
- [ ] Heading anchors for deep linking

**Quick test:** Fetch your docs URL with curl. Do you see content or an empty div?

---

## Implementation Phases

### Phase 1: Critical Fixes (Week 1-2)
**Impact: Highest. Effort: Low.**

Focus on the rules that cause the most damage when violated:

| Fix | Rule | Why First |
|-----|------|-----------|
| Remove "see above" references | Rule 1 | Makes every other fix meaningless if not done |
| Add language tags to code blocks | Rule 4 | 30-second fix per block, major impact |
| Add parameter tables | Rule 3 | Agents generate wrong API calls without them |
| Document top 5 error codes | Rule 6 | Directly reduces support tickets |

### Phase 2: Quality Pass (Week 3-4)
**Impact: High. Effort: Medium.**

| Fix | Rule | Why Second |
|-----|------|-----------|
| Rewrite headings to be task-oriented | Rule 2 | Improves retrieval accuracy |
| Add prerequisites to all guides | Rule 5 | Eliminates "failed at step 1" experiences |
| Standardize terminology | Rule 7 | Remove synonym confusion |
| Add version numbers and dates | Rule 8 | Prevent deprecated code recommendations |

### Phase 3: Agent Optimization (Week 5-6)
**Impact: Medium. Effort: Medium-High.**

| Fix | Rule | Why Third |
|-----|------|-----------|
| Publish OpenAPI spec | Rule 9 | Enables direct API consumption by agents |
| Add llms.txt and sitemap.xml | Rule 9 | Improves agent discovery |
| Add callouts and safety warnings | Rule 10 | Prevents harmful AI recommendations |
| Add comparison sections | Rule 10 | Answers decision questions |

### Phase 4: Polish (Week 7-8)
**Impact: Medium. Effort: Low.**

| Fix | Rule | Why Last |
|-----|------|----------|
| Add expected outputs to all examples | Rule 4 | Completeness |
| Remove marketing language | Rule 7 | Reduces noise for agents |
| Ensure server-side rendering | Rule 10 | Maximizes crawlability |
| Add multi-language code examples | Rule 4 | Broadens agent coverage |

---

## Scoring Your Documentation

### The GrounDocs Scoring Framework

Each rule is scored 0-100 based on the percentage of pages that pass:

| Score | Color | Meaning |
|-------|-------|---------|
| 80-100 | Green | Passing. Agent-ready |
| 50-79 | Orange | Needs improvement. Some pages work, others don't |
| 0-49 | Red | Failing. Agents get wrong answers from your docs |

Your overall score is a weighted average across all 10 rules.

### Grade Scale

| Grade | Score | What It Means |
|-------|-------|---------------|
| A | 90-100 | Best-in-class. AI agents love your docs |
| B | 80-89 | Strong. Minor improvements needed |
| C | 70-79 | Decent. Several rules need attention |
| D | 60-69 | Below average. Agents struggle with your docs |
| F | 0-59 | Failing. Your docs are invisible to AI agents |

---

## Before and After: A Complete Page Transformation

### Before (Fails 8 of 10 Rules)

\`\`\`markdown
# Authentication

We support several authentication methods. See below for details.

## API Keys

Get your key from the dashboard. Include it in the header:

\\\`\\\`\\\`
curl -H "Authorization: Bearer KEY" https://api.example.com/users
\\\`\\\`\\\`

For OAuth, use the standard flow. See the OAuth section for more info.

Contact support if you have issues.
\`\`\`

**Problems:**
- Generic heading (Rule 2)
- "See below" reference (Rule 1)
- No parameter table (Rule 3)
- No language tag on code block (Rule 4)
- No prerequisites (Rule 5)
- "Contact support" dead end (Rule 6)
- No version info (Rule 8)
- No metadata (Rule 8)

### After (Passes All 10 Rules)

\`\`\`markdown
---
title: "How to authenticate with the API"
description: "Complete guide to API key and OAuth authentication for API v2"
category: "Getting Started"
tags: ["authentication", "api keys", "oauth", "security"]
api_version: "v2"
last_updated: "2025-03-15"
---

# How to authenticate with the API

This guide covers authentication methods for the API. Choose the
method that fits your use case:

- **API keys** — Best for server-to-server integrations and quick starts
- **OAuth 2.0** — Best for production applications acting on behalf of users

## Prerequisites

Before you begin, ensure you have:
- A valid API key (get one at Dashboard > API Keys)
- For OAuth: A registered application (register at Dashboard > OAuth Apps)

---

## How to authenticate with API keys

API key authentication is the simplest method. Use it when:
- You're building a server-side integration
- You need to get started quickly
- You don't need user-specific permissions

### Making authenticated requests

| Parameter | Type | Required | Location | Description |
|-----------|------|----------|----------|-------------|
| Authorization | string | Yes | Header | Bearer token: \\\`Bearer sk_live_xxx\\\` |

\\\`\\\`\\\`bash
export API_KEY="sk_live_xxxxxxxxxxxxx"

curl https://api.example.com/v2/users \\
  -H "Authorization: Bearer $API_KEY"

# Expected response:
# {"users": [{"id": "usr_1", "email": "user@example.com"}]}
\\\`\\\`\\\`

### Authentication errors

#### 401 Unauthorized

**What it means:** Your API key is missing, invalid, or expired.

**How to fix:**
1. Check that you're including the Authorization header
2. Verify your API key is correct (starts with \\\`sk_live_\\\`)
3. Ensure your key format is \\\`Bearer {key}\\\`

#### 403 Forbidden

**What it means:** Your API key is valid but doesn't have
permission for this action.

**How to fix:**
1. Check your key's permissions in the dashboard
2. Request additional scopes if needed

> **Warning:** Never expose API keys in client-side code.
> Use environment variables and keep keys on the server.
\`\`\`

**Improvements:**
- Task-oriented headings (Rule 2)
- Self-contained sections (Rule 1)
- Parameter table (Rule 3)
- Complete code example with language tag and expected output (Rule 4)
- Prerequisites section (Rule 5)
- Error documentation with fixes (Rule 6)
- Consistent terminology (Rule 7)
- Version info and metadata (Rule 8)
- Safety warning callout (Rule 10)

---

## Getting Started Today

1. **Run the GrounDocs audit** on your documentation URL
2. **Review your scores** across all 10 rules
3. **Start with Phase 1** critical fixes for immediate impact
4. **Track your progress** as you move through each phase

The AI economy is here. Documentation optimized for agents isn't a nice-to-have... it's becoming the primary way users discover and integrate your product.

**Ready to see how your documentation scores?** [Get your free agent-readiness audit](/) and find out exactly which rules your docs are violating.`,
  },
]

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug)
}
