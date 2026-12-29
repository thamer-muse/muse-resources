# الأدوات: المعتمد والممنوع

**توزيع كل المهارات على الوكلاء والمهام: [skills-use.md](skills-use.md).**

**المهارات المختارة لمشروعنا، وطريقة تطبيقها: [skills.md](skills.md).** ابدأ بها.

**أدوات منشور 29 ديسمبر الـ13، مع مثال منفذ: [muse-toolkit.md](muse-toolkit.md).**

راجع كلاود هذه الأدوات في 28 ديسمبر 2026 بقراءة ملفاتها ورخصها، دون تشغيلها. لم نراجع كل المستودعات المذكورة في الملف الرئيسي. أي أداة ليست هنا تحتاج الفحص الموجود في آخر الصفحة.

## المعتمد

| الاستخدام | الأداة | الرخصة | ملاحظة |
|---|---|---|---|
| صناعة الفيديو | [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache 2.0 | الخيار الأول. استخدمه محليًا، ولا تحتاج خدمته السحابية |
| صناعة الفيديو | [Remotion](https://github.com/remotion-dev/remotion) | رخصة خاصة | البديل. مجاني للأفراد وللشركات حتى 3 موظفين، ويشمل التجاري |
| تحرير وتصدير | [FFmpeg](https://github.com/FFmpeg/FFmpeg) | LGPL/GPL | نستخدمه لإنتاج الفيديو، ولا نوزع البرنامج نفسه |
| تحرير بالأوامر | [ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | MIT | مفيد لفحص المقاس والمدة واستخراج الإطارات |
| قواعد الحركة | [motion-design-skill](https://github.com/LottieFiles/motion-design-skill) | MIT | اقرأ جداول التوقيت وقائمة الجودة |
| أساليب وتحكيم | [mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) | MIT | للإلهام، و`rubric.md` للتحكيم. لا تنسخ أسلوبًا كما هو |
| فحص المصادر | مهارة `blog-factcheck` في [awesome-muse-skills](https://github.com/aicodedecode/awesome-muse-skills) | MIT | لوكيل التدقيق |
| عرض الأرقام | مهارتا `infographic-designer` و`carousel-director` في المستودع نفسه | MIT | للتصميم |
| فحص المهارات | [muse-hard-lessons-skills](https://github.com/OatruDev/muse-hard-lessons-skills) | MIT | استخدم `skill-evaluation-security-reliability` و`third-party-tool-claim-audit` |
| إدارة الوكلاء | [muse-agent-operations-kit](https://github.com/Chisiki1/muse-agent-operations-kit) | MIT | أخذنا أفكاره المهمة في القواعد المشتركة. لا تركبه كاملًا، فهو أكبر من حاجتنا |

## الخدمات المجانية

| الخدمة | الحد | القرار |
|---|---|---|
| [Figma](https://help.figma.com/hc/en-us/articles/13838684089751-Starter-plan-overview) | 3 ملفات تصميم، و[20 طلبًا شهريًا للوكلاء](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/) | ملف واحد للهوية، والباقي بالكود |
| [Vercel](https://vercel.com/terms) | الخطة المجانية للاستخدام الشخصي أو غير التجاري فقط | لا نحتاجه الآن. لا نضع عليه شيئًا يخص الربح |
| [Mem0](https://docs.mem0.ai/platform/pricing.md) | بعد 30 يومًا تتوقف الإضافة دون مفتاح نموذج خاص بك | لا تعتمد عليه. الذاكرة الرسمية هي ملفات هذا المستودع |

## لا تستخدم

| الأداة | السبب |
|---|---|
| [lieflat-less-ai-tone](https://github.com/larashero3-dotcom/lieflat-less-ai-tone) | رخصتها CC BY-NC تمنع الاستخدام التجاري |
| [Agent-Reach](https://github.com/Panniantong/Agent-Reach) لإنستغرام وX | يحتاج تسجيل دخول، وقد ينسخ جلسة المتصفح. خطر على الحساب |
| [muse-xkit](https://github.com/Jonnyhlkw/muse-xkit) | يقرأ X من قنوات غير رسمية وعبر Tor، و[X يمنع جمع البيانات دون إذن](https://techcrunch.com/2023/09/08/x-updates-its-terms-to-ban-crawling-and-scraping) |
| [last30days](https://github.com/mvanhorn/last30days-skill) مع X | قد يستخدم جلسة المتصفح. لا تعطه أي جلسة أو مفتاح |
| [memory-curator](https://github.com/Rick-newbit/memory-curator) | رخصة خاصة غير معتادة، ولا نحتاجه |
| [openai/skills](https://github.com/openai/skills) | المستودع نفسه يعلن أنه متوقف |
| مهارات الرفع والنشر والرد الآلي، مثل `tiktok-upload` و`instagram-automation` | المالك ينشر بنفسه |

## راجعناها في 29 ديسمبر ولا نحتاجها الآن

كلها MIT. قرأ كلاود ملف التعليمات الرئيسي لكل واحدة، ولم يشغلها ولم يفحص كل كودها. لا خطر ظاهر فيما قرأناه.

| الأداة | السبب |
|---|---|
| [muse-video-prompt-skill](https://github.com/masonmosen/muse-video-prompt-skill) | لتوليد فيديو بالذكاء الاصطناعي. فيديوهاتنا أرقام من قوالبنا |
| [muse-active-learning](https://github.com/shuo4476-ship-it/muse-active-learning) | فكرته موجودة في القواعد المشتركة |
| [muse-doctor](https://github.com/rinke-zk/muse-doctor) | يبحث عن مفاتيح مكشوفة. يفيد قبل إضافة أي مفتاح، ويحتاج قراءة كوده أولًا |
| [muse-skill-scout](https://github.com/HUANG-J-J/muse-skill-scout) | يبحث عن مهارات جديدة. عندنا ما يكفي |

مهارات الفيديو القصير في awesome-muse-skills مثل `short-form-video` و`video-typography`: رخصتها غير واضحة في فهرسها، فلا تنسخ منها.

أدوات ثلاثية الأبعاد وBlender وWhisperX وتحسين الصور لا نحتاجها في النموذج الأول.

## قبل إضافة أي أداة

1. ما المهمة الحالية التي لا نستطيع تنفيذها دونها؟ إذا لم توجد فلا تضفها.
2. افتح ملف الرخصة نفسه. وصف "مفتوح المصدر" لا يكفي.
3. اقرأ الملفات: هل تقرأ جلسات أو كلمات سر؟ هل تحدث نفسها؟ هل تشغل كودًا من الإنترنت مباشرة؟ أي "نعم" تعني الرفض.
4. عدد النجوم ليس فحصًا.
5. أضف مهارة واحدة في كل مرة، وثبت رقم إصدارها، وسجل القرار في `agents.md`.
6. أي تكلفة، أو حساب جديد، أو صلاحية جديدة تحتاج موافقة المالك.
