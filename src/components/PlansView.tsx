import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { PLATFORM_ARCHITECTURE, PRICING_TIERS } from "../data/catalog";

interface PlansViewProps {
  selectedPlanId: string;
  onSelectPlan: (planId: string) => void;
}

export function PlansView({ selectedPlanId, onSelectPlan }: PlansViewProps) {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="space-y-12">
      {/* Header + billing cycle */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-[#F2F0EC]">Plans & Commercial Licensing</h1>
          <p className="text-sm text-[#9B9A96]">
            Clear usage rights and transparent scaling for individual creators, churches, schools,
            independent musicians, film studios, and global broadcasters.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#262A34] bg-[#14161B] p-1 self-start">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              !annual ? "bg-[#1B1E25] text-[#F2F0EC]" : "text-[#9B9A96] hover:text-[#F2F0EC]"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              annual ? "bg-[#1B1E25] text-[#F2F0EC]" : "text-[#9B9A96] hover:text-[#F2F0EC]"
            }`}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>

      {/* 5-tier Plan Grid */}
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        {PRICING_TIERS.map((tier) => {
          const isActive = selectedPlanId === tier.id;
          const price = annual ? tier.annualPrice : tier.monthlyPrice;
          return (
            <article
              key={tier.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 space-y-5 transition-colors ${
                isActive
                  ? "border-[#D4943A] bg-[#1B1E25]"
                  : "border-[#262A34] bg-[#14161B]"
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">{tier.name}</h2>
                  <p className="text-xs text-[#9B9A96] mt-0.5">{tier.audience}</p>
                </div>

                <div>
                  <span className="font-display text-3xl font-bold tabular-nums text-[#F2F0EC]">{price}</span>
                  {price !== "Custom" && (
                    <span className="text-xs text-[#9B9A96]"> / month</span>
                  )}
                </div>

                <div className="space-y-2 border-t border-[#262A34] pt-4 text-xs">
                  <div>
                    <div className="text-[#9B9A96]">Allowance</div>
                    <div className="font-medium text-[#F2F0EC]">{tier.generationsLimit}</div>
                  </div>
                  <div>
                    <div className="text-[#9B9A96]">Exports</div>
                    <div className="font-medium text-[#F2F0EC]">{tier.audioExports}</div>
                  </div>
                  <div>
                    <div className="text-[#9B9A96]">Licensing</div>
                    <div className="font-medium text-[#D4943A]">{tier.commercialRights}</div>
                  </div>
                </div>

                <ul className="space-y-2 border-t border-[#262A34] pt-4 text-xs text-[#C5C4C0]">
                  {tier.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#3FA36C] mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(tier.id)}
                className={`w-full rounded-lg py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#D4943A] text-[#0D0E11]"
                    : "border border-[#262A34] bg-[#0D0E11] text-[#F2F0EC] hover:border-[#D4943A]"
                }`}
              >
                {isActive ? "Active workspace plan" : `Select ${tier.name}`}
              </button>
            </article>
          );
        })}
      </section>

      <p className="text-xs text-[#9B9A96]">
        Plan selection is stored locally for this workspace preview. Billing checkout and payment
        gateways are not active in this build.
      </p>

      {/* Licensing, Copyright & Voice Consent */}
      <section className="grid gap-8 lg:grid-cols-12 border-t border-[#262A34] pt-10">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#D4943A]" />
            <h2 className="font-display text-xl font-semibold text-[#F2F0EC]">
              Copyright, commercial rights & voice consent
            </h2>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#9B9A96]">
            <div>
              <h3 className="font-semibold text-[#F2F0EC]">Original creator ownership</h3>
              <p className="mt-1">
                Creators retain full rights to original lyrics, prompts, and vocal recordings they
                bring into MUSICGENIUS AI. Commercial release rights apply to songs exported under
                Professional, Studio, and Enterprise agreements.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#F2F0EC]">Voice cloning & consent policy</h3>
              <p className="mt-1">
                Unauthorized impersonation or cloning of real singers without verifiable written
                consent is strictly prohibited. All custom vocal models require identity verification
                and explicit opt-in permissions from the voice owner.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#F2F0EC]">Honest AI audio disclosure</h3>
              <p className="mt-1">
                This workspace clearly distinguishes between Gemini text blueprints, optional spoken
                TTS lyric recitals, Web Audio multitrack previews, and licensed singing engines so
                creators always know how each deliverable was produced.
              </p>
            </div>
          </div>
        </div>

        {/* Technology Architecture Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-[#262A34] bg-[#14161B] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F2F0EC]">Platform architecture</h2>
          <div className="divide-y divide-[#262A34] text-xs">
            {PLATFORM_ARCHITECTURE.map((row) => (
              <div key={row.layer} className="py-2.5 flex items-baseline justify-between gap-4">
                <span className="text-[#9B9A96] shrink-0">{row.layer}</span>
                <span className="text-right font-medium text-[#F2F0EC]">{row.stack}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 text-xs text-[#9B9A96]">
            Technology project founded by <span className="text-[#F2F0EC] font-medium">Nayituriki Emmanuel</span>.
          </div>
        </div>
      </section>
    </div>
  );
}
