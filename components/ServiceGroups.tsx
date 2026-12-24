import Link from "next/link";
import { categories, productsByCategory, serviceGallery, type Product } from "@/lib/products";
import SiteImage from "@/components/SiteImage";

type Props = {
  /** Heading level for category titles. Use 2 on the /services hub, 3 on the home page. */
  categoryLevel?: 2 | 3;
  /** Heading level for individual service names. */
  serviceLevel?: 2 | 3 | 4;
  /** Limit the number of categories rendered (default: all six). */
  limit?: number;
};

function ServiceCard({ p, level }: { p: Product; level: 2 | 3 | 4 }) {
  const Title = `h${level}` as "h2" | "h3" | "h4";
  const image = serviceGallery(p)[0];
  return (
    <Link href={`/${p.slug}`} className="card service-card">
      <div className="media">
        {image ? (
          <SiteImage
            src={image}
            alt={`${p.name} sample`}
            loading="lazy"
            width={800}
            height={533}
            sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw"
          />
        ) : null}
      </div>
      <div className="card-body">
        <Title className="card-title">{p.name}</Title>
        <p>{p.short}</p>
        <span className="link-arrow">Explore service &rarr;</span>
      </div>
    </Link>
  );
}

/**
 * Category-grouped service listing. Renders only the approved 18 services
 * across the six approved categories (pending slots are not listed).
 */
export default function ServiceGroups({ categoryLevel = 3, serviceLevel = 4, limit }: Props) {
  const CategoryTitle = `h${categoryLevel}` as "h2" | "h3";
  const list = typeof limit === "number" ? categories.slice(0, limit) : categories;

  return (
    <div className="service-groups">
      {list.map((c) => {
        const items = productsByCategory(c.slug);
        return (
          <section key={c.slug} className="service-group" aria-labelledby={`cat-${c.slug}`}>
            <div className="service-group-head">
              <div>
                <CategoryTitle id={`cat-${c.slug}`} className="service-group-title">
                  {c.name}
                </CategoryTitle>
                <p className="muted service-group-intro">{c.short}</p>
              </div>
              <Link className="link-arrow service-group-link" href={`/services/${c.slug}`}>
                View category &rarr;
              </Link>
            </div>
            <div className="grid services-grid">
              {items.map((p) => (
                <ServiceCard key={p.slug} p={p} level={serviceLevel} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
