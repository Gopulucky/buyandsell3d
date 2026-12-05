"use client";

import Link from "next/link";
import { Download, Package } from "lucide-react";
import { heroSentence, type StoreAvailability } from "@/lib/store-availability";
import { openAudiencePopup } from "@/lib/audience-schedule";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";

/**
 * The top of the home page, an Ink Black band: what the shop sells, the two ways to buy, and
 * the brand photograph (beside the headline on wide screens, below it on a phone). The first
 * button is the vermilion conversion button; the second is an outline.
 */
export function HomeHero({ availability }: { availability: StoreAvailability }) {
  const { printed } = availability;
  // The first button is the solid one: lead with what can be bought today.
  const emphasis = (primary: boolean) => ({
    variant: primary ? "cta" as const : "outline" as const,
    emphasis: primary ? "primary" : "secondary",
  });
  const digital = emphasis(!printed);
  const prints = emphasis(printed);
  const digitalButton = (
    <Button asChild size="lg" variant={digital.variant}>
      <Link href="/marketplace?format=digital" data-emphasis={digital.emphasis}>
        <Download size={18} aria-hidden="true" />Browse digital models
      </Link>
    </Button>
  );
  const printedButton = (
    <Button asChild size="lg" variant={prints.variant}>
      <Link href="/marketplace?format=physical" data-emphasis={prints.emphasis}>
        {printed
          ? <><Package size={18} aria-hidden="true" />Shop printed products</>
          : <>Printed products <span className="home-soon">Soon</span></>}
      </Link>
    </Button>
  );
  return (
    <section className="home-hero theme-ink" aria-labelledby="home-title">
      <div className="store-container">
        <div className="home-hero-copy">
          <p className="home-hero-kicker">{BRAND.positioning}</p>
          <h1 id="home-title" className="editorial">Ideas you can hold<span className="home-hero-stop">.</span></h1>
          <p className="home-hero-lead">{heroSentence(availability)}</p>
          <div className="home-actions">
            {printed ? <>{printedButton}{digitalButton}</> : <>{digitalButton}{printedButton}</>}
          </div>
          {!printed && <button type="button" className="market-text-link home-hero-ask" onClick={openAudiencePopup}>Tell us what you’d like us to make</button>}
        </div>
        <div className="home-hero-photo">
          {/* Pre-sized copies in public/hero, so no image service is needed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/parcel-1600.webp" srcSet="/hero/parcel-800.webp 800w, /hero/parcel-1600.webp 1600w"
            sizes="(min-width: 64rem) 55vw, 100vw" width={1600} height={990} fetchPriority="high" decoding="async"
            alt="A white parcel with ink-black and vermilion tape and a card reading “Ideas you can hold.”, next to a 3D-printed desk organiser" />
        </div>
      </div>
    </section>
  );
}
