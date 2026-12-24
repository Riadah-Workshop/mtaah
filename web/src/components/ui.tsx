import Link from "next/link";
import { Check } from "lucide-react";
import { LISTING_STATUS, type ListingStatus } from "@shared/catalog";

export function Logo({ white, className = "h-9" }: { white?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  const img = (src: string, extra = "") => <img src={src} alt="متاح" width={600} height={302} className={`${className} w-auto ${extra}`} />;
  if (white) return img("/logo-horizontal-white.svg");
  return <span className="logo contents">{img("/logo-horizontal.svg", "logo-light")}{img("/logo-horizontal-white.svg", "logo-dark")}</span>;
}

export function Avatar({ name, image, className = "size-10" }: { name: string; image?: string | null; className?: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" referrerPolicy="no-referrer" className={`${className} shrink-0 rounded-full object-cover`} />;
  }
  return <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full bg-soft font-display font-semibold text-brand`}>{[...name.trim()][0] ?? "م"}</span>;
}

const STATUS_STYLE: Record<ListingStatus, string> = {
  active: "bg-ok-soft text-ok", sold: "bg-soft text-ink", hidden: "bg-soft text-ink", pending: "bg-warn-soft text-warn", rejected: "bg-bad-soft text-bad",
};
export const StatusTag = ({ status }: { status: ListingStatus }) => (
  <span className={`tag ${STATUS_STYLE[status]}`}>{status === "active" && <Check className="size-3.5" strokeWidth={3} aria-hidden />}{LISTING_STATUS[status]}</span>
);

/** صفحة فارغة تقول ما الذي يمكن فعله تاليًا */
export function Empty({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" width={64} height={64} className="mb-4 opacity-25 grayscale" />
      <h2 className="text-xl">{title}</h2>
      <p className="mt-1 max-w-md text-muted">{text}</p>
      {href && <Link href={href} className="btn btn-fill mt-5">{action}</Link>}
    </div>
  );
}

export const FieldError = ({ id, children }: { id?: string; children?: React.ReactNode }) => (children ? <p id={id} role="alert" className="mt-1.5 text-sm font-semibold text-bad">{children}</p> : null);

export function SectionHead({ title, href, more = "عرض الكل" }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-xl md:text-2xl">{title}</h2>
      {href && <Link href={href} className="link shrink-0 py-1.5">{more}</Link>}
    </div>
  );
}

export const Stars = ({ value, className = "text-lg" }: { value: number; className?: string }) => (
  <span role="img" aria-label={`${value} من 5`} className={`${className} leading-none tracking-wide text-warn`}>{"★".repeat(Math.round(value))}<span className="text-field">{"★".repeat(5 - Math.round(value))}</span></span>
);
