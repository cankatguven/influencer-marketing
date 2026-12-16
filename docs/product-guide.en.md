# dubme — User and presentation guide

**For non-technical users and presentation teams**  
Language: English · [Türkçe sürüm](product-guide.tr.md)

If this is your first time opening dubme, start with **2. Quick start** and **4. The ten-minute presentation**. To demonstrate one collaboration from beginning to end, follow **6. An end-to-end campaign**.

The interface is in English. **Bold interface labels** in this guide identify the menus and buttons to look for on screen. Timings are suggested presentation lengths; allow more time if you want to explore the details.

## Contents

1. [What is dubme?](#about)
2. [Quick start and essential controls](#start)
3. [Screen map and main workflow](#map)
4. [The ten-minute presentation](#quick-demo)
5. [From AI opportunity to campaign](#intelligence)
6. [An end-to-end campaign: brand and creator](#campaign)
7. [Ready-made examples and the UGC difference](#examples)
8. [Registering a brand or creator](#registration)
9. [Brand settings, team and subscription](#settings)
10. [AI management, results and statuses](#management)
11. [If you get stuck](#help)
12. [Suggested presentation wording and demo boundaries](#presentation)

<a id="about"></a>
## 1. What is dubme?

dubme is a product demo showing how brands can manage influencer collaborations in a single workspace. It takes a brand from finding a campaign idea for its products through creator selection, communication, content approval and payment.

**The central idea:** AI helps with preparation and review; the brand and creator make decisions directly together. There is no additional agency or platform team that must approve each step.

### Who uses it?

| Person | What do they do? |
| --- | --- |
| Brand owner | Manages the brand, products, subscription, team and permissions. |
| Campaign team | Creates campaigns, selects creators, communicates and reviews content. |
| Finance lead | Reviews payments when delivery and invoice requirements are complete. |
| Creator / influencer | Responds to invitations, reviews agreements, submits scripts and content, and checks payment status. |

Each brand has its own **workspace**. Products, campaigns, team members, appearance, AI credits and decision history belong to that brand. Creators see their own collaborations in a simpler portal.

### Short glossary

| Term | Plain-language meaning |
| --- | --- |
| Creator | An influencer who produces content. The terms refer to the same person throughout this guide. |
| Brief | The campaign instructions: product, objective, message and required deliverables. |
| Script | The creator’s proposed spoken words or scene plan before production. |
| Shortlist | A small group of creators the brand is considering. Shortlisting does not send an invitation. |
| Outreach | Contacting creators, including invitations and follow-up messages. |
| Fixed | A collaboration for an agreed fee. In this demo, the creator publishes the content and adds its link. |
| UGC | Content produced for the brand to use. In this demo, the creator does not need to publish it on their own account. |
| AI credit | A demo usage allowance. Each AI run uses 5 credits. |

<a id="start"></a>
## 2. Quick start and essential controls

Ask the team running the presentation for the application address. For a local setup, it is usually `http://localhost:3000`. If the page does not open, ask the technical team to start the application. Setup instructions are in the [project README](../README.md).

### Two minutes before the presentation

1. Select the **Aurelia** workspace. Click the brand name at the top left to switch brands.
2. Check that you are using the **Owner** role in the user menu at the bottom left. This allows you to demonstrate every step.
3. If you need a clean starting point, use **Presentation guide → Reset presentation data → Reset demo**. **This removes your current demo changes.** Do not reset if you want to keep your edits.
4. Check the AI credit indicator at the bottom left. The initial data includes enough credits for a presentation.
5. Use the same browser, preferably in one tab. Use the application’s controls to switch between brand and creator views.

### Controls you will use frequently

- **Browser Back / Forward:** Return to flow steps, tabs and selected conversations. Campaign forms, message drafts and script drafts are retained in the same tab, including after a refresh. Starting a new campaign opens a separate draft. Closing the tab or using **Reset demo** clears these drafts. Going back does not undo a submitted approval or payment.
- **Brand selector at the top left:** Switch between Aurelia, North Studio and Cosnova.
- **Left navigation:** Main screens. On a phone, open it with the menu icon.
- **Creator view:** Enter the creator portal from the top right.
- **Preview as creator:** Choose a person at the top of the creator portal. Select the person you invited.
- **Brand workspace:** Return from the creator portal to the brand.
- **Open brand review / Open brand payments:** Go directly to the relevant brand review or payment screen.
- **Presentation guide:** Open the in-app presentation route and reset option.

> Creator and role switching are presentation controls. They do not sign in or authenticate real people.

### Initial brands

| Brand | What is it useful for demonstrating? |
| --- | --- |
| Aurelia | Multiple products, ready-made review and payment examples, Fixed and UGC workflows. Recommended for the main presentation. |
| North Studio | Clothing products, a different theme and a Fixed-only preference. Shows that the product is not limited to beauty. |
| Cosnova | The Juicy Lip Oil product, a separate campaign and the Essential personality. Shows brand-specific customization. |

People, campaigns and results in these workspaces are presentation examples.

<a id="map"></a>
## 3. Screen map and main workflow

| Menu | What question does it answer? | What happens here? |
| --- | --- | --- |
| **Overview** | What is happening right now? | See active campaigns, pending work, budget and summary indicators. |
| **Intelligence** | Which product should we focus on, and how? | Select a product and market; turn a reasoned demo analysis into a campaign. |
| **Campaigns** | Where does each collaboration stand? | Create campaigns and manage briefs, creators, outreach and results. |
| **Products** | What are we promoting? | Manage the product catalogue: photo, category, price and approved claims, then plan a campaign around a product. |
| **Creators** | Who could we work with? | Search, filter, inspect profiles, compare creators and build a shortlist. |
| **Messages** | What have we discussed with each person? | Manage campaign conversations and follow-up messages. |
| **Content review** | What needs a decision? | Run demo AI checks and approve or request changes to scripts and content. |
| **Payments** | Whose payment is ready? | Review fees, delivery/invoice status and demo payments. |
| **AI studio** | How is AI helping, and what decisions were made? | Explore assistants, decision history and a brand rule. |
| **Settings** | How does this brand want to work? | Manage brand details, appearance, team, subscription and campaign types. |

### Main workflow diagram

```mermaid
flowchart TD
    A["Brand: analyze product and opportunity"] --> B["Brand: prepare brief and creator list"]
    B --> C["Brand: review and send invitation"]
    C --> D{"Does the creator accept?"}
    D -->|"No"| E["Collaboration declined"]
    D -->|"Yes"| F["Creator: confirm agreement"]
    F --> G["Creator: prepare and submit script"]
    G --> H{"Does the brand approve the script?"}
    H -->|"Changes needed"| G
    H -->|"Yes"| I["Creator: upload and submit content"]
    I --> J{"Does the brand approve the content?"}
    J -->|"Changes needed"| I
    J -->|"Yes"| K{"Campaign type"}
    K -->|"Fixed"| L["Creator: add published link"]
    K -->|"UGC"| M["Approved content counts as delivered"]
    L --> N["Creator: provide payment and invoice details"]
    M --> N
    N --> O["Brand: approve demo payment"]
    O --> P["Review results and completed work"]
```

In words: **Idea → Brief → Creator → Invitation → Agreement → Script → Content → Publication or delivery → Payment.** Scripts and content can return to the creator for revisions before brand approval.

Diagrams use Mermaid. Markdown viewers that support Mermaid display them visually. If your reader does not support it, the short explanation below each diagram describes the same workflow.

<a id="quick-demo"></a>
## 4. The ten-minute presentation

This route uses **different ready-made examples** to demonstrate the product quickly, rather than completing every step from scratch. Tell the audience that the examples involve different creators. For one continuous collaboration, use section 6.

| Time | Screen and action | Point to explain |
| --- | --- | --- |
| 1 min | Open Aurelia’s **Overview**. | “The brand follows all its work from one place.” |
| 2 min | In **Intelligence**, select Cloud Soft Moisturizer and Germany; run **Analyze opportunity**. Open the supporting evidence. | “The recommendation is more than a trend percentage: it connects the product, a creative idea and local creator examples.” |
| 1 min | Choose **Turn this into a campaign → Continue**. Show the prefilled brief. Use **Save draft** if you want to keep it. | “The analysis becomes a campaign plan without rewriting its rationale, and the brand can edit it.” |
| 2 min | In **Content review**, open The daily rituals edit / Maya Chen’s script. Run **Run script check**, then demonstrate approval or revisions. | “AI checks the details; the brand makes the decision.” |
| 1 min | Open **Creator view**, select the relevant creator and open the same campaign. | “The brand’s decision changes the creator’s next task.” |
| 1 min | In **Payments**, open **Review & pay** for The daily rituals edit / Emma Wilson. | “Payment can be reviewed once delivery and the invoice are ready.” |
| 1 min | Change the theme in **Settings → Appearance**, then switch to North Studio. | “Each brand has its own products, work and appearance.” |
| 1 min | Show **AI studio → Decision history**. | “Recommendations and decisions can be traced.” |

If you only want to show a payment or approval dialog, leave it with **Cancel** or **Keep reviewing**. Confirming changes the example’s actual demo status; reset the demo if you want to show the same starting point again.

<a id="intelligence"></a>
## 5. From AI opportunity to campaign

### How to use it

1. Open **Intelligence**.
2. Select a product card.
3. Choose a market under **Plan for a market**.
4. Click **Analyze opportunity** and wait for the analysis to finish.
5. Read the three main areas: **WHY NOW**, **THE CREATIVE DIRECTION**, **THE RIGHT PEOPLE**.
6. Inspect the supporting information under **What supports this direction**.
7. Read the small test proposed under **Our recommendation**.
8. If it makes sense, choose **Turn this into a campaign**.

### How to interpret the result

| Information shown | What does it mean? |
| --- | --- |
| For example, **+22%** | An illustrative 30-day interest change in the catalogue. It is not a measurement of German sales or local demand. |
| **Rank 2 of 3** | Second among products with a sample measurement, ranked by interest change. It does not mean “the second-best selling product.” |
| Creative direction | A suggested story based on product attributes: texture and feel for moisturizer, or outfits and fit for clothing. |
| Local creator examples | Demo creators in the selected country and relevant/adjacent category. A creator’s country does not prove that their entire audience lives there. |
| **Directional** | There is sample support for an initial test idea, without a claim of certain commercial results. |
| **Limited evidence** | Interest, product information or relevant creator coverage is incomplete. Further validation is suggested. |

Newly added products may have no measured interest yet. This is normal: the system does not invent a growth percentage for every new product. With only one measured product, it does not provide a comparative ranking. A negative signal leads to validation advice rather than a recommendation for wider investment.

### What moves into the brief?

```mermaid
flowchart LR
    A["Product + target market"] --> B["AI demo analysis"]
    B --> C["Rationale + creative direction + evidence"]
    C --> D["Brand chooses to create a campaign"]
    D --> E["Editable brief draft"]
    E --> F["Brand reviews and approves"]
```

In words: **Analysis → Brand selection → Editable brief → Human approval.** The product and market are selected automatically. The rationale, creative direction, proposed test and supporting information are added to the brief. Saving the campaign also preserves its analysis context.

**Important:** Changing the product or market during campaign creation clears the current brief. The previous analysis is not applied to the wrong product or market. Generate a brief for the new context. **Generate brief** replaces the existing text; copy any manual edits you want to keep before generating again.

The question area lower on the page offers sample answers about budget, creators and markets. It uses the selected product/market context to produce demo responses; it is not an unrestricted research or chat service.

<a id="campaign"></a>
## 6. An end-to-end campaign: brand and creator

Allow approximately **20–25 minutes**. You will complete one new **Fixed** campaign. Use **Aurelia** as the brand, **Daily Glow Serum** as the product, **United Kingdom** as the market and **Maya Chen** as the creator.

### Step 1 — Choose the idea · Brand

In **Intelligence**, select Daily Glow Serum and United Kingdom. Choose **Analyze opportunity → Turn this into a campaign**.

**Expected result:** Campaign creation opens with the product, market, a suggested name and a brief draft.

### Step 2 — Set the campaign terms · Brand

In **The essentials**:

- **Campaign name:** Enter `Presentation — Daily Glow` so you can find it easily.
- **Featured product:** Daily Glow Serum.
- **Campaign format:** Fixed-fee collaboration.
- **Target market:** United Kingdom.
- **Total budget (EUR):** For example, 12,000. It must cover the combined fees of selected creators.
- Review the start/end dates and **Deliverables per creator**. Example: `1 Instagram Reel + 2 Stories`.

Choose **Continue**. The end date cannot be earlier than the start date.

### Step 3 — Review the brief · Brand

In **Your creative brief**, read the transferred text. If you changed the campaign name or deliverables, use **Generate brief** to refresh it with the current details, then make your edits.

Open **The opportunity behind this brief** to show the supporting information. Add your own sentence, such as “Film in natural daylight.” Then choose **Approve brief & continue**.

**Expected result:** The brand has approved the instructions. No creator invitation has been sent yet.

### Step 4 — Select a creator · Brand

**The right creators → Find matches** sends the campaign, brand and product context to the configured matching service. Review the returned real profiles, select creators and enter suggested fees. See the README for live verification status. To follow this guide’s Maya scenario, select **Maya Chen** from the existing demo list without running matching.

Choose **Approve shortlist**. On the last screen, check the campaign details, the targets and rules from the brief, the selected creators and the budget. **View full brief** shows the whole text and **Edit** opens the matching step. Targets, deliverables, timeline and budget split only appear if the brief states them; the other sections open under **More from the brief**. Check the confirmation box and choose **Create campaign**; if anything changes after that, you are asked to approve again.

**Expected result:** The campaign exists and the creator list is ready. Outreach is a separate next step.

### Step 5 — Prepare the invitation · Brand

Open the campaign’s **Outreach** tab:

1. Choose Email, WhatsApp or Instagram DM.
2. Use **Draft a personal invitation** to create the message draft.
3. Edit the message and choose **Review invitations** for the personalized preview.
4. Check the fee, deliverables and recipient.
5. Choose **Approve terms & send 1 invitations** to send the demo invitation. The number changes with the selected recipient count.

**Expected result:** Maya’s status becomes **Invitation sent**. The message appears in the demo conversation. No real email or social message is sent.

### Step 6 — Accept the invitation · Creator

Open **Creator view** at the top right. Select Maya Chen in **Preview as creator**, then open `Presentation — Daily Glow`.

Show the fee, deliverables and date, then walk through the whole brief: ideas, rules, process and terms. Creators cannot accept before they confirm that they have read it. Check the box and choose **Accept invitation**. On the agreement screen, enter Maya Chen in **Your full name**, check the consent box and choose **Confirm agreement & continue**.

**Expected result:** The script preparation step opens. No real electronic signature is created.

Alternatively, **Not this time** declines the invitation. Accept it in this scenario if you want to complete the main demonstration.

### Step 7 — Prepare the script · Creator

Use **Help me get started** to generate a sample script. Read it, then run **Check my script**. Show the checks concerning the product name, advertising disclosure, call to action and claims. The draft is built from the campaign’s brief.

The **AI assistant** below the task offers questions that fit each step, from the invitation to payment. For example, choose **Give me an opening line**, then **Use this** to place it in the script. **Give me feedback on my script** looks at the opening, ad label, product name, wording and length; **Give me feedback on my content** compares the attached file’s size and length with the brief, and does not judge the picture itself. Creators can also type their own question. Answers come from the campaign’s brief and terms; no live language model is used. While the brand reviews it, the sent script stays readable in the middle of the page.

Choose **Send for brand review**.

**Expected result:** The creator waits for review, and a new script review appears for the brand.

### Step 8 — Approve or request changes · Brand

Use **Open brand review** to reach the relevant submission. Run **Run script check**.

- To proceed directly, choose **Approve script → Confirm approval**.
- To demonstrate revisions, enter “Make the opening more personal and show the product texture in natural light” under **A note for your creator**. Choose **Request changes → Send feedback**.

If you requested changes, return through **Creator view → Maya → the same campaign**. Show the feedback, edit the script and choose **Resubmit script**. Return to the brand and approve the new version.

**Expected result:** Script approval unlocks content upload for the creator. Revisions move directly between the brand and creator.

### Step 9 — Submit and approve content · Creator → Brand

On the creator side:

1. Use **Choose your content** to upload an image/video, or **Or use demo content** for a faster presentation.
2. Click **Send content for review**.

On the brand side, follow **Open brand review → Run content check → Approve content → Confirm approval**. Content can also return for revision through **Request changes**.

**Expected result:** A Fixed campaign moves to the published-link step. If using your own file, the demo limit is 25 MB per file.

### Step 10 — Add the published link · Creator

Return to the same creator and campaign. Choose **Use a sample post link**, then **Share published link**.

**Expected result:** The content reaches **Published**. The sample link is not intended to open a real post or publish anything on your social account.

### Step 11 — Complete payment details · Creator

Choose **Fill with sample details → Submit payment details**. This fills in the creator name, demo payment reference and invoice reference.

**Expected result:** The brand can review payment. Do not enter real bank or identity information; sample details are sufficient for this presentation.

### Step 12 — Complete payment and close the campaign · Brand

Use **Open brand payments** or open **Payments**. On the correct campaign/creator row, choose **Review & pay → Approve demo payment**.

Show **Paid** in the creator’s **My payments** view or in the same collaboration. On the brand side, return to the campaign and inspect **Results**. Once every participant is paid or has declined, use **Actions → Complete campaign** to close it; there must be at least one participant.

**Expected result:** One collaboration has progressed through connected steps from the initial idea to payment.

<a id="examples"></a>
## 7. Ready-made examples and the UGC difference

The following statuses describe the **initial/reset data**. They may change after you interact with the demo.

| Brand / campaign | Creator | Starting point | What to demonstrate |
| --- | --- | --- | --- |
| Aurelia / The daily rituals edit | Maya Chen | Script in review | Script checks, approval and revisions. |
| Aurelia / The daily rituals edit | Sofia Laurent | Content in review | Content checks and approval. |
| Aurelia / The daily rituals edit | Emma Wilson | Published, payment details ready | A quick payment example through Review & pay. |
| Aurelia / A softer kind of winter | Maya Chen | Invitation sent | Accepting or declining an invitation. |
| Aurelia / A softer kind of winter | Amira Hassan | Content needed | UGC delivery without requesting a published link. |
| North Studio / Everyday, considered | Leo Martins | Invitation sent | A different brand and a clothing collaboration. |
| Cosnova / A little more gloss | Sofia Laurent | Invitation sent | A separate brand, lip oil product and appearance. |

### Demonstrate UGC in three minutes

1. Open **Creator view → Preview as creator: Amira Hassan**.
2. Open **A softer kind of winter**.
3. Choose **Or use demo content → Send content for review**.
4. Follow **Open brand review → Run content check → Approve content → Confirm approval**.
5. Return to the creator. Show that payment details are available without entering a published link.
6. Choose **Fill with sample details → Submit payment details**. The brand can then approve payment.

**Fixed:** Approved content → creator’s published link → invoice → payment.  
**UGC:** Approved content delivery → invoice → payment.

**Performance:** A base fee plus commission on confirmed sales (10% unless you change it). The steps are the same as for a Fixed campaign, and both the fee and the commission appear in the approval, the invitation and the agreement. Codes, shop sales and commission payouts are not tracked in this demo.

<a id="registration"></a>
## 8. Registering a brand or creator

### New brand

Use the option to create a new workspace in the top-left brand menu, or add `/onboarding` to the application address.

```mermaid
flowchart LR
    A["Brand and owner details"] --> B["Appearance and campaign types"]
    B --> C["Demo subscription plan"]
    C --> D["New workspace"]
    D --> E["Add products and brand information"]
    E --> F["Start analysis or a campaign"]
```

In words: **Register → Choose preferences → Select a plan → Add products → Start working.**

Complete **Your brand**, **Your way** and **Your plan**. A new brand opens with empty product and campaign lists. Add its first product on the **Products** page and its brand information in **Settings → Brand**. It is normal for the new workspace to have no existing customer work.

Plan selection creates a demo subscription; no card is charged.

### New creator

Add `/creator/join` to the application address. Enter a name, email and optional social handle. Choose **Continue with email**, then use the demo sign-in link shown on screen.

No Instagram or TikTok connection is required. No real email is sent. Registration previews the portal using the sample creator’s collaborations; it does not create a new live social profile. Agreement and payment details are requested at the relevant stages as a collaboration progresses.

<a id="settings"></a>
## 9. Brand settings, team and subscription

### Brand — Brand

Edit the brand name, industry, markets and **Brand knowledge** here. Products live on their own **Products** page. Brand knowledge is a short description of the brand’s voice and important guidelines.

Example: “Use simple, friendly language. Show the product in natural light. Avoid unsupported clinical claims.”

New AI briefs use current brand and product information. Previously saved briefs and analyses are not automatically rewritten.

### Appearance — Appearance

There are six brand personalities: **Essential** (the default that suits any industry), **Ritual** (beauty & wellness), **Atelier** (fashion & lifestyle), **Circuit** (technology & electronics), **Kinetic** (sports & fitness) and **Harvest** (food, drink & hospitality). Each brings its own fonts, shape language, headline and button character and hero artwork; there is no separate font picker. The personality matching the brand’s industry is marked “Suggested”.

**Light / Dark / System** mode is a personal preference that applies across every workspace and can also be toggled with the moon/sun icon in the top bar.

The personality changes the overall interface, including typography, shapes, page backgrounds, cards, charts, menus and the creator view. Success, warning and error colours retain their meaning. The choice belongs to the selected brand; other brands keep their own appearance.

### Team — Team & access

Create a member, select a role or custom permissions, and choose **Save team member**. Members can be edited or deactivated. Invitation/registration actions do not send real emails in this demo.

| Default role | Main scope |
| --- | --- |
| Owner | All brand actions and settings. |
| Campaign manager | Campaign management, content reviews and outreach. |
| Finance | Payment actions. |
| Viewer | Viewing only; cannot make changes or run AI. |

When custom permissions are assigned, those permissions determine what the person can do. During the presentation, switch roles through the bottom-left user menu: for example, show editing controls becoming unavailable for Viewer. Return to **Owner** before continuing the main workflow.

### Subscription — Plans & billing

**Starter**, **Growth** and **Scale** display sample prices, AI credit allowances and team seats. Plan changes can be confirmed. These are demo plans, not a published commercial offer or a real charge.

### Campaign preferences — Campaign preferences

Enable or disable Fixed, Performance and UGC for each brand. At least one type remains enabled. This changes the options for new campaigns; it does not delete existing campaigns.

<a id="management"></a>
## 10. AI management, results and statuses

### Where does AI help?

| Stage | AI assistance | Who decides? |
| --- | --- | --- |
| Opportunity | Connects products, interest and creator examples. | The brand chooses whether to start a campaign. |
| Brief | Drafts the campaign instructions. | The brand edits and approves. |
| Matching | Suggests creator candidates. | The brand selects the shortlist. |
| Outreach | Drafts an invitation or follow-up message. | The brand reviews and sends it. |
| Script / content | Shows checks against demo rules. | The brand approves or requests changes. |
| Finance | Helps review records that are eligible for payment. | A user with finance permission approves payment. |

A short waiting state appears while AI runs. Let one operation finish before starting another. Assistants can be paused under **AI studio → Agents**; a paused assistant cannot perform its related operation. Cards introduce the different areas of assistance; each card does not represent a separate, independent production service.

**Decision history** shows actions and decision reasons. Under **Learning & rules**, provide a reason and select **Approve rule** to accept the proposed rule. This adds a personal-experience language check to subsequent script checks. It does not train a live AI model.

### How should results be presented?

**Overview**, **Intelligence** and campaign **Results** show reach, engagement, content delivery and fees. Relevant screens offer CSV exports.

These indicators illustrate demo progress. Reach and engagement are not proof of sales. Do not treat catalogue interest growth and campaign performance as interchangeable measures.

### There are two separate status levels

**Campaign status:** Draft, Active, Paused, Completed or Archived.  
**A creator’s stage within a campaign:** Invitation sent, Script in review, Content needed, Ready to publish, Paid, and similar stages.

An Active campaign can have creators at different stages. Maya may be waiting for script approval while Emma is ready for payment.

- **Draft:** Preparation is still underway. Once the brief and shortlist are approved, use **Actions → Start campaign**.
- **Active:** Collaboration steps can proceed.
- **Paused:** Actions are paused; reopen them with **Resume campaign**.
- **Completed / Archived:** Collaboration and payment actions are not available.
- **Complete campaign:** Requires at least one participant, and every participant must be Paid or Declined.

<a id="help"></a>
## 11. If you get stuck

| Situation | What to check |
| --- | --- |
| I cannot find the campaign. | Is the correct brand selected? Is a campaign filter narrowing the list? Have you selected the right person in creator view? |
| The new campaign is missing from the creator portal. | A shortlist is not an invitation. Send the invitation from the outreach preview. |
| A button is disabled or a permission message appears. | Return to Owner, check that the campaign is Active, and complete the required fields. |
| AI will not run. | Are at least 5 credits available? Is the relevant assistant enabled in AI studio? Is another AI operation still running? |
| Intelligence is empty for a new brand. | Add a product on the Products page. |
| The analysis says Limited evidence. | This is not an error. There is insufficient sample support for that market or product. |
| An opportunity link does not open in another brand. | The analysis belongs to its original brand. Return to that workspace or run a new analysis. |
| Changing product/market cleared my brief. | The draft is cleared to prevent old reasoning being used in the wrong context. Generate a new brief. |
| Content review appears empty. | Has the creator submitted the script/content? Are the Needs review tab and campaign filter correct? Approved items leave the pending list. |
| Approval does not complete. | Use Confirm approval in the dialog. Flagged checks may require an approval reason; a revision needs feedback. |
| Payment is unavailable. | Is delivery/publication complete? Has the creator submitted payment and invoice details? Do you have Finance or Owner permission? Is the campaign Active? |
| A published link is rejected. | Use a sample post link. Manually entered links must use HTTPS and a supported Instagram/TikTok/YouTube address. |
| Earlier changes are still present when I start again. | Changes are retained in the same browser. Reset through Presentation guide for a clean presentation. |
| Another device does not show the same changes. | The demo does not synchronize across devices and users. Use the same browser. |

<a id="presentation"></a>
## 12. Suggested presentation wording and demo boundaries

### A thirty-second introduction

> “dubme is designed to help brands manage influencer collaborations from the initial idea through to payment in one workspace. AI helps with product and campaign preparation; the brand selects creators and manages communication and approvals directly. Each brand can define its own team, appearance and way of working. Creators get a simpler experience focused on the task they need to complete next.”

### Transitions between screens

- **Intelligence:** “We can see not just which product has rising interest, but why and how we could test it.”
- **Brief:** “The reasoning behind the idea carries through into the campaign instructions.”
- **Creator portal:** “We do not ask creators for every detail upfront; information is requested when it becomes relevant.”
- **Content review:** “AI helps with checks; the brand owns the approval and revision decisions.”
- **Payments:** “Once delivery and invoicing are complete, both sides can follow the payment status.”
- **Settings:** “Different brands have their own workspaces, rather than sharing one customer’s fixed structure.”

### What can we demonstrate as working functionality?

Product/brand selection, campaign creation and editing, invitation statuses, script and content revisions, file upload, published-link recording, payment status, theme/role switching and persistence after a page refresh all work in the application.

### What should not be presented as a live service?

- Brief, intelligence, script and content analyses use sample data. Campaign matching calls a separate service; see the README for live verification status. There is no live market research feed or HypeAuditor connection.
- Messages, emails, WhatsApp and Instagram sends are in-app simulations.
- Subscription, payment and agreement steps do not create real charges, bank transfers or legal electronic signatures.
- Video checks do not analyze actual footage or audio; they use the demo script and submission context.
- Role and brand switching demonstrate workflow behaviour, not a real multi-user authentication system.
- Photos, people and performance values are illustrative. Do not present them as actual customer results or relationships.

After dependencies are installed, the mock campaign flows can be presented offline with local photos and fonts. Creators → Discover opens with an empty search field and local demo profiles, without making an API request. Explicit searches use saved results first, then Creator Lookup when needed. It uses 12-profile infinite-scroll batches (surplus records from the provider’s fixed 10-profile pages are buffered), card/list skeletons and a 72-hour browser cache. Quota or network errors preserve live results and offer clearly labelled local demo creators in the same grid, with pagination errors below the results. Resetting the presentation also clears these temporary discovery results. Live search requires internet access and a server-side `CREATORLOOKUP_API_KEY`. Live profiles can be added to shortlists and campaigns; selections are stored only in resettable local demo data. Nothing is written to the provider. Search shows platform verification, but does not provide fees, audience quality or brand fit, so a campaign fee must be entered separately. Some report dates are fixed to the example scenario; new action records show their execution time. The mock flows need no real social account or bank details.
