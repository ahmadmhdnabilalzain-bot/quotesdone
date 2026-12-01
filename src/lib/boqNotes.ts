// The BOQ card's notes and confidence words, in the customer's language.
//
// MEASURED 22 SEP 2026 (production walk, /ar customer portal, a BOQ read from a PDF): the card's
// "Missing information" read "Read from the PDF text layer only: no drawing geometry was measured…"
// and the confidence column read "medium" — English on an Arabic screen. The readers that fill
// missing_info and assumptions (supabase/functions/drawing_boq/*, _shared/doc_read/*,
// _shared/pdf_measure.ts) write fixed English sentences, and those same sentences travel to suppliers
// with the RFQ, so they stay English at the source. The customer's screen translates them here, one
// pattern per sentence the readers can write. Values inside a sentence (counts, page numbers, file
// names) are carried over as they are.
//
// Prevented by: src/lib/boqNotes.test.mjs, which pulls every sentence those readers can push out of
// their source and fails on any that has no Arabic here — a new reader sentence needs a line below.
type Rule = [RegExp, (m: RegExpMatchArray) => string];
const R = (re: RegExp, f: (m: RegExpMatchArray) => string): Rule => [re, f];

const RULES: Rule[] = [
  // drawing_boq/boq_from_document.ts
  R(/^The drawing was read by OCR in the customer’s browser and by rules on our side; quantities we could not read are shown to the customer as our count to confirm, or marked for the supplier to verify\.$/, () => 'قُرئ المخطط بتقنية التعرّف الضوئي على النصوص في متصفحك وبقواعد من جانبنا؛ والكميات التي تعذّرت قراءتها تُعرض عليك بوصفها عدًّا منّا لتؤكده، أو يُطلب من المورّد التحقق منها.'),
  R(/^The photo was read by OCR in the customer’s browser; OCR can misread digits, so every quantity is marked low confidence\.$/, () => 'قُرئت الصورة بتقنية التعرّف الضوئي على النصوص في متصفحك؛ وقد تُخطئ هذه التقنية في قراءة الأرقام، لذا وُسمت كل كمية بدقة قراءة منخفضة.'),
  R(/^Only the first (.+?) lines were kept\.$/, (m) => `احتُفظ بأول ${m[1]} بندًا فقط.`),
  R(/^No line stating a quantity was found in the document\.$/, () => 'لم يُعثر في المستند على أي بند يذكر كمية.'),
  R(/^Every line is exactly as written in the customer’s document; nothing was re-measured, and no price was read\.$/, () => 'كل بند مطابق تمامًا لما كُتب في مستندك؛ لم يُعَد قياس أي شيء، ولم يُقرأ أي سعر.'),
  // drawing_boq/boq_from_sheet.ts
  R(/^Quantities and units are exactly as written in the customer’s BOQ; nothing was re-measured or recalculated\.$/, () => 'الكميات والوحدات مطابقة تمامًا لما كُتب في جدول كمياتك؛ لم يُعَد قياس أي شيء ولا حسابه.'),
  R(/^No header row naming a quantity column and a description or item column was found in the first 30 rows\.$/, () => 'لم يُعثر في أول 30 صفًا على صف عناوين يحدد عمود الكمية وعمود الوصف أو البند.'),
  R(/^Rate, price and amount columns were not read, so no prices are passed to suppliers\.$/, () => 'لم تُقرأ أعمدة السعر والمبلغ، فلا تُرسل أي أسعار إلى المورّدين.'),
  R(/^A header row was found, but no item lines with a description under it\.$/, () => 'عُثر على صف العناوين، لكن لا توجد تحته بنود تحمل وصفًا.'),
  R(/^(.+?) line\(s\) have no quantity written\.$/, (m) => `عدد البنود التي لا تُذكر لها كمية: ${m[1]}.`),
  R(/^Only the first (.+?) lines were read; the rest of the file was not\.$/, (m) => `قُرئ أول ${m[1]} بندًا فقط، ولم يُقرأ باقي الملف.`),
  // drawing_boq/boq_from_text.ts
  R(/^Read from the PDF text layer only: no drawing geometry was measured and no scale was applied\.$/, () => 'قُرئ من طبقة النص في ملف PDF فقط: لم تُقَس هندسة المخطط ولم يُطبَّق أي مقياس رسم.'),
  R(/^The file is not a PDF we could open \(encrypted, damaged or not a PDF\)\.$/, () => 'تعذّر فتح الملف بصيغة PDF (فهو مشفّر أو تالف أو ليس ملف PDF).'),
  R(/^The PDF has no readable text layer \(a scan, or CAD exported as lines\), so no quantities could be read without the drawing reader\.$/, () => 'لا يحتوي ملف PDF على طبقة نص قابلة للقراءة (فهو مستند ممسوح ضوئيًا، أو ملف CAD مُصدَّر كخطوط)، لذا تعذّرت قراءة الكميات من دون قارئ المخططات.'),
  R(/^Text was found, but no line stated a quantity with a unit or looked like a schedule row\.$/, () => 'عُثر على نص، لكن لم يذكر أي سطر كمية مع وحدتها، ولم يظهر أي سطر كصف في جدول.'),
  R(/^Items are exactly as printed; totals, wastage and anything drawn but not written are not included\.$/, () => 'البنود مطابقة لما طُبع تمامًا؛ ولا تشمل المجاميع ولا نسب الهدر ولا أي شيء مرسوم غير مكتوب.'),
  // drawing_boq/drawing_from_ocr.ts
  R(/^Address tags read as (.+?) sit far above the rest of the loop and were treated as misreads\.$/, (m) => `أرقام العناوين المقروءة ${m[1]} أعلى بكثير من بقية أرقام الدائرة، فعُدّت قراءات خاطئة.`),
  R(/^No legend could be read, so device types are not listed\.$/, () => 'تعذّرت قراءة مفتاح الرموز، لذا لم تُدرج أنواع الأجهزة.'),
  R(/^The sheet is marked not to scale: cable and containment lengths cannot be measured from it\.$/, () => 'اللوحة موسومة بأنها غير مرسومة بمقياس رسم، لذا لا يمكن قياس أطوال الكابلات ومساراتها منها.'),
  R(/^Per-type device counts are our estimate from the drawing and are confirmed with the customer or verified by the supplier; nothing here is a certified take-off\.$/, () => 'أعداد الأجهزة لكل نوع تقدير منّا من المخطط، يؤكده العميل أو يتحقق منه المورّد؛ ولا شيء هنا حصرُ كميات معتمد.'),
  // drawing_boq/drawing_set.ts
  R(/^Duct and pipe LENGTHS are not printed on the drawing and were not measured: those lines carry the sizes and ask for the length at the printed scale\.$/, () => 'أطوال مجاري الهواء والأنابيب غير مطبوعة على المخطط ولم تُقَس: تحمل تلك البنود المقاسات، ويُطلب فيها الطول وفق مقياس الرسم المطبوع.'),
  R(/^Symbols drawn without a tag \(an untagged grille, a valve symbol\) are not counted; only tags, keyed-note bubbles and labelled sizes are\.$/, () => 'الرموز المرسومة بلا وسم (كفتحة تهوية بلا وسم أو رمز صمام) لا تُحتسب؛ وتُحتسب الوسوم وفقاعات الملاحظات المرقّمة والمقاسات الموسومة فقط.'),
  R(/^Schedule sheet\(s\) (.+?) were not read \(their tables are images\); make and model are therefore not on the lines\.$/, (m) => `لم تُقرأ لوحات الجداول ${m[1]} (جداولها صور)، لذا لا تظهر العلامة التجارية والطراز في البنود.`),
  R(/^Lines marked "to confirm" are our own count \(keyed-note bubbles, a letter continuing a series, or a schedule read by OCR\); they are shown to you to confirm before suppliers price them\.$/, () => 'البنود الموسومة «للتأكيد» عدٌّ منّا (من فقاعات الملاحظات المرقّمة، أو حرف يُكمل سلسلة، أو جدول قُرئ بالتعرّف الضوئي)، وتُعرض عليك لتؤكدها قبل أن يسعّرها المورّدون.'),
  R(/^Counted from the drawing set's own text: one unit per equipment tag id; fixtures at their largest count on one plan \(the same fixture is drawn on each system's plan\); air devices by their tag letters\.$/, () => 'حُصرت من نص مجموعة المخططات نفسها: وحدة واحدة لكل رقم وسم لمعدّة؛ والتركيبات بأكبر عدد لها على مخطط واحد (إذ تُرسم التركيبة نفسها على مخطط كل نظام)؛ وفتحات الهواء بحروف وسومها.'),
  // drawing_boq/length_notes.ts (22 Sep 2026, #821: lengths measured from the CAD layers)
  R(/^Duct and pipe LENGTHS are not printed on the drawing and this file carries no CAD layers to measure them from: those lines carry the sizes and ask for the length at the printed scale\.$/, () => 'أطوال مجاري الهواء والأنابيب غير مطبوعة على المخطط، ولا يحتوي هذا الملف على طبقات CAD يمكن قياسها منها: تحمل تلك البنود المقاسات، ويُطلب فيها الطول وفق مقياس الرسم المطبوع.'),
  R(/^Duct and pipe lengths are measured in plan from the drawing's CAD layers at its printed scale; vertical risers and drops are not in plan and are not included\.$/, () => 'قيست أطوال مجاري الهواء والأنابيب في المسقط الأفقي من طبقات CAD في المخطط وفق مقياس الرسم المطبوع؛ ولا تشمل الصواعد والنوازل الرأسية لأنها لا تظهر في المسقط.'),
  R(/^Duct and pipe lengths could not be measured on this upload \(the measuring step did not finish\): those lines carry the sizes and ask for the length at the printed scale\.$/, () => 'تعذّر قياس أطوال مجاري الهواء والأنابيب في هذا الرفع (لم تكتمل خطوة القياس): تحمل تلك البنود المقاسات، ويُطلب فيها الطول وفق مقياس الرسم المطبوع.'),
  R(/^Duct and pipe lengths for this drawing set are being measured in the background; the lines below carry the sizes until the lengths arrive\.$/, () => 'تجري في الخلفية قراءة أطوال مجاري الهواء والأنابيب لمجموعة المخططات هذه؛ وتحمل البنود أدناه المقاسات إلى أن تصل الأطوال.'),
  R(/^Sheet\(s\) (.+?) carry more than (.+?) duct or pipe lines, more than one reading measures; their lengths were not measured and must be taken off by hand\.$/, (m) => `تتضمن اللوحات ${m[1]} أكثر من ${m[2]} خط لمجاري الهواء أو الأنابيب، وهو أكثر مما تقيسه قراءة واحدة؛ لذا لم تُقَس أطوالها ويجب حصرها يدويًا.`),
  // _shared/doc_read/dwg.ts (DWG, binary DXF)
  R(/^Save the drawing as DXF \(File > Save As > AutoCAD DXF\) or PDF and upload that\.$/, () => 'يُرجى حفظ المخطط بصيغة DXF (ملف > حفظ باسم > AutoCAD DXF) أو PDF ثم رفعه.'),
  R(/^This DWG \((.+?), (.+?) KB\) is larger than the (.+?) KB read directly\.$/, (m) => `ملف DWG هذا (${m[1]}، ${m[2]} كيلوبايت) أكبر من الحد المقروء مباشرةً وهو ${m[3]} كيلوبايت.`),
  R(/^The DWG reader could not run \((.+)\)\.$/, (m) => `تعذّر تشغيل قارئ ملفات DWG (${m[1]}).`),
  R(/^Read from DWG \((.+?)\) by LibreDWG: (.+?) entities\.$/, (m) => `قُرئ من ملف DWG (${m[1]}) بواسطة LibreDWG: ${m[2]} عنصر.`),
  R(/^Not measured \(counted only\): (.+)\.$/, (m) => `لم تُقَس (أُحصيت فقط): ${m[1]}.`),
  // _shared/doc_read/cad.ts: binary DXF (read since 22 Sep 2026)
  R(/^Read from binary DXF: (.+?) group-code pairs\.$/, (m) => `قُرئ من ملف DXF ثنائي: ${m[1]} زوجًا من رموز المجموعات وقيمها.`),
  R(/^The binary DXF has more than (.+?) group-code pairs; reading stopped there, so totals are partial\.$/, (m) => `يتضمن ملف DXF الثنائي أكثر من ${m[1]} زوج من رموز المجموعات؛ وتوقفت القراءة عند هذا الحد، لذا المجاميع جزئية.`),
  R(/^(.+?) line\(s\) of the drawing's take-off were withheld because they still named a party after redaction; please add them by hand if they are needed\.$/, (m) => `حُجب ${m[1]} من بنود حصر الكميات في المخطط لأنها بقيت تذكر اسم جهة بعد إخفاء البيانات؛ يُرجى إضافتها يدويًا إن لزم.`),
  // _shared/drawing_format.ts (founder ruling 1000, 28 Sep 2026: drawings are PDF or CAD only)
  // _shared/doc_read/pdf.ts, a words-only read that stopped at its CPU budget (13 Oct 2026)
  R(/^This PDF has no text layer \(a scan, or CAD exported as lines\); its words need OCR\.$/, () => 'لا يحتوي ملف PDF هذا على طبقة نص (مستند ممسوح ضوئيًا، أو رسم CAD مُصدَّر كخطوط)؛ وتحتاج كلماته إلى التعرّف الضوئي على النصوص.'),
  R(/^Read (\d+) of (\d+) pages within the reading budget\.$/, (m) => `قُرئت ${m[1]} صفحة من أصل ${m[2]} ضمن حدّ القراءة.`),
  R(/^Please upload your drawing as PDF or CAD \(DWG\/DXF\)\.$/, () => 'يُرجى رفع المخطط بصيغة PDF أو CAD ‏(DWG/DXF).'),
  R(/^A photo or scan has no text layer; its words are read by OCR in the customer’s browser, or by a vision model when inference is allowed\.$/, () => 'لا تحتوي الصورة أو المستند الممسوح ضوئيًا على طبقة نص؛ فتُقرأ كلماته بتقنية التعرّف الضوئي على النصوص في متصفحك، أو بنموذج رؤية حين يُسمح بذلك.'),
  R(/^The PDF could not be opened \(encrypted, damaged or not a PDF\)\.$/, () => 'تعذّر فتح ملف PDF (فهو مشفّر أو تالف أو ليس ملف PDF).'),
  // _shared/pdf_measure.ts and _shared/doc_read/pdf.ts
  R(/^No readable PDF pages \(not a PDF, encrypted, or no page tree found\); nothing was measured\.$/, () => 'لا توجد صفحات PDF قابلة للقراءة (فالملف ليس PDF، أو مشفّر، أو بلا شجرة صفحات)؛ لم يُقَس شيء.'),
  R(/^Page (.+?) is marked not to scale; nothing was measured\.$/, (m) => `الصفحة ${m[1]} موسومة بأنها بلا مقياس رسم؛ لم يُقَس شيء.`),
  R(/^Page (.+?): no drawing scale found in the page text; nothing was measured\.$/, (m) => `الصفحة ${m[1]}: لم يُعثر على مقياس رسم في نص الصفحة؛ لم يُقَس شيء.`),
  R(/^Page (.+?) prints several scales \((.+?)\); its views cannot be told apart, so nothing was measured\.$/, (m) => `الصفحة ${m[1]} تحمل عدة مقاييس رسم (${m[2]})؛ ويتعذّر التمييز بين مساقطها، لذا لم يُقَس شيء.`),
  R(/^Page (.+?) has more than (.+?) drawing operators; it was not measured rather than measured in part\.$/, (m) => `الصفحة ${m[1]} تتضمن أكثر من ${m[2]} أمر رسم؛ فلم تُقَس بدلًا من قياسها جزئيًا.`),
  R(/^Page (.+?): scale (.+?) found, but no vector paths were drawn on the page itself \(it may be a scanned image or use Form XObjects\)\.$/, (m) => `الصفحة ${m[1]}: عُثر على مقياس الرسم ${m[2]}، لكن لا توجد مسارات متجهية مرسومة على الصفحة نفسها (قد تكون صورة ممسوحة ضوئيًا أو تستخدم Form XObjects).`),
  R(/^The drawing geometry could not be measured\.$/, () => 'تعذّر قياس هندسة المخطط.'),
  // _shared/doc_read/cad.ts
  R(/^The drawing states no unit \(\$INSUNITS (.+?)\); coordinates reach (.+?), so millimetres were assumed\. Check every length and area\.$/, (m) => `لا يذكر المخطط وحدة القياس ($INSUNITS ${m[1]})؛ وتصل الإحداثيات إلى ${m[2]}، لذا افتُرض أنها بالمليمتر. تحقّق من كل طول ومساحة.`),
  R(/^The drawing states no unit \(\$INSUNITS (.+?)\); metres were assumed\. Check every length and area\.$/, (m) => `لا يذكر المخطط وحدة القياس ($INSUNITS ${m[1]})؛ لذا افتُرض أنها بالمتر. تحقّق من كل طول ومساحة.`),
  R(/^(.+?) quantities found; the first (.+?) are kept\.$/, (m) => `عُثر على ${m[1]} كمية؛ واحتُفظ بأول ${m[2]} منها.`),
  R(/^(.+?) anonymous block inserts \(dimensions, hatches, dynamic blocks\) were not counted\.$/, (m) => `لم تُحتسب الكتل غير المسمّاة (الأبعاد والتظليل والكتل الديناميكية)، وعددها ${m[1]}.`),
  // doc_read/cad.ts, 24 Sep 2026: the legend's own sample symbols are not work anyone prices.
  R(/^(.+?) dynamic block variant\(s\) \(\*U\) were counted as the block they are drawn from\.$/, (m) => `احتُسبت الكتل الديناميكية المعدّلة ضمن الكتلة الأصلية التي رُسمت منها، وعددها ${m[1]}.`),
  R(/^(.+?) block insert\(s\) nested inside other blocks were counted once per placement of their parent\.$/, (m) => `احتُسبت الكتل الموضوعة داخل كتل أخرى مرة لكل موضع للكتلة الأم، وعددها ${m[1]}.`),
  R(/^(.+?) block insert\(s\) drawn as legend samples beside their descriptions were not counted\.$/, (m) => `لم تُحتسب رموز مفتاح الرسم المرسومة بجانب أوصافها، وعددها ${m[1]}.`),
  // doc_read/cad.ts, #2083 (paper-space blocks are not work): the note the walk left without Arabic until 1 Dec 2026, so a customer on /ar read it in English.
  R(/^(.+?) block insert\(s\) in paper space \(the layout: title block, north arrow, key plan\) were not counted\.$/, (m) => `لم تُحتسب الكتل الموضوعة في فضاء الورقة (ورقة التخطيط: إطار العنوان وسهم الشمال والمخطط المفتاحي)، وعددها ${m[1]}.`),
  R(/^The drawing has more than (.+?) entities; reading stopped there, so totals are partial\.$/, (m) => `يتضمن المخطط أكثر من ${m[1]} عنصر؛ وتوقفت القراءة عند هذا الحد، لذا المجاميع جزئية.`),
  R(/^Lengths are per layer as drawn; block contents are not exploded and viewport scales are not applied\.$/, () => 'الأطوال محسوبة لكل طبقة كما رُسمت؛ ولم تُفكَّك محتويات الكتل ولم تُطبَّق مقاييس نوافذ العرض.'),
  // _shared/doc_read/email.ts and ole.ts
  R(/^attachment (.+?) could not be read: (.+)$/, (m) => `تعذّرت قراءة المرفق ${m[1]}: ${m[2]}`),
  R(/^attachment (.+?) was not read: (.+)$/, (m) => `لم يُقرأ المرفق ${m[1]}: ${m[2]}`),
  R(/^attachment (.+?) is an embedded message or object and was not read$/, (m) => `المرفق ${m[1]} رسالة أو كائن مضمَّن، ولم يُقرأ`),
  R(/^text truncated at (.+?) characters$/, (m) => `اقتُطع النص عند ${m[1]} حرف`),
  R(/^only the first (.+?) MIME parts were read$/, (m) => `قُرئ أول ${m[1]} جزء من أجزاء الرسالة فقط`),
  R(/^multipart nesting deeper than (.+?) levels was not read$/, (m) => `لم يُقرأ ما يتجاوز ${m[1]} مستويات من تداخل أجزاء الرسالة`),
  R(/^(.+?) inline part\(s\) without a filename \(such as embedded images\) were not read$/, (m) => `لم تُقرأ الأجزاء المضمَّنة التي لا تحمل اسم ملف (مثل الصور المضمَّنة)، وعددها ${m[1]}`),
  R(/^the piece table could not be read; text was recovered from printable runs and the reading is approximate \(order and tables may be lost\)$/, () => 'تعذّرت قراءة بنية المستند؛ فاستُعيد النص من المقاطع القابلة للطباعة، والقراءة تقريبية (قد يضيع الترتيب والجداول)'),
  R(/^the message body is stored only as compressed RTF, which is not read$/, () => 'نص الرسالة محفوظ بصيغة RTF مضغوطة فقط، وهي صيغة لا تُقرأ'),
  // _shared/doc_read/gaeb.ts
  R(/^No BoQ items were found in the file\.$/, () => 'لم يُعثر في الملف على أي بنود لجدول الكميات.'),
  R(/^(.+?) items found; the first (.+?) are kept\.$/, (m) => `عُثر على ${m[1]} بند؛ واحتُفظ بأول ${m[2]} منها.`),
  R(/^The model has more than (.+?) instances; reading stopped there, so counts are partial\.$/, (m) => `يتضمن النموذج أكثر من ${m[1]} سجل؛ وتوقفت القراءة عند هذا الحد، لذا الأعداد جزئية.`),
  // _shared/doc_read/office.ts, text.ts, zip.ts
  R(/^a table of (.+?) rows stopped at (.+?)$/, (m) => `توقفت قراءة جدول من ${m[1]} صفًا عند الصف ${m[2]}`),
  // The limit is read from the note, not fixed: office.ts writes SHEET_LIMITS.maxSheets into it (1 Dec 2026: the rule named 20, so the day the limit moved the note had no Arabic).
  R(/^(.+?) sheets; only the first (.+?) were read$/, (m) => `عدد أوراق العمل ${m[1]}؛ قُرئت أول ${m[2]} منها فقط`),
  R(/^text stopped at (.+?) characters; the rest of the file was not read$/, (m) => `توقفت قراءة النص عند ${m[1]} حرف، ولم يُقرأ باقي الملف`),
  R(/^table stopped at (.+?) rows$/, (m) => `توقفت قراءة الجدول عند ${m[1]} صفًا`),
  R(/^an RTF table stopped at (.+?) rows$/, (m) => `توقفت قراءة جدول RTF عند ${m[1]} صفًا`),
  R(/^(.+?): (.+?) bytes is over the (.+?) byte entry cap; not read$/, (m) => `${m[1]}: حجمه ${m[2]} بايت ويتجاوز الحد المسموح للملف الواحد (${m[3]} بايت)؛ لم يُقرأ`),
  R(/^(.+?): listed, not read \(no reader supplied\)$/, (m) => `${m[1]}: مُدرج ولم يُقرأ (لا يوجد قارئ لهذا النوع)`),
  // drawing_boq/cross_check.ts (3 Nov 2026): the drawing reading cross-checked by the count of the drawing's own tags
  R(/^The drawing reading and the count of the drawing's own tags disagree on (.+?); the tag count is shown and is confirmed with the customer\.$/, (m) => `اختلفت قراءة المخطط عن عدّ الرموز المكتوبة على المخطط نفسه في: ${m[1]}؛ يُعرض عدّ الرموز ويُؤكَّد مع العميل.`),
  R(/^Counted from the drawing's own tags but not listed by the drawing reading: (.+?)\.$/, (m) => `عُدّت من الرموز المكتوبة على المخطط ولم تذكرها قراءة المخطط: ${m[1]}.`),
  R(/^(.+?) line\(s\) come from the drawing reading alone; they are estimates and are confirmed with the customer\.$/, (m) => `عدد البنود المأخوذة من قراءة المخطط وحدها: ${m[1]}؛ وهي تقديرات تُؤكَّد مع العميل.`),
  // zip.ts's two error lines name a FILE then the reader's own error; anchored on a file name so no
  // other sentence with a colon is ever read as one of them.
  R(/^([^\s:]+\.[A-Za-z0-9]{1,5}): (.+)$/, (m) => `${m[1]}: تعذّرت قراءته (${m[2]})`),
  // drawing_boq/quotation_parties.ts, linear_services.ts, region_takeoff.ts, boq_from_document.ts (10 Nov 2026)
  R(/^This is another supplier's priced quotation, rebuilt as our inquiry: items, quantities, units and specifications only - no rate, price, amount, total or VAT, and no party name, contact or project name was read\.$/, () => 'هذا عرض أسعار من مورّد آخر أُعيد بناؤه كطلب تسعير لدينا: البنود والكميات والوحدات والمواصفات فقط — دون أي سعر أو مبلغ أو إجمالي أو ضريبة، ودون اسم أي طرف أو بيانات اتصال أو اسم مشروع.'),
  R(/^Duct, pipe, cable tray and conduit lengths are measured in plan along the drawn centreline in the drawing's own unit and grouped by the printed size; risers and drops not drawn in plan, fittings \(measured through\) and wastage are not added\.$/, () => 'أطوال مجاري الهواء والأنابيب وحوامل الكابلات والمواسير مقيسة على المسقط على امتداد المحور المرسوم بوحدة المخطط نفسه ومجمّعة حسب المقاس المكتوب؛ ولا تُضاف الصواعد والنوازل غير المرسومة على المسقط ولا القطع (تُقاس ضمن الطول) ولا نسب الهدر.'),
  R(/^(.+?) m of (.+?) has no size label within reach on the drawing; its size is to be confirmed\.$/, (m) => `${m[1]} م من (${m[2]}) لا يقابلها مقاس مكتوب قريب على المخطط؛ ويُؤكَّد مقاسها.`),
  R(/^(.+?) m of duct and tray linework that does not pair into a run \(end caps, transitions, fittings\) was not counted as length\.$/, (m) => `${m[1]} م من خطوط مجاري الهواء والحوامل لا تشكّل مسارًا مزدوجًا (نهايات وتحويلات وقطع) ولم تُحسب ضمن الأطوال.`),
  R(/^No ceiling height is written for (.+?) room\(s\); their wall areas use (.+?) m as an assumption and are marked to confirm\.$/, (m) => `لم يُكتب ارتفاع السقف لعدد ${m[1]} من الغرف؛ فاستُخدم ارتفاع ${m[2]} م افتراضًا لمساحات جدرانها، وهي بانتظار التأكيد.`),
  R(/^Where a door or window height is not in a schedule or its block name, 2\.1 m \(door\) and 1\.2 m \(window\) are assumed for the opening deducted from the wall area\.$/, () => 'حيث لا يرد ارتفاع الباب أو النافذة في جدول أو في اسم الرمز، يُفترض 2.1 م للباب و1.2 م للنافذة عند خصم الفتحة من مساحة الجدار.'),
  R(/^No room layer is drawn: a room is a closed outline holding exactly one room name\.$/, () => 'لا توجد طبقة للغرف في المخطط: الغرفة هي حدّ مغلق يحوي اسم غرفة واحدًا فقط.'),
  R(/^No pool depth is written on the drawing: the pool volume and internal wall area use an average depth of 1\.4 m as an assumption and are marked to confirm\.$/, () => 'لم يُكتب عمق حوض السباحة على المخطط: استُخدم متوسط عمق 1.4 م افتراضًا لحجم المياه ومساحة الجدران الداخلية، وهما بانتظار التأكيد.'),
  R(/^The lift notes do not state: (.+?)\. They are asked of the customer before suppliers price the lift\.$/, (m) => `لا تذكر ملاحظات المصعد: ${m[1]}. ونسأل العميل عنها قبل أن يسعّر المورّدون المصعد.`),
  R(/^The drawing is larger than one reading measures; the rooms and runs above are from the part that was read\.$/, () => 'المخطط أكبر مما تقيسه قراءة واحدة؛ والغرف والمسارات أعلاه من الجزء الذي قُرئ.'),
  R(/^(.+?) block type\(s\) on the drawing are not in our drawing vocabulary; each is listed by its block name with its exact count, and what it is must be confirmed before suppliers price it\.$/, (m) => `عدد أنواع الرموز في المخطط غير الموجودة في مفرداتنا: ${m[1]}؛ أُدرج كل منها باسم رمزه وعدده الدقيق، ويجب تأكيد ماهيته قبل أن يسعّره المورّدون.`),
];

/** The Arabic for one reader sentence, or null when there is none. */
export function boqNoteAr(s: string): string | null {
  const t = String(s || '').trim();
  for (const [re, f] of RULES) { const m = t.match(re); if (m) return f(m); }
  return null;
}
/** A note as the customer reads it: Arabic where a rule exists, the sentence as written otherwise. */
export const boqNote = (s: string, lang: string): string => (lang === 'ar' ? boqNoteAr(s) ?? s : s);

const CONF_AR: Record<string, string> = { low: 'منخفضة', medium: 'متوسطة', high: 'عالية' };
/** A confidence value (0..1, 0..100, or low/medium/high) as the column shows it. */
export function confidenceWord(c: unknown, lang: string): string {
  const n = Number(c);
  if (c !== null && c !== '' && Number.isFinite(n)) return Math.round(n <= 1 ? n * 100 : n) + '%';
  if (!c) return '—';
  const w = String(c).toLowerCase();
  return lang === 'ar' ? CONF_AR[w] ?? String(c) : String(c);
}
