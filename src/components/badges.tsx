import type { Verdict } from "@/modules/check/types";
import { VERDICT_LABELS } from "@/modules/check/types";
import { SEVERITY_LABELS, type Severity } from "@/modules/findings/findings";

const VERDICT_STYLE: Record<Verdict, string> = { leaky: "bg-leak-soft text-leak", unclear: "bg-unclear-soft text-unclear", safe: "bg-safe-soft text-safe", not_checked: "bg-code text-muted" };
const SEVERITY_STYLE: Record<Severity, string> = { critical: "bg-leak text-bg", high: "bg-leak-soft text-leak", medium: "bg-unclear-soft text-unclear" };
const badge = "inline-block rounded px-2 py-0.5 text-xs font-bold whitespace-nowrap";

export const VerdictBadge = ({ verdict }: { verdict: Verdict }) => <span className={`${badge} ${VERDICT_STYLE[verdict]}`}>{VERDICT_LABELS[verdict]}</span>;
export const SeverityBadge = ({ severity }: { severity: Severity }) => <span className={`${badge} ${SEVERITY_STYLE[severity]}`}>{SEVERITY_LABELS[severity]}</span>;
