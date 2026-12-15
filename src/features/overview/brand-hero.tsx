import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { ButtonLink, Icon } from "@/components/ui";
import type { Tenant } from "@/domain/types";
import type { BrandKit } from "@/lib/brand-kits";
import { cn } from "@/lib/cn";

/** Overview hero for the Cosnova presentation: one shared theme, one composition per brand. */
export function BrandHero({
  tenant,
  kit,
  image,
}: {
  tenant: Tenant;
  kit: BrandKit;
  image: string;
}) {
  const top = tenant.products[0];
  return (
    <section
      className={cn(
        "brand-hero",
        `brand-hero-${tenant.id}`,
        kit.hero.dark && `theme-${tenant.theme} scheme-dark`,
      )}
    >
      <div className="brand-hero-photo">
        <img src={image} alt={kit.hero.alt} />
      </div>
      <div className="hero-copy">
        <BrandWordmark
          wordmark={kit.wordmark}
          name={tenant.name}
          scale={1.15}
        />
        <h2>
          {kit.hero.title[0]}
          <br />
          <em>{kit.hero.title[1]}</em>
        </h2>
        <p>{kit.hero.text}</p>
        <ButtonLink variant="primary" href="/intelligence">
          Explore your opportunities
          <Icon name="ArrowUpRight" size={16} />
        </ButtonLink>
        <div className="hero-proof">
          <span className="live-dot" />
          {tenant.products.length
            ? `${tenant.products.length} product signals for ${tenant.name}`
            : `Your next chapter starts here, ${tenant.name}`}
          <span>Updated today</span>
        </div>
      </div>
      <div className="brand-hero-insight">
        <span className="float-icon">
          <Icon name="TrendingUp" size={18} />
        </span>
        <div>
          <span>A trend worth your attention</span>
          <strong>{kit.trend}</strong>
          {top && top.trend > 0 && (
            <small>
              <b>+{top.trend}%</b> interest this month
            </small>
          )}
        </div>
      </div>
    </section>
  );
}
