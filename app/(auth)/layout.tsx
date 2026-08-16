import Link from "next/link";
import { PhoneCall } from "lucide-react";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen w-full">
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-white">
              <PhoneCall className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Magnora Outbound</span>
          </Link>
          {children}
        </div>
      </div>
      <div className="relative hidden w-1/2 overflow-hidden bg-slate-950 lg:block">
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative flex h-full flex-col justify-end p-14">
          <blockquote className="text-2xl font-medium leading-snug text-white">
            &ldquo;Import → Call → Outcome → Next. Nothing between your team and the phone.&rdquo;
          </blockquote>
          <p className="mt-4 text-sm text-slate-400">A modern, lightweight outbound sales cockpit.</p>
        </div>
      </div>
    </div>
  );
}
