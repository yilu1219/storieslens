const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const htmlFiles = [
  "index.html",
  "create-reading-project.html",
  "create-reading-review.html",
  "create-reading-assign.html",
  "create-reading-publish.html",
  "visual-write.html",
  "teacher-dashboard.html",
  "teacher-login.html",
  "teacher-project.html",
  "project-output.html",
  "visual-read.html",
  "group-write.html",
  "group-project-studio.html",
  "start.html",
  "story-dna.html",
  "trust.html",
  "founder-lab.html",
  "beta-interest.html",
  "yc-demo.html",
  "solo-premiere.html",
  "checkout.html",
  "classroom-archive.html",
  "app.html",
  "chinese-studio.html",
  "my-stories.html",
  "movie-studio.html",
  "showcase.html",
  "install-app.html"
].filter((file) => fs.existsSync(path.join(root, file)));

const htmlByFile = Object.fromEntries(htmlFiles.map((file) => [file, read(file)]));
const indexHtml = htmlByFile["index.html"];
const createHtml = htmlByFile["create-reading-project.html"];
const reviewHtml = htmlByFile["create-reading-review.html"];
const assignHtml = htmlByFile["create-reading-assign.html"];
const publishHtml = htmlByFile["create-reading-publish.html"];
const visualWriteHtml = htmlByFile["visual-write.html"];
const groupProjectStudioHtml = htmlByFile["group-project-studio.html"];
const startHtml = htmlByFile["start.html"];
const storyDnaHtml = htmlByFile["story-dna.html"];
const teacherHtml = htmlByFile["teacher-dashboard.html"];
const teacherLoginHtml = htmlByFile["teacher-login.html"];
const classroomArchiveHtml = htmlByFile["classroom-archive.html"];
const classroomArchiveJs = read("classroom-archive.js");
const portalHomeJs = read("portal-home.js");
const sparkHandoffJs = read("spark-handoff.js");
const h5AppJs = read("h5-app.js");
const chineseStudioHtml = read("chinese-studio.html");
const teacherProjectHtml = htmlByFile["teacher-project.html"];
const projectOutputHtml = htmlByFile["project-output.html"];
const packageJson = JSON.parse(read("package.json"));
const serverJs = read("server.js");
const startJs = read("start.js");
const startCss = read("start.css");
const scriptJs = read("script.js");
const envExample = read(".env.example");
const ccssStandards = JSON.parse(read("resources/ccss/ela-standards.json"));
const createProjectFlowJs = read("create-project-flow.js");
const analyticsJs = read("analytics.js");
const trustHtml = htmlByFile["trust.html"];
const founderLabHtml = htmlByFile["founder-lab.html"];
const betaInterestHtml = htmlByFile["beta-interest.html"];
const ycDemoHtml = htmlByFile["yc-demo.html"];
const soloPremiereHtml = htmlByFile["solo-premiere.html"];
const checkoutHtml = htmlByFile["checkout.html"];
const checkoutJs = read("checkout.js");
const safetyClientJs = read("safety-client.js");
const showcaseHtml = htmlByFile["showcase.html"];

assert((indexHtml.match(/class="choice-card /g) || []).length === 2, "Homepage should show two clear cinematic choices");
assert((indexHtml.match(/class="choice-action"/g) || []).length === 4, "Story and film should each offer solo and shared creation");
assert(indexHtml.includes('href="chinese-studio.html"'), "Language switch should retain the existing Chinese studio");
assert(indexHtml.includes("Make your story a book or film."), "Homepage should name the output directly");
assert(!indexHtml.includes("You create. AI helps.") && !indexHtml.includes("Start with what you have. Make something extraordinary."), "Homepage hero should stay concise");
assert(indexHtml.includes('assets/storybook-before-kiwi-v1.jpg') && indexHtml.includes('assets/storybook-after-kiwi-v1.jpg'), "Book choice should show authentic Kiwi before and after");
assert(indexHtml.includes('assets/changkong-preview.jpg') && indexHtml.includes('https://www.youtube.com/watch?v=-ntFLezqfe8'), "Film choice should show the authorized Chang Kong film and its source");
assert(indexHtml.includes('href="app.html?legacy=1&amp;locale=en&amp;output=book"') && indexHtml.includes('href="app.html?legacy=1&amp;locale=en&amp;output=film"'), "Solo book and film should lead into Yu's writing flow");
assert(indexHtml.includes('href="start.html?mode=squad&amp;storyLang=en&amp;uiLang=en&amp;output=book"') && indexHtml.includes('href="start.html?mode=squad&amp;storyLang=en&amp;uiLang=en&amp;output=film"'), "Shared book and film should lead into their respective setup flows");
assert(indexHtml.includes('href="teacher-book?locale=en"') && indexHtml.includes('href="https://lightyearstory.com/en"'), "Secondary paths should lead to the teacher ebook and Lightyear Story");
assert(indexHtml.includes("bulletin board photos into an ebook"), "Teacher path should explain the class ebook with a concrete classroom example");

[
  "STORIESLENS ORIGINALS",
  'data-format-filter="book"',
  'data-format-filter="film"',
  'data-language-filter="en"',
  'data-language-filter="zh"',
  "product examples",
  "app.html"
].forEach((token) => assert(showcaseHtml?.includes(token), `Showcase should organize honest bilingual proof: ${token}`));

[
  [createHtml, "Upload", "create-reading-review.html"],
  [reviewHtml, "Review", "create-reading-assign.html"],
  [assignHtml, "Assign", "create-reading-publish.html"],
  [publishHtml, "Publish", "teacher-project.html?id=map-4832"]
].forEach(([page, stage, nextHref]) => {
  assert(page, `${stage} should have its own HTML page`);
  assert(page.includes('src="create-project-flow.js"'), `${stage} should load the shared project flow`);
  assert(page.includes(`data-current-stage="${stage.toLowerCase()}"`), `${stage} should identify its current stage`);
  assert(page.includes(nextHref), `${stage} should link to its next destination`);
});

assert(!createHtml.includes("scrollIntoView"), "Upload should not scroll to later workflow stages");

[
  "Group Project Studio",
  "1 Story Setup",
  "2 Characters",
  "3 Chapters / Scenes",
  "4 Group Gallery",
  "5 Publish",
  "Generate Character",
  "Approve Character",
  "Character Reference Locked",
  "Generate Chapter Image",
  "Generate Scene Video",
  "Vote",
  "Use in Book",
  "Preview Group Book",
  "Create Share Link"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio should include: ${token}`));

[
  "Writing Assistant",
  "Story Bible + chapter continuity",
  "Check Continuity",
  "data-group-writing-tool",
  'fetch("/api/writing-assistant"'
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio should embed contextual writing help: ${token}`));

[
  "Lobster AI Tutor",
  "data-tutor-play",
  "data-tutor-pause",
  "data-tutor-replay",
  "data-tutor-voice",
  "Jenny",
  "Aria",
  "Samantha",
  "Zira",
  "SpeechSynthesisUtterance",
  "speechSynthesis.cancel()",
  "tutorUtterance.rate=.86",
  "tutorUtterance.pitch=1.12"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio should provide spoken Lobster Tutor feedback: ${token}`));

[
  "data-focus-writing",
  "data-toggle-writing-assistant",
  "data-word-count",
  "data-save-state",
  "min-height:440px",
  "grid-template-columns:minmax(0,3fr) minmax(300px,2fr)",
  "focus-writing"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio should prioritize the writing workspace: ${token}`));

[
  "Demo Preview",
  "Steps 3-5 are open",
  "data-demo-mode",
  "showcase-star-keeper.png",
  "showcase-block-castle.png"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio demo should include: ${token}`));

[
  "data-publish-assembly",
  "Writing complete",
  "Image selected",
  "Ready to publish",
  "showcase-space-adventure.png"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio publishing should include: ${token}`));

[
  "Illustrated Book",
  "Animated Movie",
  "Project Output",
  "Locked by Project Owner",
  "data-output-format"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio output choice should include: ${token}`));

[
  "Book Publisher",
  "Download Word",
  "Print Book",
  "Movie Editor",
  "Movie Timeline",
  "Add Subtitles",
  "Render Group Movie",
  "data-movie-editor"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Group Project Studio publish tools should include: ${token}`));

[
  "Movie Progress",
  "Trim Start",
  "Trim End",
  "Record My Narration",
  "Stop Recording",
  "MediaRecorder",
  "data-narration-player"
].forEach((token) => assert(groupProjectStudioHtml?.includes(token), `Movie Editor should include: ${token}`));

assert(read("platform-api.js").includes("export\\/(docx|pdf)"), "Private project API should export real Word and PDF books");
assert(read("platform-api.js").includes('"/api/checkout-link"'), "Account platform should expose a server-created Stripe Checkout route");
assert(serverJs.includes("/api/extract-writing"), "Static server should expose a privacy-reviewed writing-photo extraction route");
assert(read("writing-import.js").includes("extractWritingFromImage"), "Existing-writing import should support photo-to-text extraction");
assert(read("writing-import.js").includes("removeMetadata(file)"), "Writing photos should remove metadata locally before the privacy review pipeline");
assert(htmlByFile["app.html"].includes(".heic,.heif"), "Existing-writing intake should accept phone HEIC/HEIF photos");
assert(chineseStudioHtml.includes(".heic,.heif"), "Chinese existing-writing intake should accept phone HEIC/HEIF photos");
assert(serverJs.includes("REQUIRE_EXTERNAL_MEDIA_MODERATION"), "Media generation should fail closed behind external moderation");
assert(serverJs.includes("SAFE_VIDEO_GENERATION_ENABLED"), "Video generation should remain gated until frame review exists");
assert(envExample.includes("OPENAI_MODERATION_MODEL=omni-moderation-latest"), "Environment example should configure the moderation model");
assert(startHtml.includes("data-age-group"), "Creator setup should collect an under-18 versus adult age group");
assert(startHtml.includes("data-supervision-confirm"), "Under-18 setup should require adult supervision confirmation");
assert(safetyClientJs.includes("StoriesLensSafety"), "Client flows should provide immediate safe-content feedback");
assert(read("stripe-payments.js").includes('checkout.stripe.com') && read("stripe-payments.js").includes("metadata[order_id]"), "Checkout should accept only Stripe-hosted sessions bound to a server order");
assert(envExample.includes("STRIPE_SECRET_KEY=") && envExample.includes("STRIPE_WEBHOOK_SECRET="), "Environment example should document signed Stripe fulfillment");

assert.strictEqual(packageJson.scripts?.start, "node server.js", "Railway/Railpack should have a start command");
assert.strictEqual(packageJson.main, "server.js", "Package entry should point to the static server");
assert(serverJs.includes("process.env.PORT"), "Static server should bind to Railway's PORT environment variable");
assert(serverJs.includes('"X-Content-Type-Options", "nosniff"'), "Static server should prevent MIME sniffing");
assert(serverJs.includes('"Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=(self), usb=()"'), "Static server should scope camera, microphone, and payment access to the first-party mobile studio");
assert(serverJs.includes("/api/generate-image"), "Static server should keep the image generation proxy route");
assert(serverJs.includes("ImageProvider"), "Image generation should use a switchable provider abstraction");
assert(serverJs.includes("OPENROUTER_IMAGE_API_URL"), "Image generation should support the OpenRouter image endpoint through environment config");
assert(serverJs.includes("bytedance-seed/seedream-4.5"), "Image generation should default to the first selected image model");
assert(serverJs.includes("project-parts"), "Static server should expose the scene image task creation route");
assert(serverJs.includes("image-tasks"), "Static server should expose the image task polling route");
assert(!serverJs.includes("AIMS"), "Static server should not reference the retired AIMS provider");
assert(!serverJs.includes("aimodelshow"), "Static server should not reference the retired aimodelshow API");
assert(!scriptJs.includes("AIMS"), "Client script should not show retired AIMS wording");
assert(!scriptJs.includes("aimodelshow"), "Client script should not show retired aimodelshow wording");
assert(!envExample.includes("AIMS"), "Environment example should not include retired AIMS variables");
assert(!envExample.includes("aimodelshow"), "Environment example should not include the retired aimodelshow URL");
assert(envExample.includes("OPENROUTER_IMAGE_API_URL=https://openrouter.ai/api/v1/images"), "Environment example should include the OpenRouter image API URL");
assert(envExample.includes("OPENROUTER_IMAGE_MODEL=bytedance-seed/seedream-4.5"), "Environment example should include the selected image model");
assert(envExample.includes("IMAGE_SIZE=2K") && envExample.includes("IMAGE_RESOLUTION="), "Environment example should use one stable 2K image-size control");
assert(envExample.includes("CHINA_ARK_IMAGE_MODEL=doubao-seedream-5-0-260128"), "Environment example should use the canonical Mainland Seedream 5.0 Lite model ID");
assert(serverJs.includes('!imageRequest.size && imageRequest.resolution'), "Image requests should never send conflicting size and resolution controls");
assert(envExample.includes("OPENROUTER_VIDEO_API_URL=https://openrouter.ai/api/v1/videos"), "Environment example should include the OpenRouter video API URL");
assert(envExample.includes("OPENROUTER_VIDEO_MODEL=bytedance/seedance-2.0-fast"), "Environment example should include the selected video model");
assert(envExample.includes("CHINA_ARK_VIDEO_MODEL=doubao-seedance-2-0-mini-260615"), "Environment example should include the cost-first Mainland Seedance Mini model");
assert(envExample.includes("CHINA_ARK_VIDEO_API_URL=https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks"), "Environment example should include the official Ark async video endpoint");
assert(envExample.includes("VIDEO_DURATION=5"), "Environment example should default scene videos to five seconds");
assert(envExample.includes("VIDEO_RESOLUTION=720p"), "Environment example should default scene videos to 720p");
assert(serverJs.includes("/api/generate-video"), "Static server should expose a real video generation route");
assert(serverJs.includes("/api/video-jobs/"), "Static server should expose video job polling");
assert(serverJs.includes("bytedance/seedance-2.0-fast"), "Video generation should default to Seedance 2.0 Fast");
assert(serverJs.includes("doubao-seedance-2-0-mini-260615"), "Mainland video generation should default to the approved Ark Seedance Mini model");
assert(serverJs.includes('provider: "VOLCENGINE_ARK"') && serverJs.includes('role: "first_frame"'), "Mainland video should submit the approved source image through the Ark task API");
assert(serverJs.includes("storeGeneratedVideo"), "Completed videos should be persisted in the signed-in creator's private regional media library");
assert(visualWriteHtml.includes('fetch("/api/generate-video"'), "Visual Write should submit real video jobs");
assert(visualWriteHtml.includes('/api/video-jobs/'), "Visual Write should poll real video jobs");
assert(visualWriteHtml.includes("Generate Image First"), "Video action should require a generated source image");
assert(visualWriteHtml.includes("Preparing Video..."), "Visual Write should show video submission progress");
assert(visualWriteHtml.includes("Generating Video..."), "Visual Write should show asynchronous video progress");
assert(visualWriteHtml.includes("Regenerate Video"), "Visual Write should support video regeneration");
assert(visualWriteHtml.includes("Download Video"), "Visual Write should expose completed video downloads");
assert(visualWriteHtml.includes("<video controls playsinline"), "Visual Write should render a native video player");
assert(!visualWriteHtml.includes("Scene video preview prepared"), "Visual Write should not simulate successful video generation");
assert(serverJs.includes("/api/ai-report"), "Static server should keep the AI report proxy route");
assert(serverJs.includes("/api/writing-assistant"), "Static server should expose contextual writing assistance");
[
  "Writing Assistant",
  "Give a Hint",
  "Check Sentence",
  "Add Details",
  "Improve Dialogue",
  "Turn into a Scene",
  "Visual Story Brief",
  "data-visual-readiness"
].forEach((token) => assert(visualWriteHtml.includes(token), `Visual Write should embed AI in the writing flow: ${token}`));
assert(visualWriteHtml.includes('fetch("/api/ai-report"'), "Visual Write should request real structured AI feedback");
assert(visualWriteHtml.includes('fetch("/api/writing-assistant"'), "Visual Write should request contextual sentence help");
assert(scriptJs.includes("StoriesLensQuota"), "Global quota model should be available for plan and credit checks");
assert(scriptJs.includes("Generate 1 image = 1 image credit") || scriptJs.includes("imageCost"), "Quota model should include image credit cost");
assert(scriptJs.includes("estimateClassMovie"), "Quota model should estimate class movie video credit cost");

[
  "assets/storieslens-logo.png",
  "assets/hero-student.png",
  "assets/hero-co-create-v2.png",
  "assets/hero-en-cinematic-studio-v1.png",
  "assets/hero-en-global-cocreation-v2.png",
  "assets/hero-en-art-to-story-triptych-v1.jpg",
  "assets/hero-zh-ink-cocreation-hd-v2.png",
  "assets/original-garden-door-hd-v2.png",
  "assets/original-ocean-lantern-hd-v2.png",
  "assets/original-star-keeper-hd-v2.png",
  "assets/outcome-book-hd-v2.png",
  "assets/outcome-comic-hd-v2.png",
  "assets/outcome-comic-kid-ink-v3.png",
  "assets/outcome-trailer-hd-v2.png",
  "assets/outcome-film-hd-v2.png",
  "assets/hero-classroom-creation.png",
  "assets/storybook-portal-book.png",
  "assets/showcase-block-castle.png"
].forEach((assetPath) => {
  assert(fs.existsSync(path.join(root, assetPath)), `Missing image asset: ${assetPath}`);
});

[
  "resources/ccss/ela-standards.json",
  "scripts/extract-ccss.js",
  "resources/source/README.md"
].forEach((filePath) => {
  assert(fs.existsSync(path.join(root, filePath)), `Missing CCSS import artifact: ${filePath}`);
});

assert(ccssStandards.some((standard) => standard.code === "RL.4.3"), "CCSS library should include RL.4.3");
assert(ccssStandards.some((standard) => standard.code === "W.4.3"), "CCSS library should include W.4.3");
assert(ccssStandards.every((standard) => Array.isArray(standard.keywords)), "CCSS standards should include keyword arrays");

[
  '<h2>Start My Story</h2>', '<h2>Make a Film</h2>',
  'Begin with a drawing, a draft, or one idea. Make a book.',
  'Turn your story into scenes, on your own or with others.',
  'On My Own', 'With Others',
  'href="app.html?legacy=1&amp;locale=en&amp;output=book"',
  'href="app.html?legacy=1&amp;locale=en&amp;output=film"',
  'href="start.html?mode=squad&amp;storyLang=en&amp;uiLang=en&amp;output=film"',
  'href="start.html?mode=squad&amp;storyLang=en&amp;uiLang=en&amp;output=book"',
  'href="teacher-book?locale=en"', 'href="privacy-policy.html"',
  'href="child-safety-notice.html"', 'href="portal-home.css?', 'src="portal-home.js?'
].forEach((token) => assert(indexHtml.includes(token), `Homepage should include: ${token}`));
assert(!indexHtml.includes('class="path-more"'), "Homepage should not expose a long option list");
assert(!indexHtml.includes('class="feature-section"'), "Homepage should not repeat a separate collaboration section");
assert(!indexHtml.includes("Winnie") && !indexHtml.includes("Lee"), "Public Kiwi case should omit children's full names");
assert(portalHomeJs.includes('homepage_audience_selected'), "Homepage should retain entry analytics");
assert(read("writing-import.js").includes('word/document.xml'), "DOCX writing should be read on the device rather than uploaded first");
assert(h5AppJs.includes("existingWritingMode"), "The studio should distinguish existing-writing revision from a new story spark");
assert(h5AppJs.includes("existing_writing_revision_started"), "Existing writing should enter Yu's revision path directly");
assert(sparkHandoffJs.includes('indexedDB.open(DB_NAME, 1)'), "Large mobile artwork handoff should use device-local IndexedDB instead of relying on sessionStorage quota");
assert(sparkHandoffJs.includes("24 * 60 * 60 * 1000"), "A homepage creative spark should expire instead of becoming permanent device data");
assert(h5AppJs.includes("StoriesLensSparkHandoff.load()"), "Both language studios should restore the same homepage creative spark");
assert(h5AppJs.includes("Your image is already here"), "The destination studio should visibly confirm that the homepage image arrived");
assert(h5AppJs.includes('spark.storyLanguage'), "Story flow should restore the writing language selected on the homepage");
assert(h5AppJs.includes("What problem are they facing right now?"), "English question two should use child-friendly language");
assert(h5AppJs.includes("他现在遇到了什么困难或麻烦？"), "Chinese question two should use child-friendly language");
assert(startHtml.includes('data-carried-spark') && startJs.includes("restoreHomepageSpark"), "Solo-or-group setup should visibly restore the homepage photo instead of asking for it again");
assert(startJs.includes('sessionStorage.setItem("storieslens_imported_work"') && startJs.includes('origin = "picture"'), "The carried homepage photo should become the selected starting picture for either creation mode");
assert(startJs.includes('startParams.get("from") === "chinese-studio"') && startJs.includes('chineseStudioRoute ? "zh"'), "The Chinese-studio route should open the shared setup in Chinese");
assert(startJs.includes('window.StoriesLensI18n?.locale === "zh" ? button.dataset.readZh : button.dataset.readEn'), "Yu should speak in the chosen interface language without changing the story language");
assert(startHtml.includes("Choose how to co-create") && !startHtml.includes("How will you join the adventure? Start a private squad"), "Story Squad should ask for a co-creation method instead of framing setup as joining an adventure");
assert(startJs.includes('solo-story?mode=solo&from=homepage-magic'), "A solo creator should continue with the same photo into the canonical new Story Studio");
assert(read("squad-board.js").includes("StoriesLensSparkHandoff.load()"), "A Story Squad should recover a large homepage photo from IndexedDB when session storage is too small");
assert(indexHtml.includes('href="chinese-studio.html"'), "The Chinese control should open the unchanged Chinese studio");
assert(["sports", "travel", "history", "wuxia", "fantasy", "lianhuanhua", "my-story", "csl-classroom", "free"].every((theme) => startHtml.includes(`data-story-theme="${theme}"`)), "Chinese Story Squad should offer nine focused creation themes, including sports, history, Chinese lianhuanhua and a second-language classroom sample");
assert(startCss.includes(".story-theme-grid { display: grid; grid-template-columns: repeat(3"), "Nine Chinese Story Squad themes should form a neat three-column desktop grid");
assert(startJs.includes('title: "我们的连环画"') && startJs.includes("传统中国小人书风格") && startJs.includes("画面内不出现文字"), "Chinese lianhuanhua should reuse the stable comic generator with traditional sequential-art rules and text outside the image");
assert(startHtml.includes("data-theme-mentor") && startHtml.includes("小羽大侠登场") && startJs.includes("古琴是推动故事的重要道具") && fs.existsSync(path.join(root, "assets/yu-wuxia-master-v1.png")), "The wuxia theme should introduce its guqin story element and the dedicated Hero Yu mentor without creating a separate flow");
assert(startHtml.includes("data-wuxia-style-choices") && ["墨影绝峰", "青峰飞剑", "赤庭对决", "雨夜竹林"].every((label) => startHtml.includes(label)) && startJs.includes("wuxiaTreatment") && startJs.includes('style: "cinematic"') && startCss.includes(".travel-quick-mode.wuxia-quick-mode .wuxia-style-choices") && fs.existsSync(path.join(root, "assets/wuxia-cinematic-choices-v2.png")), "Wuxia should keep its four cinematic style cards while deferring personal-photo setup until the private squad board");
assert(!startCss.includes(".wuxia-quick-mode [data-work-file-field]") && startHtml.includes('<label class="work-file-picker">'), "Wuxia quick start should offer a working direct upload for text or images");
assert(startHtml.includes("data-wuxia-story-hints") && ["古琴密信", "消失的剑谱", "擂台之外", "守桥到天明"].every((label) => startHtml.includes(label)) && startJs.includes("data-wuxia-hint"), "Wuxia quick start should replace the blank page with four editable child-authored story sparks");
assert(startHtml.includes("data-sports-story-hints") && ["开始前一分钟", "关键时刻", "团队的选择", "结束以后"].every((label) => startHtml.includes(label)) && startJs.includes('title: "我们的运动故事"') && startJs.includes("公开宣传前必须另行取得"), "Sports Story Squad should turn one consented activity photo into a private four-prompt team story without implying public media permission");
assert(startHtml.includes('data-story-theme="history"') && startJs.includes('title: "我们的历史故事"') && startJs.includes("不要把想象写成已经证实的历史事实"), "History Story Squad should support imaginative co-creation while distinguishing invention from established history");
assert(startJs.includes("theme: storyTheme") && startJs.includes("story_theme_squad_started"), "Story Squad setup should preserve the selected Chinese theme and activation event");
assert(startJs.includes("let step = storyTheme || outputRoute ? 3") && startJs.includes('title: "我们的旅行故事"'), "A selected Chinese theme should open directly in the minimal quick-start flow with safe defaults");
assert(startJs.includes('"csl-classroom"') && startJs.includes('title: "消失的茶馆菜单"') && startJs.includes("requestedInterfaceLanguage"), "The CSL teacher demo should preload one classroom story while allowing an English teacher interface around Chinese student writing");
assert(startCss.includes(".travel-quick-mode .squad-create-fields") && startCss.includes(".travel-quick-mode .start-visual"), "Travel quick start should hide deferred setup and the extra visual panel");
assert(startHtml.includes('data-travel-output="book"') && startHtml.includes('data-travel-output="film"'), "Travel quick start should offer one direct book-or-film choice");
assert(startJs.includes("travelOutputButtons") && startJs.includes("squadOutput.value = button.dataset.travelOutput"), "Travel book-or-film choice should reuse the existing shared-project output field");
assert(startHtml.includes('data-style-card="japanese-handpainted"') && fs.existsSync(path.join(root, "assets/style-japanese-handpainted-v1.jpg")), "Story Squad should offer an original Japanese-inspired hand-painted style with a real reference image");
assert(startHtml.includes("创作成品示例") && startHtml.includes("outcome-zh-ink-book-v1.png") && startHtml.includes("outcome-zh-cocreated-film-v1.png"), "Story Squad setup should show a finished book cover and film poster instead of a generic illustration");
assert(startHtml.includes("output=book") && startHtml.includes("output=film"), "The book and film outcome cards should open their matching co-creation paths");
assert(startJs.includes('startParams.get("output")') && startJs.includes("squadOutput.value = requestedOutput"), "A chosen outcome card should preselect its matching book or film format");
assert(startJs.includes("storyTheme || outputRoute ? 3") && startJs.includes("开始共创一部电影") && startJs.includes("开始共创一本书"), "Outcome cards should skip the generic chooser and open the matching dedicated creation setup");
assert(startJs.includes("displayNameField.hidden = Boolean(storyTheme)") && startJs.includes('storyTheme === "wuxia" ? "江湖伙伴" : "共创伙伴"'), "Themed squad quick starts should remove the display-name block without blocking project creation");
assert(startJs.includes('characterBuilder.hidden = storyTheme === "wuxia"'), "Wuxia quick start should remove the entire character-builder block and defer character photos to project settings");
assert(serverJs.includes('"japanese-handpainted"') && read("platform-api.js").includes('"japanese-handpainted"'), "The new visual style should be accepted and translated into a generation prompt without naming an artist");
[
  'data-studio-language="zh"',
  "中文创作馆",
  "水墨故事",
  "连环画",
  "绘本",
  "故事电影",
  "中文创作档案",
  "data-chinese-idea-entry",
  "说或写下一个想法"
].forEach((token) => assert(chineseStudioHtml.includes(token), `Chinese studio should include: ${token}`));
assert(chineseStudioHtml.includes("一笔如镜，") && chineseStudioHtml.includes("万象成篇。") && read("chinese-studio.css").includes('hero-zh-wuxia-ink-v1.png'), "Chinese page should keep its water-ink hero and chosen title");
assert(["story-solo", "story-squad", "film-solo", "film-squad"].every((mode) => chineseStudioHtml.includes(`data-chinese-mode="${mode}"`)), "Chinese story and film cards should each offer solo and shared creation");
assert(chineseStudioHtml.includes('chinese-studio.html?output=book#chinese-solo-start') && chineseStudioHtml.includes('chinese-studio.html?output=film#chinese-solo-start'), "Chinese solo paths should keep the creator in the existing studio");
assert(chineseStudioHtml.includes('start.html?mode=squad&amp;storyLang=zh&amp;from=chinese-studio&amp;output=book') && chineseStudioHtml.includes('href="cocreate-film.html"'), "Chinese shared paths should reach the existing book and film flows");
assert(!chineseStudioHtml.includes('chinese-more-paths') && read("chinese-studio.css").includes('.chinese-studio:not(.chinese-solo-flow) .chinese-spark-form { display: none; }'), "Chinese landing should end with its two choices and reveal the intake only after a creator chooses a path");
assert(!chineseStudioHtml.includes("MAP"), "Chinese studio should not expose the English MAP learning profile");

[
  'requestUrl.pathname === "/api/review-artwork"',
  "reviewArtworkImage",
  "privateByDefault: true"
].forEach((token) => {
  assert(serverJs.includes(token), `Artwork privacy server should include: ${token}`);
});

[
  'privacy: "private"',
  "guardianApprovalRequired",
  "StoriesLensArtworkSafety.processArtwork"
].forEach((token) => {
  assert(startJs.includes(token), `Creator setup should include: ${token}`);
});

[
  "Scan the board.",
  "PRIVATE BY DEFAULT",
  'capture="environment" data-board-photo',
  "multiple data-work-photos",
  "One bulletin-board photo",
  "Individual student works",
  "Collection date",
  "Cover theme",
  "data-page-editor",
  "data-approval-check",
  "data-book-page-panel",
  "data-download-book",
  "data-print-book",
  "Class film",
  "data-grid-layout",
  "data-cloud-save",
  "data-cloud-share",
  "data-cloud-docx",
  "data-cloud-pdf",
  'src="classroom-archive.js?',
  'href="classroom-archive.css?'
].forEach((token) => assert(classroomArchiveHtml?.includes(token), `Classroom archive should include: ${token}`));

[
  "sanitizeFile",
  "cropBoard",
  "indexedDB.open",
  "buildBookHtml",
  "downloadBook",
  "printBook",
  "recropPage",
  "saveCloudBook",
  "suggestAuthorFromWork",
  "authorsReady",
  "Teacher checked this author credit",
  "/api/classroom/recognize-author",
  "classroom-consent",
  "documentedGuardianPermission",
  "personalPhotoConsentId: state.cloudConsentId",
  'purpose: "classroom-work"',
  'mode: "classroom"',
  "metadata-free previews",
  "visibility: \"private-device\""
].forEach((token) => assert(classroomArchiveJs.includes(token), `Classroom archive app should include: ${token}`));

assert(read("platform-api.js").includes("classroomConsentMatch") && read("platform-api.js").includes('relationship: "Educator with documented guardian permission"'), "classroom cloud publishing should record an adult educator attestation before storing identifiable student work");
assert(read("platform-api.js").includes("shareMediaMatch") && read("platform-api.js").includes("/media/${encodeURIComponent(cleanId(match[1]))}"), "private family invitations should load classroom images through expiring share-token URLs");
assert(serverJs.includes("handleClassroomAuthorRecognition") && serverJs.includes("teacherConfirmationRequired") && serverJs.includes("Do not infer identity from a face"), "author OCR should provide only a teacher-confirmed suggestion and must never identify a child from their face");
assert(teacherHtml.includes('href="teacher-login.html"') && teacherLoginHtml.includes('data-login-context="teacher"'), "the teacher workspace should provide a dedicated email-only teacher sign-in entrance");
assert(teacherLoginHtml.includes("Teacher invitation code (optional)") && teacherLoginHtml.includes("Open teacher workspace"), "teacher sign-in should accept an optional beta code and return directly to the teacher workspace");
assert(read("login.js").includes("teacherContext") && read("login.js").includes('teacherContext ? "teacher-dashboard.html"'), "shared passwordless email authentication should route teacher accounts back to the teacher desk");

[
  "How do you want to create?",
  "Solo Story",
  "Story Squad",
  "Invent a world",
  "Tell my story",
  "Start from a picture",
  "Bring my own work",
  'data-work-file',
  "Start a private squad",
  "Invite 1–5 family members or friends after setup",
  "Join with a code",
  "Hear choices",
  "Hear Yu read the squad choices",
  "How do you like to create?",
  "Tell and draw · easiest start",
  "Write and grow · school writing",
  "Build a bigger story · deeper feedback",
  "This is not a test. It only helps Yu choose the right kind of questions.",
  "Who is creating?",
  "I am 18 or older · independent account",
  "I am under 18 · creating with adult support",
  "What should we call you?",
  "What language will your story use?",
  "Start your story",
  "● Hold to Speak",
  "Press and hold to speak for as long as you need.",
  "Type your idea here…",
  "Already made something?",
  "Hear Yu guide me",
  "data-yu-read",
  "Set up your shared story once",
  "Name your story",
  "Type or say your story name",
  "data-title-speak",
  "data-title-voice-status",
  "What will you make?",
  "Choose one picture style",
  "See picture styles",
  "Storybook watercolor example",
  "Chinese ink watercolor example",
  "Cinematic animation example",
  "Graphic novel example",
  "Block World example",
  "data-style-card",
  "Add a style reference",
  "data-style-reference-file",
  "data-style-reference-permission",
  "Build your main character",
  "Add a drawing or photo",
  "Create squad &amp; generate my hero",
  "data-character-speak",
  "data-character-photo-consent",
  "data-character-preview-frame",
  'data-spark-speak',
  'src="writing-import.js?',
  "data-step-current",
  "data-step-next",
  "data-step-back",
  'src="start.js?',
  'href="start.css?'
].forEach((token) => assert(startHtml?.includes(token), `Start page should include: ${token}`));

assert(read("home.js").includes("storieslens_imported_work"), "Homepage should preserve an imported work on the current device");
assert(read("start.js").includes("storieslens_imported_work"), "Creator setup should preserve an imported work on the current device");

[
  "Discover your Story DNA",
  "What stayed with you most?",
  "A character’s choice",
  "The world",
  "The feeling",
  "The surprise",
  "If you could change one thing, what would it be?",
  "A completely new setting",
  "A different hero goal",
  "One impossible rule",
  "Your Story DNA is ready.",
  "Create it on my own",
  "Build it with others",
  'src="story-dna.js"',
  'href="story-dna.css"'
].forEach((token) => assert(storyDnaHtml?.includes(token), `Story DNA experience should include: ${token}`));

assert(visualWriteHtml.includes('src="i18n.js"'), "Story Studio should load the bilingual interface controller");
assert(visualWriteHtml.includes("storyLanguage: activeStoryLanguage"), "Story Studio should send the selected story language to AI coaching");
assert(visualWriteHtml.includes("data-comic-plan") && visualWriteHtml.includes("comicTemplate"), "Story Studio should carry the selected Chinese comic template into the writing workspace");
assert(visualWriteHtml.includes('["start", "h5"].includes(pageParams.get("from"))'), "The first scene created in H5 should reopen inside the full writing studio");
assert(visualWriteHtml.includes("data-live-story-language"), "Story Studio should let the creator change writing language without changing interface language");
assert(visualWriteHtml.includes("let activeStoryLanguage"), "Story Studio language should be changeable during creation");
assert(storyDnaHtml.includes("data-dna-story-language"), "Story DNA should keep writing-language choice visible");
assert(startHtml.includes('option value="zh">中文</option>'), "Creator setup should support Chinese story writing");
assert(!startHtml.includes('option value="bilingual"'), "Creator setup should keep English and Chinese as distinct creative routes");

[
  "Your Story DNA",
  "Story Coach asks",
  "Ask my next question",
  'data-writing-tool="begin"',
  "storyDnaContext",
  "getStarterQuestion",
  "Story Coach asks and suggests. It never inserts story sentences into your writing."
].forEach((token) => assert(visualWriteHtml.includes(token), `Story Studio should preserve child authorship and Story DNA context: ${token}`));
assert(!visualWriteHtml.includes("data-use-suggestion"), "Solo Story Coach should not insert AI sentences into the child's draft");
assert(serverJs.includes('begin: "Ask exactly one vivid question'), "Writing assistant should support blank-page coaching without ghostwriting");
assert(serverJs.includes("Student-created Story DNA"), "Writing assistant should receive the child's Story DNA context");

[
  "Your squad begins with one shared Story DNA",
  "data-group-dna-context",
  'params.get("demo")!=="1"',
  "storyLanguage:project?.storyLanguage",
  "Idea to consider"
].forEach((token) => assert(groupProjectStudioHtml.includes(token), `Story Squad should inherit an original, real project context: ${token}`));
assert(groupProjectStudioHtml.includes("data-group-story-language"), "Story Squad should expose a project-level writing language");
assert(!groupProjectStudioHtml.includes("data-apply-group-suggestion"), "Story Squad coach should not insert AI prose into a creator's chapter");

[
  "story_dna_started",
  "story_dna_completed",
  "creator_setup_completed",
  "first_sentence_completed",
  "visual_generation_requested"
].forEach((eventName) => assert([indexHtml, read("home.js"), read("story-dna.js"), read("start.js"), visualWriteHtml].join("\n").includes(eventName), `Core funnel should track ${eventName}`));
assert(analyticsJs.includes("MAX_EVENTS = 500"), "Local analytics should cap retained events");
assert(!analyticsJs.includes("studentDraft"), "Local product analytics should never collect story drafts");
assert(trustHtml.includes("AI asks; the human writes"), "Creator trust page should state the authorship boundary");
assert(trustHtml.includes("not a claim of legal certification"), "Family trust page should avoid fabricated compliance claims");
assert(founderLabHtml.includes("Local validation only"), "Founder dashboard should label local events as non-traction");
assert(founderLabHtml.includes("Three experiments before building more"), "Founder dashboard should prioritize evidence-building experiments");
assert(betaInterestHtml.includes("it does not create an account or charge money"), "Pricing test should clearly disclose that it is not a live checkout");
assert(betaInterestHtml.includes("pricing_intent_recorded"), "Pricing test should record an explicit, non-revenue intent event");
assert(["story-solo", "story-squad", "film-solo", "film-squad"].every((audience) => indexHtml.includes(`data-audience="${audience}"`)), "Homepage should offer solo and shared paths for both outcomes");
assert(checkoutHtml.includes("Creator or guardian checkout"), "Checkout should support adult creators and guardian purchases for minors");
assert(checkoutHtml.includes("No subscription"), "Checkout should clarify that Story Pass is not a subscription");
assert(checkoutJs.includes('fetch("/api/checkout-link"'), "Checkout should request a server-created Stripe Checkout Session");
assert(checkoutJs.includes("returnTo="), "Checkout should preserve its return path through sign-in");
assert(read("login.js").includes('pageParams.get("returnTo")') && read("login.js").includes("checkout|payment-success"), "Email sign-in should return a verified purchaser to checkout");
assert(read("login.html").includes("Invitation reward code (optional)"), "Registration should present invitation codes as optional rewards rather than a purchase gate");
assert(read("login.html").includes("Save the free first picture you already made"), "Registration should explain that it saves the picture made before sign-up");
assert(read("payment-success.js").includes("/api/payments/checkout-status"), "The return page should verify server-side fulfillment instead of trusting its URL");
assert(ycDemoHtml.includes("90-second founder demo"), "Founder demo should provide a timed pitch route");
assert(ycDemoHtml.includes("fictional demonstration data"), "Founder demo should clearly disclose fictional demo data");
assert(ycDemoHtml.includes("founder_demo_started"), "Founder demo should track demo activation separately from user traction");
assert(visualWriteHtml.includes('data-student-action="premiere"'), "Solo studio should lead a finished draft to a book or film preview");
assert(soloPremiereHtml.includes("AI guided, the creator authored."), "Solo premiere should preserve creator attribution");
assert(soloPremiereHtml.includes("storieslens_free_generated_video"), "Solo premiere should render a finished scene video when available");
assert(soloPremiereHtml.includes("Adults may purchase directly"), "Solo premiere should support adults while reserving minor purchases for guardians");

assert(!indexHtml.includes("CCSS-aligned"), "Consumer homepage should not lead with CCSS language");
assert(!indexHtml.includes("Meet strangers"), "Consumer homepage should not promise unsafe open stranger matching");

const teacherFlowHtml = [createHtml, reviewHtml, assignHtml, publishHtml, createProjectFlowJs].join("\n");
[
  "Create from a Reading",
  "Bring a Chinese or English passage and turn it into a ready-to-teach journey from close reading to original writing.",
  "Chinese Reading & Writing",
  "Reading Text",
  "Lesson Setup",
  "Paste Text",
  "Upload File",
  "Try Sample",
  "Recommended length: 300-1,200 words.",
  "Project Title",
  "Grade Level",
  "Teaching Framework",
  "K12 CCSS",
  "Creative Writing",
  "Output Type",
  "Class Book",
  "Class Movie",
  "Individual Writing",
  "Class Size",
  "Review the Lesson",
  "Text & Skill Match",
  "Reading Focus",
  "Writing Focus",
  "Why this matches",
  "Model Sentences",
  "Writing Support",
  "Required CCSS",
  "Student Writing Task",
  "Rewrite Pattern",
  "Project Plan",
  "45-Minute Lesson Plan",
  "Assign Chapters or Scenes",
  "Student Names",
  "Auto Assign",
  "Publish the Project",
  "Class Code",
  "MAP-4832",
  "Copy Class Code",
  "Open Student View",
  "Go to Teacher Studio",
  "Teacher Pack"
].forEach((token) => {
  assert(teacherFlowHtml.includes(token), `Four-page teacher flow should include: ${token}`);
});

assert(!createHtml.includes("Suggested Rewrite Template"), "Teacher cards should use Writing Support instead of Suggested Rewrite Template");
assert(!createHtml.includes("Import CCSS PDF"), "Teacher-facing Create page should not expose CCSS PDF import");
assert(!createHtml.includes("Recommended focus: narrative writing"), "Create page should not lock narrative focus before text analysis");
[
  "Generate Illustration",
  "Generate Photo Scene",
  "Generate Photo-style Scene",
  "Generate Scene Video",
  "Image Status",
  "Photo Status",
  "Video Status",
  "Review Status",
  "Generate Missing Images",
  "Generate Missing Videos"
].forEach((token) => {
  assert(!createHtml.includes(token), `Create page should not include visual generation control: ${token}`);
});

[
  "Story Studio",
  "Write something only you could tell.",
  "Story Coach helps without taking over.",
  "Build one world together.",
  "Class Code · MAP-4832",
  "Join Project",
  "Solo Story",
  "Start Solo Story",
  "Story Squad",
  "Join Teacher Project",
  "Create Friend Group",
  "Join Friend Group",
  "Invite Code",
  "Project Owner",
  "Copy Invite Link",
  "Claim an Open Scene",
  "You are writing Scene 3 for your class story movie.",
  "You are writing Page 3 for your class science explainer book.",
  "My Class Task",
  "My Role in the Class Project",
  "Scene / Chapter title",
  "Scene / Chapter goal",
  "Teacher Instructions",
  "Source text reminder",
  "Characters in your scene",
  "Approved Character References",
  "Model Sentence",
  "Try this pattern",
  "Your Task",
  "character, setting, sequence, descriptive details",
  "explaining scientific ideas with evidence",
  "Scientists used ______ to study ______.",
  "My Role in the Class Project",
  "Scene 3: The Hidden Door",
  "Generate Image",
  "Generate Scene Image",
  "Generate Scene Video",
  "Submit Image Candidate",
  "Mysterious",
  "1 image credit",
  "1 video credit",
  "Get AI Feedback",
  "Glow",
  "Grow",
  "Next Step",
  "Submit to Teacher",
  "Save now",
  "Write on your own or build one world together.",
  "Student Name",
  "18 students writing",
  "Class Progress",
  "You are here",
  "Complete all 5 scenes to publish the class movie"
].forEach((token) => {
  assert(visualWriteHtml.includes(token), `Visual Write page should include: ${token}`);
});

assert(!visualWriteHtml.includes("RL.4.3"), "Student Visual Write should not expose reading standard codes");
assert(!visualWriteHtml.includes("W.4.3"), "Student Visual Write should not expose writing standard codes");
assert(!visualWriteHtml.includes('resolution: "2K"'), "Visual Write image requests should not send a conflicting 2K resolution");

[
  "The Mystery of the Lost Map",
  "Consistent characters. Student-created scenes. Teacher-approved publishing.",
  "Overview",
  "Story Bible",
  "Characters",
  "Submissions",
  "Visuals",
  "Voting",
  "Book Builder",
  "Movie Board",
  "Publish",
  "Story Bible approved",
  "Approve Story Bible",
  "Character References",
  "Generate Character Card",
  "Approve Character",
  "approved character references",
  "Student Submissions",
  "Scene Visual Candidates",
  "Use as Scene Cover",
  "Class Vote",
  "Publish Checks",
  "CHARACTER_REFERENCE",
  "SCENE_IMAGE"
].forEach((token) => {
  assert(teacherProjectHtml.includes(token), `Teacher Project should include: ${token}`);
});

[
  "Project Output Workspace",
  "Class Book Workspace",
  "Create a class illustration book.",
  "Create a class movie together.",
  "Start individual visual writing.",
  "Class Book Production",
  "Class Movie Production",
  "Individual Writing Workspace",
  "Assign Chapters",
  "Generate Cover",
  "Assign Scenes",
  "Generate Scene Video",
  "Open Student Editor",
  "Save Story",
  "project-output.html?type=class-book",
  "project-output.html?type=class-movie",
  "project-output.html?type=individual-writing"
].forEach((token) => {
  assert(projectOutputHtml.includes(token), `Project Output workspace should include: ${token}`);
});

[
  "StoriesLens Bulletin Board Publisher",
  "Photograph the wall. Keep every story.",
  "One focused teacher workflow",
  "ONE SIMPLE WORKFLOW",
  "Turn one bulletin board into a class keepsake",
  "Create a free private proof",
  "Turn the wall into a book",
  "Free to begin",
  "Teacher controlled",
  "No inventory",
  "Private digital book",
  "Printed class book",
  "Class premiere",
  "classroom-archive.html",
  "data-teacher-account",
  "data-teacher-project-list",
  "teacher-dashboard.js",
  "teacher-dashboard.css"
].forEach((token) => {
  assert(teacherHtml.includes(token), `Teacher Studio should include: ${token}`);
});
assert(!teacherHtml.includes("create-reading-project.html"), "Teacher Studio should expose only the bulletin-board publishing workflow");
assert(read("platform-api.js").includes('body.mode === "classroom" ? "classroomProjects" : "storyProjects"'), "classroom projects should consume the teacher allowance instead of a solo story allowance");
assert(read("platform-api.js").includes('resource: "studentWorks"') && read("platform-api.js").includes('referenceType: "classroom-work"'), "approved cloud classroom pages should consume auditable student-work allowance");

const forbiddenVisibleTokens = [
  "AI Feedback API Contract",
  "Raw Prompt",
  "Raw JSON",
  "OpenRouter ChatGPT model",
  "Mastra agent ready",
  "Seedance API key",
  "Seedance technical details",
  "Provider technical details",
  "Developer debug panel",
  "Internal schema",
  "Mock technical explanation"
];

Object.entries(htmlByFile).forEach(([file, contents]) => {
  forbiddenVisibleTokens.forEach((token) => {
    assert(!contents.includes(token), `${file} should not expose technical content: ${token}`);
  });
});

[createHtml, reviewHtml, assignHtml, publishHtml, visualWriteHtml, groupProjectStudioHtml, teacherProjectHtml, projectOutputHtml].forEach((pageHtml, index) => {
  const scripts = [...pageHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  scripts.forEach((script, scriptIndex) => {
    assert.doesNotThrow(() => new Function(script), `Inline script ${scriptIndex} on page ${index} should parse`);
  });
});

console.log("StoriesLens classroom co-creation structure checks passed.");
