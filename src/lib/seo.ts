import { useEffect } from "react";
import { SITE_CONFIG } from "./constants";
import { isSafeHttpUrl } from "./urlSafety";

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: "website" | "article";
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMetaTag(
  attribute: "name" | "property",
  key: string,
  content: string
): void {
  let element = document.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export function usePageSeo(config: SeoConfig): void {
  useEffect(() => {
    const fullTitle = config.title.includes(SITE_CONFIG.brandName)
      ? config.title
      : `${config.title} | ${SITE_CONFIG.brandName}`;

    document.title = fullTitle;

    const baseUrl = SITE_CONFIG.websiteUrl.replace(/\/$/, "");
    const canonicalUrl = `${baseUrl}${config.canonicalPath}`;

    upsertMetaTag("name", "description", config.description);
    upsertMetaTag("property", "og:title", fullTitle);
    upsertMetaTag("property", "og:description", config.description);
    upsertMetaTag("property", "og:type", config.ogType ?? "website");
    upsertMetaTag("property", "og:url", canonicalUrl);
    upsertMetaTag("name", "twitter:title", fullTitle);
    upsertMetaTag("name", "twitter:description", config.description);
    upsertCanonical(canonicalUrl);

    if (config.noIndex) {
      upsertMetaTag("name", "robots", "noindex, nofollow");
    } else {
      upsertMetaTag("name", "robots", "index, follow");
    }

    const scriptId = "aridev-structured-data";
    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      existingScript.remove();
    }

    const sameAs = [
      SITE_CONFIG.socialLinks.instagram,
      SITE_CONFIG.socialLinks.linkedin,
      SITE_CONFIG.socialLinks.youtube,
      SITE_CONFIG.socialLinks.github,
    ].filter((url): url is string => isSafeHttpUrl(url));

    const baseOrgSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      name: SITE_CONFIG.legalName,
      alternateName: SITE_CONFIG.brandName,
      foundingDate: String(SITE_CONFIG.foundedYear),
      description:
        "Lembaga pendidikan digital dan pelatihan keterampilan profesional untuk individu, mahasiswa, perusahaan, dan instansi di Sukabumi dan seluruh Indonesia.",
      url: baseUrl,
      logo: `${baseUrl}/assets/aistudio/Aridev_Course_Education_Logo_f51771a0.png`,
      ...(SITE_CONFIG.whatsappNumber
        ? { telephone: `+${SITE_CONFIG.whatsappNumber}` }
        : {}),
      ...(SITE_CONFIG.contactEmail ? { email: SITE_CONFIG.contactEmail } : {}),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Sukabumi",
        addressRegion: "Jawa Barat",
        addressCountry: "ID",
      },
      areaServed: ["Sukabumi", "Jawa Barat", "Indonesia"],
      ...(sameAs.length > 0 ? { sameAs } : {}),
    };

    const websiteSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_CONFIG.brandName,
      url: baseUrl,
      inLanguage: "id-ID",
    };

    const extraSchemas = config.structuredData
      ? Array.isArray(config.structuredData)
        ? config.structuredData
        : [config.structuredData]
      : [];

    const payload = [baseOrgSchema, websiteSchema, ...extraSchemas];
    const serialized = JSON.stringify(payload)
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026");
    const script = document.createElement("script");
    script.id = scriptId;
    script.type = "application/ld+json";
    script.textContent = serialized;
    document.head.appendChild(script);
  }, [
    config.title,
    config.description,
    config.canonicalPath,
    config.ogType,
    config.noIndex,
    config.structuredData,
  ]);
}

export function buildBreadcrumbSchema(
  items: { name: string; path: string }[]
): Record<string, unknown> {
  const baseUrl = SITE_CONFIG.websiteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`,
    })),
  };
}
