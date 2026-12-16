import type { CreatorBriefContent } from "@/domain/creator-brief";

/**
 * What creators read before they accept a sample campaign. Budgets, targets and creator
 * criteria stay with the brand, so nothing of that kind belongs in this file.
 */
export const creatorBriefs: Record<string, CreatorBriefContent> = {
  // From "essence_creator_brief_visual.pdf", an unofficial sample. The pictures are AI concepts.
  "essence-big-lash-energy": {
    greeting: {
      title: "Hey, beauty bestie!",
      text: "We’re excited to have you on board! Together, we want to celebrate big lashes, big confidence and affordable beauty. Bring the campaign to life in your own unique way.",
    },
    goal: "Show your community how Lash PRINCESS completes your look. Think best-friend recommendation, not a traditional ad. Choose a direction that feels natural to you.",
    product:
      "Dramatic volume and length, a false-lash effect and a specially shaped conical fibre brush. Big impact without the big price tag.",
    ideas: [
      { title: "The Lash Challenge", text: "One eye with mascara, one without. Film your own real results.", image: "idea-1" },
      { title: "GRWM", text: "Take your community through your everyday makeup routine.", image: "idea-2" },
      { title: "Big Lash Transformation", text: "Show how mascara completes your look.", image: "idea-3" },
      { title: "Beauty on a Budget", text: "Create a high-impact look with affordable products.", image: "idea-4" },
    ],
    ideasNote:
      "Pictures are AI-generated moodboard references, not real results or proof of product performance. Use your own unfiltered footage.",
    deliverables: [
      ["Hero video", "1 TikTok or Instagram Reel"],
      ["Video length", "15–45 seconds"],
      ["Instagram Stories", "3 frames"],
      ["Format", "Vertical, 9:16"],
      ["Language", "German"],
      ["Draft submission", "5 working days before publication"],
      ["Publication date", "To be agreed"],
    ],
    musts: [
      "Show the product and packaging clearly.",
      "Mention essence and the full product name.",
      "Show the actual application and a clear close-up of your lashes before and after.",
      "Use natural lighting where possible and share your genuine experience.",
      "Clearly disclose the paid partnership in line with applicable requirements.",
      "Tag @essence_cosmetics, subject to market-specific confirmation.",
    ],
    avoid: [
      "False lashes or lash extensions in product performance demonstrations.",
      "Beauty filters that alter the appearance of your lashes.",
      "Unapproved or exaggerated product claims.",
      "Prominent competitor products.",
      "Copyrighted music without appropriate commercial usage rights.",
      "Offensive, discriminatory or inappropriate content.",
    ],
    caption: {
      text: "Big lash energy unlocked! Who needs falsies when you’ve got Lash PRINCESS?",
      hashtags: "#essencecosmetics #LashPrincess #BigLashEnergy #AffordableBeauty",
      note: "Adapt the caption to your own voice and include the required advertising disclosure.",
    },
    approval:
      "Share your draft video, caption and story frames before publishing. Feedback will focus on product accuracy, campaign requirements and brand alignment.",
    steps: [
      { title: "Create", text: "Film content in your own style." },
      { title: "Submit", text: "Send drafts at least 5 working days before publication." },
      { title: "Approve", text: "Receive feedback and final approval before posting." },
      { title: "Publish", text: "Post on the agreed date with the required disclosure." },
      { title: "Report", text: "Share reach, views, engagement and available audience metrics within 7 days of publication." },
    ],
    partnership:
      "Publication dates, paid amplification permissions and any exclusivity requirements will be agreed separately in your creator contract.",
    productImage: "product",
    pdfPages: 4,
  },
  "essence-juicy-season": {
    goal: "Show that choosing a gloss is half the fun. We want people to swatch along, pick a side and send the video to the friend who already owns five.",
    product: "An ultra-shiny gloss with a sheer coverage that fits all skin tones. The non-sticky texture glides on smoothly and leaves lips soft and juicy, with a fruity scent. The slanted tip makes it easy to apply.",
    audience: "Gen Z who treat make-up as play and share their finds with friends.",
    tone: "Quick, colourful and a little silly.",
    ideas: [
      { title: "Swatch roulette", text: "Three shades on one arm, in daylight. Let a friend choose the winner." },
      { title: "Pocket check", text: "Empty the bag on camera and show what always comes along." },
      { title: "Shade for the mood", text: "One shade for the coffee run, one for class, one for tonight." },
    ],
    musts: [
      "Three shades swatched in daylight",
      "Product and pack clearly visible",
      "Your personal favourite, and a question to your audience",
      "#ad at the beginning",
    ],
    avoid: [
      "Plumping claims",
      "Filters that change the colour",
      "Competitor products in the shot",
    ],
    dates: [
      ["Scripts and approvals", "24 Nov – 4 Dec"],
      ["Production and content review", "1 Dec – 12 Dec"],
      ["Publishing and reporting", "9 Dec – 18 Dec"],
    ],
  },
  "essence-glossy-glaze": {
    goal: "Turn a lipstick into a small moment between two friends. One chooses, the other wears it, and nobody sees the result before the reveal.",
    product: "A glossy lipstick with a high colour pay-off and a high-shine, glazed finish. Its buttery-soft texture melts onto the lips and feels comfortable to wear without drying them out.",
    audience: "Friends who get ready together, in person or on a call.",
    tone: "Warm, teasing and honest.",
    ideas: [
      { title: "Blind pick", text: "Choose for each other with eyes closed, then reveal both looks." },
      { title: "Same shade, two faces", text: "One shade on both of you, in the same light." },
      { title: "Getting ready call", text: "A video call before going out, and one last opinion." },
    ],
    musts: [
      "Two people on camera, both happy to be filmed",
      "Every shade shown on both of you in the same light",
      "The glazed finish up close",
      "#ad at the beginning",
    ],
    avoid: [
      "Comments on looks that could hurt",
      "Filters that change the colour",
      "Claims beyond the product page",
    ],
    dates: [
      ["Scripts and approvals", "14 Dec – 25 Dec"],
      ["Production and content review", "21 Dec – 1 Jan"],
      ["Publishing and reporting", "29 Dec – 8 Jan"],
    ],
  },
  "essence-nail-palette": {
    goal: "Show how easy it is to play with many shades at once. A manicure does not need to be perfect to be shared.",
    product: "A vegan nail polish with a short list of ingredients, free of microplastic particles. It is easy to apply thanks to its broad double-touch brush, and the first coat is ready to shine in 40 seconds.",
    audience: "Home manicure fans who want colour without the pressure.",
    tone: "Relaxed, playful and patient.",
    ideas: [
      { title: "Sunday palette", text: "Four or more shades, a series in the background, no plan." },
      { title: "One finger, one mood", text: "Give each finger a colour and a reason." },
      { title: "Two real coats", text: "First coat, second coat, finished look. Nothing hidden." },
    ],
    musts: [
      "At least four shades",
      "Two real coats",
      "The finished look in daylight",
      "#ad at the beginning",
    ],
    avoid: [
      "Nail extensions without saying so",
      "Claims about nail health",
      "Competitor products in the shot",
    ],
    dates: [
      ["Scripts and approvals", "11 Oct – 23 Oct"],
      ["Production and content review", "20 Oct – 1 Nov"],
      ["Publishing and reporting", "28 Oct – 8 Nov"],
    ],
  },
  "catrice-soft-glam": {
    goal: "Let the finish speak for itself. Natural light and real skin show what Soft Glam Filter Fluid does, and leave room for each creator’s way of wearing it.",
    product: "A softly tinted, illuminating fluid for a soft-focus, radiant complexion. Wear it on its own, under or over make-up, or as a targeted highlight. With vitamin E and squalane.",
    audience: "People who like a polished look and want to see texture before they buy.",
    tone: "Polished, calm and never exclusive.",
    ideas: [
      { title: "Window light", text: "One take by a window. Turn towards the light and hold." },
      { title: "Three ways to wear it", text: "Alone, under foundation, or as a highlight." },
      { title: "Freckles stay", text: "Show what still shines through, and why you like it." },
    ],
    musts: [
      "Bare skin at the start",
      "Natural light and no camera filter",
      "How you like to wear it",
      "#ad at the beginning",
    ],
    avoid: [
      "Skincare claims",
      "Coverage claims",
      "Retouching or smoothing",
    ],
    dates: [
      ["Scripts and approvals", "24 Nov – 4 Dec"],
      ["Production and content review", "1 Dec – 12 Dec"],
      ["Publishing and reporting", "9 Dec – 18 Dec"],
    ],
  },
  "catrice-endless-matte": {
    goal: "Prove that one shade can carry very different looks. The colour stays the same, the person wearing it decides the rest.",
    product: "A liquid lipstick with a comfortable, matte texture and a high colour payoff. Long-lasting and non- transfer, without making lips feel dry or sticky.",
    audience: "Style-led make-up fans in the United Kingdom who dress for the mood.",
    tone: "Confident, expressive and simple.",
    ideas: [
      { title: "Blazer, denim, bare", text: "Three outfits, one shade, clean transitions." },
      { title: "Colour first", text: "Start with the lips and build the rest around them." },
      { title: "Last one out", text: "The getting-ready ritual, with lipstick as the final step." },
    ],
    musts: [
      "One shade in three looks",
      "Application on camera",
      "Comfort described as your own experience",
      "#ad at the beginning",
    ],
    avoid: [
      "Wear-time promises of your own",
      "Filters that change the colour",
      "Busy edits that hide the shade",
    ],
    dates: [
      ["Scripts and approvals", "24 Nov – 4 Dec"],
      ["Production and content review", "1 Dec – 12 Dec"],
      ["Publishing and reporting", "9 Dec – 18 Dec"],
    ],
  },
  "catrice-baked-blush": {
    goal: "Show the pleasure of building colour slowly. Each layer gets its own pause, so viewers can stop where it feels right for them.",
    product: "Blush and highlighter in one, with a soft, luminous finish. The velvety- smooth, feather-light texture blends effortlessly, and fine luminous pearls add a buildable glow.",
    audience: "Make-up users who want a soft glow and simple guidance.",
    tone: "Soft, precise and encouraging.",
    ideas: [
      { title: "Pause after each layer", text: "One, two, three. Hold still after each and compare." },
      { title: "Placement map", text: "Cheekbone, apple or nose. Show where and say why." },
      { title: "Texture study", text: "The baked surface, the brush and the pearls up close." },
    ],
    musts: [
      "Each layer shown on its own",
      "Where you place it and why",
      "Texture up close",
      "#ad at the beginning",
    ],
    avoid: [
      "Filters or smoothing",
      "Music we cannot license for reuse",
      "Claims beyond the product page",
    ],
    dates: [
      ["Scripts and approvals", "17 Dec – 29 Dec"],
      ["Production and content review", "26 Dec – 7 Jan"],
      ["Publishing and reporting", "4 Jan – 15 Jan"],
    ],
  },
  "catrice-hyper-lash": {
    goal: "Bring coloured mascara into everyday life with one simple comparison. Two shades, two eyes, one honest opinion.",
    product: "A lengthening and volumising mascara for defined, eye-catching lashes. The fibre brush coats each lash from root to tip for a buildable effect, natural or dramatic, without clumping.",
    audience: "Curious make-up fans who are ready for a small change.",
    tone: "Bold, direct and friendly.",
    ideas: [
      { title: "Split look", text: "A different shade on each eye, in one steady close-up." },
      { title: "Work or dinner", text: "Give each shade its own moment of the day." },
      { title: "Let them vote", text: "Ask the audience to choose, then wear the winner." },
    ],
    musts: [
      "Two shades, one on each eye",
      "First and second coat",
      "Which one feels like you",
      "#ad at the beginning",
    ],
    avoid: [
      "False lashes or lash inserts",
      "Filters",
      "Comparisons with other brands",
    ],
    dates: [
      ["Scripts and approvals", "5 Oct – 17 Oct"],
      ["Production and content review", "13 Oct – 26 Oct"],
      ["Publishing and reporting", "22 Oct – 2 Nov"],
    ],
  },
  "inao-bright-mornings": {
    goal: "Give Bright Sense a place in a real morning. Not a twelve-step routine, just five minutes that set the mood for the day.",
    product: "A face serum for dry, dull or uneven skin that combines hyaluronic acid with AHA and vitamin C. The fast- absorbing formula is made for layering and leaves the complexion glowing.",
    audience: "Skincare fans who care about how a routine feels, not only what it does.",
    tone: "Joyful, caring and down to earth.",
    ideas: [
      { title: "Five-minute timer", text: "Start a timer and take us through your real morning." },
      { title: "Texture in morning light", text: "Two pumps, one close-up, no rush." },
      { title: "Refill day", text: "Show the refill and how it fits into your routine." },
    ],
    musts: [
      "Texture up close",
      "Name the 2% vitamin C",
      "Mention the refill",
      "#ad at the beginning",
    ],
    avoid: [
      "Treatment or medical claims",
      "Before-and-after promises",
      "Filters on skin",
    ],
    dates: [
      ["Scripts and approvals", "24 Nov – 4 Dec"],
      ["Production and content review", "1 Dec – 12 Dec"],
      ["Publishing and reporting", "9 Dec – 18 Dec"],
    ],
  },
  "inao-dewy-drop": {
    goal: "Show self-care that travels. One pouch, a few favourite things and a quiet moment in the middle of a full day.",
    product: "An intensely hydrating serum with hyaluronic acid, magnesium and sodium PCA. It replenishes the skin’s moisture drop by drop for a smoother, healthy look, and combines with any product.",
    audience: "Commuters, travellers and desk workers in the United Kingdom.",
    tone: "Cosy, real and unhurried.",
    ideas: [
      { title: "Pack with me", text: "Build the pouch piece by piece and say why each thing is in it." },
      { title: "Two quiet minutes", text: "The moment you use it, with the sounds around you." },
      { title: "Desk reset", text: "Dry office air, one little blue bottle." },
    ],
    musts: [
      "The pouch and what is inside",
      "The moment you use the serum",
      "Dropper and texture visible",
      "#ad at the beginning",
    ],
    avoid: [
      "Treatment claims",
      "Other skincare brands in the pouch",
      "Music we cannot license for reuse",
    ],
    dates: [
      ["Scripts and approvals", "24 Nov – 4 Dec"],
      ["Production and content review", "1 Dec – 12 Dec"],
      ["Publishing and reporting", "9 Dec – 18 Dec"],
    ],
  },
  "inao-barrier-bae": {
    goal: "Place Barrier Bae at the end of the day, when nothing else has to happen. The cream is the full stop, not the headline.",
    product: "A rich, buttery face cream for normal to dry skin. Ceramides, bakuchiol and shea butter help to protect and maintain the skin barrier, so skin feels supple and even.",
    audience: "People with normal to dry skin who enjoy a rich texture in the colder months.",
    tone: "Soft, slow and kind.",
    ideas: [
      { title: "Lights down", text: "Follow the evening from the last message to the last step." },
      { title: "This much", text: "Show the amount you use and how it melts in." },
      { title: "Night in, not out", text: "Cancelled plans, good music, rich cream." },
    ],
    musts: [
      "The amount you use",
      "Texture on your skin",
      "Cream as the last step",
      "#ad at the beginning",
    ],
    avoid: [
      "Medical or healing claims",
      "Promises about skin conditions",
      "Filters on skin",
    ],
    dates: [
      ["Scripts and approvals", "19 Dec – 1 Jan"],
      ["Production and content review", "28 Dec – 10 Jan"],
      ["Publishing and reporting", "6 Jan – 18 Jan"],
    ],
  },
  "inao-pimple-buddy": {
    goal: "Take the drama out of a blemish. A smiley patch says that it is just skin, and that today can still be a good day.",
    product: "Hydrocolloid patches with 2% salicylic acid and Centella Asiatica that sit over a blemish like a protective film. Light and barely noticeable, for day or night, and part of your look.",
    audience: "Gen Z who talk openly about skin and like to accessorise.",
    tone: "Light, kind and never preachy.",
    ideas: [
      { title: "Outfit check", text: "Style the patch with the rest of the look." },
      { title: "Out and about", text: "Wear it to class, to work or on the train." },
      { title: "Mood match", text: "Pick the patch that fits your day." },
    ],
    musts: [
      "The patch worn in everyday life",
      "Patches and pack visible",
      "A positive, relaxed mood",
      "#ad at the beginning",
    ],
    avoid: [
      "Before-and-after shots",
      "Healing or treatment claims",
      "Negative words about skin",
    ],
    dates: [
      ["Scripts and approvals", "8 Oct – 20 Oct"],
      ["Production and content review", "16 Oct – 29 Oct"],
      ["Publishing and reporting", "25 Oct – 5 Nov"],
    ],
  },
};
