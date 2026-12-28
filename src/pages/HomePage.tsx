import { useMemo } from "react";
import { CTASection } from "../components/home/CTASection";
import { EventsSection } from "../components/home/EventsSection";
import { FaqSection } from "../components/home/FaqSection";
import { FeaturedCourses } from "../components/home/FeaturedCourses";
import { GallerySection } from "../components/home/GallerySection";
import { HeroSection } from "../components/home/HeroSection";
import { MentorsSection } from "../components/home/MentorsSection";
import {
  PROGRAM_TRACKS,
  ProgramTracksSection,
} from "../components/home/ProgramTracksSection";
import { useSiteData } from "../context/SiteDataContext";
import { usePageSeo } from "../lib/seo";

export function HomePage() {
  const { faqs, settings } = useSiteData();
  const structuredData = useMemo(() => {
    const baseUrl = settings.websiteUrl.replace(/\/$/, "");
    const programsSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Program Belajar ${settings.brandName}`,
      description:
        "Empat jalur pembelajaran digital di Sukabumi dan online seluruh Indonesia: Kursus Online & Offline, Private Class & Bootcamp, Partnership & Kolaborasi, serta Corporate Training.",
      itemListElement: PROGRAM_TRACKS.map((track, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "Service",
          name: track.title,
          description: track.description,
          url: `${baseUrl}${track.to}`,
          provider: {
            "@type": "EducationalOrganization",
            name: settings.legalName,
            url: baseUrl,
          },
          areaServed: ["Sukabumi", "Jawa Barat", "Indonesia"],
        },
      })),
    };

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    };

    return [programsSchema, faqSchema];
  }, [faqs, settings]);

  usePageSeo({
    title: "ARIDEV STUDIO CREATIVE – Kursus & Pelatihan Digital",
    description:
      "Kursus coding Sukabumi, pelatihan digital, private class, dan pengembangan skill profesional online & offline bersama PT ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/",
    structuredData,
  });

  return (
    <>
      <HeroSection />
      <ProgramTracksSection />
      <FeaturedCourses />
      <GallerySection compact />
      <MentorsSection compact />
      <EventsSection />
      <FaqSection />
      <CTASection />
    </>
  );
}
