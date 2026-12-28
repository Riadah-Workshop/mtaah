import { useLocalSearchParams } from "expo-router";
import { ArrowRight, CircleAlert, CircleCheck, OctagonAlert, RotateCcw, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import { checkProperty, firstUnanswered, LEVELS, presetAnswers, questionsFor, resultText, toggleAnswer, type Answers } from "@shared/property-check";
import { GuideNote, Numbered, SourceLinks } from "@/components/guide";
import { Btn, Card, FormScreen, T, Title } from "@/components/ui";
import { useColors } from "@/lib/theme";

/** سؤال واحد في كل مرة. الأجوبة تبقى في ذاكرة الشاشة ولا تُرسل ولا تُحفظ. */
export default function CheckScreen() {
  const [preset] = useState<Answers>(presetAnswers(useLocalSearchParams()));
  const [answers, setAnswers] = useState(preset);
  const [at, setAt] = useState<string | null>(() => firstUnanswered(preset)?.id ?? null);
  const questions = questionsFor(answers);
  const index = questions.findIndex((q) => q.id === at);
  const q = questions[index];
  // المفتاح يعيد التمرير إلى أعلى الشاشة مع كل سؤال
  if (!q) return <FormScreen key="result"><Result answers={answers} edit={() => setAt(questions.at(-1)!.id)} restart={() => { setAnswers({}); setAt("role"); }} /></FormScreen>;

  const picked = answers[q.id] ?? [];
  const pick = (value: string) => {
    const a = { ...answers, [q.id]: toggleAnswer(q, picked, value) };
    setAnswers(a);
    if (!q.multi) setAt(firstUnanswered(a)?.id ?? null);
  };
  return (
    <FormScreen key={q.id}>
      <Progress done={index} of={questions.length} />
      <View><Title>{q.title}</Title>{q.hint && <T color="muted">{q.hint}</T>}</View>
      <View style={{ gap: 10 }}>{q.options.map(([v, label]) => <Option key={v} label={label} multi={q.multi} on={picked.includes(v)} onPress={() => pick(v)} />)}</View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {index > 0 && <Btn kind="line" style={{ flex: 1 }} Icon={ArrowRight} label="السابق" onPress={() => setAt(questions[index - 1].id)} />}
        {(q.multi || picked.length > 0) && <Btn style={{ flex: 1 }} disabled={!picked.length} label={questions[index + 1] ? "التالي" : "أظهر النتيجة"} onPress={() => setAt(questions[index + 1]?.id ?? null)} />}
      </View>
      {index === 0 && <T size={14} color="muted">ضع الوثيقة أمامك وأجب عما هو مكتوب فيها. أجوبتك تبقى على جهازك ولا نطلب صورًا.</T>}
    </FormScreen>
  );
}

function Progress({ done, of }: { done: number; of: number }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <View accessible={false} style={{ height: 8, borderRadius: 4, backgroundColor: c.line, overflow: "hidden", flexDirection: "row" }}><View style={{ flex: done, backgroundColor: c.fill }} /><View style={{ flex: of - done }} /></View>
      <T size={14} color="muted">السؤال {done + 1} من {of}</T>
    </View>
  );
}

function Option({ label, on, multi, onPress }: { label: string; on: boolean; multi?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ checked: on }} onPress={onPress} style={({ pressed }) => ({ minHeight: 52, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: on ? c.brand : c.field, backgroundColor: on ? c.soft : c.surface, opacity: pressed ? 0.65 : 1 })}>
      <T bold color={on ? "brand" : "ink"}>{label}</T>
    </Pressable>
  );
}

const LOOK = { stop: ["bad-soft", "bad", OctagonAlert], fix: ["warn-soft", "warn", CircleAlert], clear: ["ok-soft", "ok", CircleCheck] } as const;

function Result({ answers, edit, restart }: { answers: Answers; edit: () => void; restart: () => void }) {
  const c = useColors();
  const r = checkProperty(answers);
  const [bg, fg, Icon] = LOOK[r.level];
  return (
    <>
      <View style={{ flexDirection: "row", gap: 12, backgroundColor: c[bg], borderRadius: 20, padding: 16 }}><Icon size={32} color={c[fg]} /><View style={{ flex: 1 }}><Title size={20} color={fg}>{LEVELS[r.level].title}</Title><T>{LEVELS[r.level].text}</T></View></View>
      {r.findings.map((f) => (
        <Card key={f.id} style={{ gap: 6 }}>
          <T bold size={13} color={LOOK[f.level][1]}>{f.level === "stop" ? "يوقف الدفع" : "يحتاج حلًا"}</T>
          <Title size={18}>{f.title}</Title><T>{f.why}</T><T><T bold>ما العمل؟ </T>{f.do}</T><SourceLinks ids={f.sources} />
        </Card>
      ))}
      <Card><Title size={18}>خطواتك التالية</Title><Numbered items={r.next.map((text) => ({ text }))} /></Card>
      <Btn Icon={Share2} label="شارك النتيجة" onPress={() => void Share.share({ message: resultText(r) }).catch(() => {})} />
      <View style={{ flexDirection: "row", gap: 8 }}><Btn small style={{ flex: 1 }} kind="line" Icon={ArrowRight} label="عدّل أجوبتك" onPress={edit} /><Btn small style={{ flex: 1 }} kind="line" Icon={RotateCcw} label="فحص جديد" onPress={restart} /></View>
      <GuideNote />
    </>
  );
}
