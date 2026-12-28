/**
 * فحص أوراق العقار بقواعد مكتوبة، يعمل كله على جهاز المستخدم ولا يرسل أجوبته.
 * لا تعطِ أي نتيجة صيغة تأكيد للملكية: التأكيد من بيان القيد العقاري وحده.
 */
import { REVIEW, type SourceId } from "./property-sources";

export type Answers = Record<string, string[]>;
export type Question = { id: string; title: string; hint?: string; multi?: boolean; options: [value: string, label: string][] };
export type Level = "stop" | "fix" | "clear";
export type Finding = { id: string; level: "stop" | "fix"; title: string; why: string; do: string; sources: SourceId[] };
export type CheckResult = { level: Level; findings: Finding[]; next: string[] };

export const LEVELS: Record<Level, { title: string; text: string }> = {
  stop: { title: "لا تدفع ولا توقّع قبل محامٍ", text: "في أجوبتك ما قد يمنع نقل الملكية أو يضيّع حقك." },
  fix: { title: "نقاط تحتاج حلًا قبل الإتمام", text: "عالج ما يلي قبل دفع أي مبلغ أو توقيع أي ورقة." },
  clear: { title: "لم يظهر عائق في أجوبتك", text: "هذا لا يؤكد الملكية. أعد طلب بيان القيد يوم الفراغ وطابقه مع السند." },
};

export const DOCS: Record<string, string> = {
  tabu: "طابو أخضر (سند تمليك دائم)", temp: "سند تمليك مؤقت (سند تصرف)", judgment: "حكم محكمة بتثبيت البيع", poa: "وكالة كاتب بالعدل", contract: "عقد بيع قطعي",
};
export const USES: Record<string, string> = { home: "سكني", land: "أرض للبناء", farm: "زراعي", shop: "تجاري", industrial: "صناعي" };
const GOVERNORATES: [string, string][] = [
  ["damascus", "دمشق"], ["rif-dimashq", "ريف دمشق"], ["aleppo", "حلب"], ["homs", "حمص"], ["hama", "حماة"], ["latakia", "اللاذقية"], ["tartus", "طرطوس"],
  ["idlib", "إدلب"], ["daraa", "درعا"], ["as-suwayda", "السويداء"], ["quneitra", "القنيطرة"], ["deir-ez-zor", "دير الزور"], ["raqqa", "الرقة"], ["al-hasakah", "الحسكة"],
];
/** المحافظات التي شملها البيان الإلكتروني حتى تموز 2026 */
const ONLINE_EXTRACT = ["damascus", "rif-dimashq", "homs", "hama", "tartus", "latakia", "daraa", "quneitra"];

const YES_NO: [string, string][] = [["yes", "نعم"], ["no", "لا"], ["unknown", "لا أعرف"]];
/** جواب يُلغي ما سواه في الأسئلة متعددة الاختيار */
const EXCLUSIVE = ["none", "unknown"];

type Rule = Question & { when?: (is: Is) => boolean };
type Is = (id: string, ...values: string[]) => boolean;

const QUESTIONS: Rule[] = [
  { id: "role", title: "ما صفتك؟", options: [["buyer", "مشترٍ"], ["seller", "بائع"]] },
  { id: "doc", title: "ما الوثيقة التي مع البائع؟", hint: "إن كان معه أكثر من وثيقة فاختر الأقوى، وهي الأعلى في القائمة.", options: Object.entries(DOCS) },
  { id: "use", title: "ما نوع العقار؟", options: Object.entries(USES) },
  { id: "gov", title: "في أي محافظة يقع العقار؟", options: GOVERNORATES },
  { id: "extract", title: "هل معكم بيان قيد عقاري؟", hint: "ورقة تصدر عن المصالح العقارية وتذكر المالك الحالي وكل الإشارات المسجلة على العقار.", options: [["fresh", "نعم، صدر خلال آخر أسبوعين"], ["old", "نعم، لكنه أقدم"], ["no", "لا"]] },
  { id: "match", title: "هل تتطابق بيانات السند مع البيان؟", hint: "قارن اسم المالك ورقم العقار واسم المنطقة العقارية والمساحة والحصة.", options: YES_NO, when: (is) => is("doc", "tabu", "temp") && is("extract", "fresh", "old") },
  {
    id: "marks", title: "ما الإشارات المكتوبة على العقار؟", hint: "تجدها في بيان القيد، وفي خانة الإشارات في السند. اختر كل ما ينطبق.", multi: true,
    options: [["none", "لا توجد إشارات"], ["seizure", "حجز احتياطي أو تنفيذي"], ["ban", "منع تصرف"], ["mortgage", "رهن أو تأمين"], ["lawsuit", "إشارة دعوى"], ["expropriation", "استملاك"], ["other", "إشارة أخرى"], ["unknown", "لا أعرف"]],
  },
  { id: "seller", title: "من هو البائع؟", hint: "قارن اسم هويته باسم المالك المكتوب في السند أو البيان.", options: [["owner", "المالك المسجل نفسه"], ["agent", "وكيل عن المالك"], ["heir", "وارث، والعقار ما زال باسم المتوفى"], ["unregistered", "اشترى العقار ولم يسجله باسمه"], ["unknown", "لا أعرف"]], when: (is) => !is("doc", "poa") },
  { id: "scope", title: "هل تذكر الوكالة صراحة البيع والفراغ والتسجيل لهذا العقار؟", options: YES_NO, when: (is) => is("doc", "poa") },
  { id: "irrevocable", title: "هل الوكالة غير قابلة للعزل؟", hint: "تُكتب فيها عبارة «غير قابلة للعزل» لتعلق حق الغير بها.", options: YES_NO, when: (is) => is("doc", "poa") },
  { id: "notary", title: "هل طابقتم الوكالة مع أصلها لدى الكاتب بالعدل؟", hint: "تكون المطابقة بالرقم العام والرقم الخاص وتاريخ الوكالة.", options: YES_NO, when: (is) => is("doc", "poa") },
  { id: "principal", title: "هل تواصلت مع المالك نفسه وأكد البيع؟", hint: "مكالمة مرئية مع المالك تكشف كثيرًا من الوكالات المزورة.", options: YES_NO, when: (is) => is("doc", "poa") },
  { id: "final", title: "هل اكتسب الحكم الدرجة القطعية؟", hint: "تُختم على الحكم عبارة تفيد أنه مبرم أو مكتسب الدرجة القطعية.", options: YES_NO, when: (is) => is("doc", "judgment") },
  { id: "executed", title: "هل نُفذ الحكم في السجل العقاري؟", options: YES_NO, when: (is) => is("doc", "judgment") },
  { id: "age", title: "هل مضى على الحكم 15 سنة أو أكثر؟", options: YES_NO, when: (is) => is("doc", "judgment") && is("executed", "no", "unknown") },
  { id: "terms", title: "هل يذكر العقد رقم العقار ومنطقته والثمن وموعد الفراغ؟", options: YES_NO, when: (is) => is("doc", "contract") },
  { id: "shares", title: "ما الذي يُباع؟", hint: "تُكتب الحصص بالأسهم من أصل 2400 سهم.", options: [["sole", "العقار كاملًا، ومالكه واحد"], ["agreed", "العقار كاملًا، وكل الشركاء موافقون"], ["missing", "العقار كاملًا، وبعض الشركاء لم يوافقوا"], ["share", "حصة شائعة فقط"], ["unknown", "لا أعرف"]] },
  { id: "occupant", title: "من يشغل العقار الآن؟", options: [["empty", "لا أحد"], ["owner", "البائع أو المالك"], ["other", "مستأجر أو شخص آخر"], ["unknown", "لا أعرف"]] },
  { id: "build", title: "هل البناء مرخص ومطابق لوصفه في السجل؟", options: YES_NO, when: (is) => is("use", "home") },
  { id: "lease", title: "هل على المحل فروغ أو عقد إيجار قديم؟", options: YES_NO, when: (is) => is("use", "shop") },
  { id: "license", title: "هل المنشأة في منطقة صناعية ومعها ترخيصها الصناعي؟", options: YES_NO, when: (is) => is("use", "industrial") },
  { id: "plan", title: "هل الأرض داخل المخطط التنظيمي؟", hint: "تجيبك البلدية أو مجلس المدينة برقم العقار ومنطقته.", options: YES_NO, when: (is) => is("use", "land") },
  { id: "origin", title: "ما أصل الأرض؟", options: [["private", "ملك خاص"], ["state", "أملاك دولة أو إصلاح زراعي"], ["reclaimed", "أرض مستصلحة"], ["unknown", "لا أعرف"]], when: (is) => is("use", "farm") },
  { id: "border", title: "هل تقع الأرض في منطقة حدودية؟", options: YES_NO, when: (is) => is("use", "farm") || is("plan", "no", "unknown") },
  { id: "well", title: "هل في الأرض بئر؟", options: [["none", "لا"], ["licensed", "نعم، مرخصة"], ["unlicensed", "نعم، بلا ترخيص"], ["unknown", "لا أعرف"]], when: (is) => is("use", "farm") },
  { id: "nationality", title: "هل المشتري سوري الجنسية؟", options: [["yes", "نعم"], ["no", "لا"]] },
  { id: "permit", title: "هل صدرت وثيقة «لا مانع» لهذا البيع؟", hint: "وثيقة أمنية يطلبها السجل العقاري والكاتب بالعدل قبل البيع.", options: [["yes", "نعم"], ["waiting", "قُدّم الطلب ولم تصدر"], ["no", "لا"], ["unknown", "لا أعرف"]] },
];

const reader = (a: Answers): Is => (id, ...values) => (a[id] ?? []).some((v) => values.includes(v));

/** الأسئلة التي تنطبق على الأجوبة الحالية، بالترتيب */
export function questionsFor(a: Answers): Question[] {
  const seen: Answers = {};
  // جواب سؤال لم يعد ظاهرًا لا يُظهر غيره
  return QUESTIONS.filter((q) => {
    if (q.when && !q.when(reader(seen))) return false;
    if (a[q.id]) seen[q.id] = a[q.id];
    return true;
  });
}

export function toggleAnswer(q: Question, current: string[] = [], value: string): string[] {
  if (!q.multi) return [value];
  if (current.includes(value)) return current.filter((v) => v !== value);
  return EXCLUSIVE.includes(value) ? [value] : [...current.filter((v) => !EXCLUSIVE.includes(v)), value];
}

export const firstUnanswered = (a: Answers) => questionsFor(a).find((q) => !a[q.id]?.length) ?? null;

const CATEGORY_USE: Record<string, string> = { apartments: "home", houses: "home", land: "land", farms: "farm", shops: "shop", offices: "shop", warehouses: "industrial" };
const LAND_USE: Record<string, string> = { "زراعية": "farm", "تجارية": "land", "صناعية": "land", "سكنية": "land" };
const DEED_DOC: Record<string, string> = { "طابو أخضر": "tabu", "حكم محكمة": "judgment", "عقد بيع قطعي": "contract" };

/** ما يعرفه الإعلان مسبقًا، حتى لا يُسأل المشتري عنه مرة ثانية */
export function presetFromListing(l: { categoryId: string; rawAttributes: Record<string, string | number>; placeIds: string[] }): Record<string, string> {
  const doc = DEED_DOC[l.rawAttributes.deed];
  return { role: "buyer", use: (l.categoryId === "land" && LAND_USE[l.rawAttributes.use]) || CATEGORY_USE[l.categoryId], gov: l.placeIds[0], ...(doc && { doc }) };
}
/** يقبل من الرابط الأجوبة المعروفة فقط */
export function presetAnswers(params: Record<string, string | string[] | undefined>): Answers {
  const known = QUESTIONS.filter((q) => ["role", "doc", "use", "gov"].includes(q.id) && q.options.some(([v]) => v === params[q.id]));
  return Object.fromEntries(known.map((q) => [q.id, [String(params[q.id])]]));
}

export function checkProperty(all: Answers): CheckResult {
  const a: Answers = Object.fromEntries(questionsFor(all).map((q) => [q.id, all[q.id] ?? []]));
  const is = reader(a);
  const buyer = is("role", "buyer");
  const out: Finding[] = [];
  const add = (level: Finding["level"], id: string, title: string, why: string, todo: string, ...sources: SourceId[]) => out.push({ id, level, title, why, do: todo, sources });

  // الإشارات المسجلة
  if (is("marks", "seizure", "ban")) add("stop", "blocked", "على العقار حجز أو منع تصرف", "يمنع هذا القيد تسجيل البيع حتى يُرفع من السجل العقاري.", "اطلبوا رفع الإشارة أولًا، ثم بيان قيد جديدًا يخلو منها. لا يكفي وعد البائع برفعها لاحقًا.", "extractGuide", "registry");
  if (is("marks", "expropriation")) add("stop", "expropriation", "على العقار إشارة استملاك", "قد تأخذ جهة عامة العقار مقابل بدل، وقد لا يساوي البدل ثمن الشراء.", "اسألوا المحافظة عن مرسوم الاستملاك والجهة المستملكة قبل أي اتفاق.", "extractGuide");
  if (is("marks", "lawsuit") && is("doc", "judgment")) add("fix", "own-lawsuit", "تأكدوا أن إشارة الدعوى تخص هذا الحكم", "الإشارة قد تكون لدعوى أخرى أقامها شخص غيركم على العقار نفسه.", "قارنوا رقم الدعوى في الإشارة برقمها في الحكم.", "lawsuitMark", "registry");
  else if (is("marks", "lawsuit")) add("stop", "lawsuit", "على العقار إشارة دعوى", "لا تمنع الإشارة نقل الملكية، لكن المشتري يتحمل نتيجة الدعوى وقد يخسر العقار.", "ليقرأ محامٍ ملف الدعوى، أو انتظروا شطب الإشارة وبيانًا جديدًا.", "lawsuitMark", "registry");
  if (is("marks", "mortgage")) add("fix", "mortgage", "على العقار رهن أو تأمين", "ينتقل الرهن مع العقار إلى المشتري ويبقى ضامنًا لدين غيره.", "اطلبوا كتاب إبراء من الدائن وتسجيل فك الرهن قبل دفع كامل الثمن.", "extractGuide", "registry");
  if (is("marks", "other", "unknown")) add("fix", "unknown-mark", "إشارات لم يُعرف أثرها بعد", "بعض الإشارات يمنع البيع وبعضها لا أثر له، ولا يظهر الفرق من اسمها دائمًا.", "اسألوا مديرية المصالح العقارية أو محاميًا عن معنى كل إشارة.", "extractGuide");

  // بيان القيد
  if (is("extract", "no")) add("fix", "no-extract", "لا يوجد بيان قيد عقاري", "السند لا يُظهر ما سُجل بعد تاريخه، مثل حجز أو دعوى أو بيع لشخص آخر.", `اطلبوا البيان من ${ONLINE_EXTRACT.some((g) => is("gov", g)) ? "منصة «معاملاتي» أو «أنجز» أو " : ""}مديرية المصالح العقارية قبل أي دفعة.`, "tabu", "extract", "extractGuide");
  if (is("extract", "old")) add("fix", "old-extract", "بيان القيد قديم", "قد تُسجل إشارة جديدة في أي يوم بعد صدوره.", "اطلبوا بيانًا جديدًا قبل الدفع بأيام قليلة، وآخر يوم الفراغ.", "tabu", "extractGuide");
  if (is("match", "no")) add("stop", "mismatch", "السند لا يطابق بيان القيد", "الاختلاف في المالك أو رقم العقار أو الحصة قد يعني سندًا قديمًا أو مزورًا أو عقارًا آخر.", "المعتمد هو السجل العقاري. راجعوا المديرية بالسند الأصلي قبل أي خطوة.", "registry", "fraud");
  if (is("match", "unknown")) add("fix", "match-unknown", "لم تُطابق بيانات السند مع البيان", "المطابقة تكشف السند القديم أو المزور.", "قارنوا الاسم ورقم العقار والمنطقة والمساحة والحصة كلمة كلمة.", "tabu");

  // البائع
  if (is("seller", "unregistered")) add("stop", "unregistered", "البائع غير مسجل مالكًا", "الاتفاق غير المسجل لا ينقل الملكية، فما زال المالك المسجل قادرًا على البيع لغيره.", "اطلبوا أن يوقّع المالك المسجل نفسه، أو أن يسجل البائع العقار باسمه أولًا.", "registry", "civil825");
  if (is("seller", "unknown")) add("stop", "seller-unknown", "لم يثبت أن البائع هو المالك", "بيع ملك الغير وانتحال صفة المالك من أساليب الاحتيال المنتشرة.", "اطلبوا الهوية الأصلية وقارنوها باسم المالك في بيان القيد.", "fraud");
  if (is("seller", "agent")) add("fix", "agent", "البائع وكيل وليس المالك", "صلاحية الوكيل محدودة بما كُتب في وكالته، والوكالات المزورة منتشرة.", "أعيدوا هذا الفحص مع اختيار «وكالة كاتب بالعدل» لفحص الوكالة نفسها.", "poa", "fraud");
  if (is("seller", "heir")) add("stop", "heir", "العقار ما زال باسم متوفى", "لا يُسجل البيع باسم المشتري قبل نقل الإرث إلى أسماء الورثة، ويلزم توقيع كل وارث يبيع حصته.", "أنجزوا حصر الإرث ونقله في السجل أولًا، وراجعوا محاميًا إن كان بينهم قاصر أو غائب.", "civil825", "noObjection");

  // الوثيقة نفسها
  if (is("doc", "temp")) add("fix", "temp-deed", "السند المؤقت أضعف من الطابو الأخضر", "يصدر لمناطق لم تكتمل فيها أعمال التحديد والتحرير، وليست له قوة السند الدائم.", "اسألوا المديرية: هل بدأت أعمال التحديد والتحرير في المنطقة؟ وهل قُدم اعتراض على العقار؟", "tempDeed");
  if (is("doc", "contract")) add("fix", "contract", "العقد القطعي وحده لا ينقل الملكية", "هو التزام شخصي بين الطرفين، ولا يمنع البائع من بيع العقار مرة ثانية وتسجيله لغيركم.", "أتموا الفراغ في السجل العقاري. إن امتنع البائع فدعوى تثبيت بيع مع وضع إشارتها على الصحيفة.", "registry", "judgment");
  if (is("terms", "no", "unknown")) add("fix", "terms", "العقد ناقص البيانات", "العقد المبهم يصعّب إثبات البيع أمام المحكمة.", "اكتبوا رقم العقار ومنطقته وحصته والثمن وطريقة دفعه وموعد الفراغ ومن يدفع الضريبة.");
  if (is("final", "no")) add("stop", "not-final", "الحكم ليس قطعيًا بعد", "قد يُفسخ الحكم في الاستئناف أو النقض.", "انتظروا اكتساب الحكم الدرجة القطعية قبل البناء عليه.", "judgment");
  if (is("final", "unknown")) add("fix", "final-unknown", "درجة الحكم غير معروفة", "لا يُنفذ في السجل إلا الحكم القطعي.", "اطلبوا من ديوان المحكمة ما يثبت أن الحكم اكتسب الدرجة القطعية.", "judgment");
  if (is("executed", "no", "unknown")) {
    add("fix", "not-executed", "الحكم لم يُنفذ في السجل", "لا يظهر المشتري السابق مالكًا في السجل حتى يُنفذ الحكم عبر دائرة التنفيذ.", "نفّذوا الحكم أولًا، ثم اطلبوا بيان قيد يذكر البائع مالكًا.", "judgment", "civil825");
    if (is("marks", "none")) add("stop", "no-lawsuit-mark", "لا توجد إشارة تحمي الحكم", "الدعوى لا تسري على الغير ما لم تُقيد إشارتها، فقد يكون العقار سُجل لمشترٍ آخر.", "ليتحقق محامٍ من المالك الحالي ومن تاريخ الإشارة قبل أي دفعة.", "registry", "lawsuitMark");
  }
  if (is("age", "yes")) add("stop", "expired", "الحكم قد يكون سقط بالتقادم", "تسقط قوة الحكم التنفيذية بمرور 15 سنة إن لم يُنفذ أو يُجدد.", "اسألوا محاميًا هل قُطع التقادم بمعاملة تنفيذية.", "judgment");
  if (is("age", "unknown")) add("fix", "age-unknown", "تاريخ الحكم غير معروف", "تسقط قوة الحكم التنفيذية بمرور 15 سنة إن لم يُنفذ أو يُجدد.", "اقرأوا تاريخ الحكم وتاريخ اكتسابه الدرجة القطعية.", "judgment");
  if (is("scope", "no")) add("stop", "scope", "الوكالة لا تخوّل نقل الملكية", "الوكالة التي لا تذكر البيع والفراغ والتسجيل صراحة لا تكفي لإتمام المعاملة.", "اطلبوا وكالة خاصة جديدة تذكر العقار ورقمه وهذه الصلاحيات كلها.", "poa");
  if (is("scope", "unknown")) add("fix", "scope-unknown", "نص الوكالة لم يُقرأ بعد", "الصلاحية تُعرف من النص المكتوب، لا من عنوان الوكالة.", "ابحثوا فيها عن «البيع» و«الفراغ» و«التسجيل» وعن رقم العقار.", "poa");
  if (is("irrevocable", "no")) add("stop", "revocable", "يمكن للمالك عزل الوكيل", "الوكالة العادية يستطيع المالك إلغاءها، فيتوقف البيع بعد أن دفعتم.", "اطلبوا وكالة غير قابلة للعزل لتعلق حق المشتري بها، أو حضور المالك بنفسه.", "poa");
  if (is("irrevocable", "unknown")) add("fix", "irrevocable-unknown", "لم يتضح هل الوكالة قابلة للعزل", "إن كانت قابلة للعزل استطاع المالك إلغاءها.", "ابحثوا في نصها عن عبارة «غير قابلة للعزل».", "poa");
  if (is("notary", "no", "unknown")) add("stop", "notary", "لم تُطابق الوكالة مع أصلها", "تزوير الوكالات من أكثر أساليب الاحتيال العقاري انتشارًا.", "راجعوا الكاتب بالعدل بالرقمين العام والخاص والتاريخ، واسألوا هل عُزل الوكيل.", "poa", "fraud");
  if (is("principal", "no", "unknown")) add("fix", "principal", "لم يؤكد المالك البيع بنفسه", "بعض المحتالين يستغل غياب المالك أو وفاته.", "تواصلوا مع المالك مباشرة، واسألوا محاميًا عن أثر وفاته على الوكالة إن كان متوفى.", "fraud");
  if (is("doc", "poa")) add("fix", "poa-unrecorded", "الوكالة لا تظهر في صحيفة العقار", "قد يبيع المالك العقار مرة ثانية أو يُحجز عليه وأنتم تحملون الوكالة.", "لا تكتفوا بالوكالة. سجلوا الملكية بها في أقرب وقت، ثم اطلبوا بيان قيد باسم المشتري.", "poa", "registry");

  // الشركاء والإشغال
  if (is("shares", "missing")) add("stop", "partners", "شركاء لم يوافقوا على البيع", "كل شريك يملك حصته، ولا يستطيع غيره بيعها عنه.", "اطلبوا توقيع كل الشركاء أو وكالاتهم، أو اقصروا البيع على حصة البائع.", "tabu");
  if (is("shares", "share")) add("fix", "undivided", "المبيع حصة شائعة", "المشتري يصبح شريكًا في العقار كله، ولا يملك جزءًا محددًا منه حتى القسمة.", "اسألوا الشركاء عن القسمة وعن رغبتهم في الشراء، واتفقوا كتابة على من ينتفع بأي جزء.", "tabu");
  if (is("shares", "unknown")) add("fix", "shares-unknown", "حصة البائع غير معروفة", "قد يملك البائع جزءًا من العقار فقط.", "اقرأوا عدد الأسهم مقابل اسمه في السند. المالك الوحيد يملك 2400 سهم.", "tabu");
  if (is("occupant", "other", "unknown")) add("fix", "occupant", buyer ? "تحققوا من شاغل العقار" : "وضّحوا للمشتري من يشغل العقار", "قد يكون للشاغل حق إيجار أو شراء سابق، وصار القضاة ملزمين بالكشف الميداني والتحقق منه.", "زوروا العقار، واطلبوا عقد الشاغل، واكتبوا موعد التسليم خاليًا في العقد.", "inspection");

  // نوع العقار
  if (is("build", "no", "unknown")) add("fix", "build", is("build", "no") ? "البناء مخالف أو لا يطابق وصفه" : "رخصة البناء غير مؤكدة", "المخالفة قد تعني غرامة أو إزالة، والوصف المختلف يؤخر المعاملة.", "اسألوا البلدية عن الرخصة وعن ضبوط المخالفات برقم العقار.");
  if (is("lease", "yes", "unknown")) add("fix", "lease", is("lease", "yes") ? "على المحل فروغ أو إيجار قديم" : "وضع إيجار المحل غير معروف", "قد يبقى المستأجر القديم في المحل بعد الشراء، وقيمة الفروغ مستقلة عن قيمة الملكية.", "اطلبوا عقد الإيجار، وحددوا كتابة: هل تشترون الملكية أم الفروغ أم كليهما؟");
  if (is("license", "no", "unknown")) add("fix", "license", "الترخيص الصناعي غير مؤكد", "المنشأة خارج المنطقة الصناعية أو بلا ترخيص قد تتوقف عن العمل.", "اسألوا البلدية عن الصفة التنظيمية ومديرية الصناعة عن الترخيص، وعن استطاعة الكهرباء.");
  if (is("plan", "no")) add("fix", "outside-plan", "الأرض خارج المخطط التنظيمي", "قد لا يُسمح بالبناء عليها، وسعرها يختلف عن أرض معدة للبناء.", "اطلبوا من البلدية بيانًا بصفة العقار التنظيمية قبل الاتفاق على السعر.");
  if (is("plan", "unknown")) add("fix", "plan-unknown", "الصفة التنظيمية غير معروفة", "تحدد هذه الصفة هل يمكن البناء، وعليها تتوقف نسبة الضريبة.", "اسألوا البلدية برقم العقار ومنطقته العقارية.", "salesTax");
  if (is("origin", "state")) add("stop", "state-land", "الأرض من أملاك الدولة أو الإصلاح الزراعي", "المنتفع بهذه الأرض ليس مالكًا حرًا لها، وقد لا يملك حق بيعها.", "اسألوا مديرية الزراعة والمصالح العقارية عن نوع الحق قبل أي اتفاق.");
  if (is("origin", "reclaimed")) add("stop", "reclaimed", "الأرض مستصلحة وتحتاج موافقة", "لا تُنقل ملكية الأرض المستصلحة إلا بموافقة خطية من وزارة الري.", "اطلبوا الموافقة الخطية قبل توقيع العقد.", "reclaimed");
  if (is("origin", "unknown")) add("fix", "origin-unknown", "أصل الأرض غير معروف", "أراضي الدولة والإصلاح الزراعي والمستصلحة لها قيود على البيع.", "اسألوا المصالح العقارية ومديرية الزراعة برقم العقار.", "reclaimed");
  if (is("border", "yes")) add("stop", "border", "أرض حدودية تحتاج ترخيصًا مسبقًا", "البيع في المناطق الحدودية خارج المخطط التنظيمي يحتاج ترخيصًا قبله، مع استثناءات منها البيع بين الأصول والفروع.", "قدّموا طلب الترخيص أو تأكدوا من الاستثناء قبل الدفع.", "border");
  if (is("border", "unknown")) add("fix", "border-unknown", "تأكدوا هل المنطقة حدودية", "البيع في المناطق الحدودية خارج المخطط التنظيمي يحتاج ترخيصًا مسبقًا.", "اسألوا مديرية المصالح العقارية عن منطقة العقار.", "border");
  if (is("well", "unlicensed", "unknown")) add("fix", "well", is("well", "unlicensed") ? "البئر بلا ترخيص" : "وضع البئر غير معروف", "البئر غير المرخصة قد تُغلق، وهي جزء كبير من سعر الأرض الزراعية.", "اطلبوا رخصة البئر واسألوا مديرية الموارد المائية عنها.");

  // الأشخاص والموافقات
  if (is("nationality", "no")) add("stop", "foreigner", "تملك غير السوري له شروط خاصة", "يحدد القانون شروط تملك غير السوريين وموافقاته.", "ليدرس محامٍ أهلية المشتري للتملك قبل دفع أي عربون.", "foreigners");
  if (is("gov", "as-suwayda") && is("doc", "judgment", "poa", "contract")) add("stop", "suwayda", "معاملات موقوفة في السويداء", "أوقفت وزارة العدل في أيار 2026 دعاوى البيوع ووكالات البيع ونقل الملكية تنفيذًا في المحافظة حتى إشعار آخر.", "اسألوا العدلية هل ما زال الوقف ساريًا قبل أي خطوة.", "suwayda");
  if (is("permit", "waiting", "no", "unknown")) add("fix", "permit", "وثيقة «لا مانع» لم تصدر بعد", "تُطلب للبيع والهبة ونقل الإرث ووكالة البيع، وذكر تحقيق صحفي أن انتظارها قد يتجاوز ثلاثة أشهر.", "قدّموا طلبها مبكرًا، ولا تربطوا العقد بموعد فراغ قبل صدورها.", "noObjection");

  out.sort((x, y) => Number(y.level === "stop") - Number(x.level === "stop"));
  const level = (out[0]?.level ?? "clear") as Level;
  return {
    level, findings: out,
    next: [
      ...(level === "clear" ? [] : ["عالج النقاط أعلاه، ثم أعد الفحص."]),
      "اطلب براءة ذمة العقار من المالية، واتفق كتابة مع الطرف الآخر على من يدفع الضريبة والرسوم.",
      buyer ? "اربط كل دفعة بخطوة منجزة، واترك الجزء الأكبر ليوم الفراغ." : "لا توقّع وكالة غير قابلة للعزل ولا تسلّم السند الأصلي قبل قبض الثمن.",
      buyer ? "بعد التسجيل اطلب بيان قيد جديدًا باسمك. عندها فقط صار العقار لك." : "بعد التسجيل احتفظ بنسخة من عقد الفراغ وإيصالات الدفع.",
    ],
  };
}

/** نص مختصر للمشاركة مع الطرف الآخر أو المحامي */
export function resultText(r: CheckResult): string {
  return [
    `فحص أوراق عقار في متاح: ${LEVELS[r.level].title}`,
    ...r.findings.map((f, i) => `${i + 1}. ${f.title}. ${f.do}`),
    `معلومات عامة وليست استشارة قانونية. تاريخ مراجعة القواعد: ${REVIEW.date}`,
  ].join("\n");
}
