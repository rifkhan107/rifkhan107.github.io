// Structured data (schema.org JSON-LD) that tells search engines who the
// site is about: name, photo, job, certifications and profiles. Built from
// site.ts so it never disagrees with the page. Check the output with
// https://search.google.com/test/rich-results after changing it.
import { profile, socials, education, skills, certifications } from "./site";

export const portrait = { path: "/mohamed-rifkhan.jpg", width: 800, height: 800 };
export const ogImage = { path: "/og-image.jpg", width: 1200, height: 630, alt: `${profile.name}, ${profile.role}` };

// Other names people search for: the short name, the handle, and the full
// name as it appears on certificates.
const alternateNames = ["Rifkhan", "rifkhan107", "Jawahir Mohamed Rifkhan"];

export function structuredData(site: URL, page: { url: URL; title: string; profilePage?: boolean }) {
  const base = site.toString().replace(/\/$/, "");
  const ids = { person: `${base}/#person`, site: `${base}/#website`, portrait: `${base}/#portrait` };

  const person = {
    "@type": "Person",
    "@id": ids.person,
    name: profile.name,
    alternateName: alternateNames,
    jobTitle: profile.role,
    description: profile.description,
    url: `${base}/`,
    image: {
      "@type": "ImageObject",
      "@id": ids.portrait,
      url: `${base}${portrait.path}`,
      contentUrl: `${base}${portrait.path}`,
      width: portrait.width,
      height: portrait.height,
      caption: profile.name,
    },
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Kinniya", addressCountry: "LK" },
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school.replace(/,\s*UK$/, "") },
    knowsAbout: [...new Set(skills.flatMap((s) => s.items))],
    hasCredential: certifications.map((c) => ({
      "@type": "EducationalOccupationalCredential",
      name: c.title,
      credentialCategory: "certification",
      recognizedBy: { "@type": "Organization", name: c.issuer },
      ...(c.url ? { url: c.url } : {}),
    })),
    memberOf: {
      "@type": "Organization",
      name: "AWS Community Builders",
      url: "https://aws.amazon.com/developer/community/community-builders/",
    },
    sameAs: socials.map((s) => s.href),
  };

  const website = {
    "@type": "WebSite",
    "@id": ids.site,
    url: `${base}/`,
    name: profile.name,
    publisher: { "@id": ids.person },
  };

  const graph: object[] = [website, person];
  if (page.profilePage) {
    graph.push({
      "@type": "ProfilePage",
      "@id": `${page.url}#profile`,
      url: page.url.toString(),
      name: page.title,
      isPartOf: { "@id": ids.site },
      mainEntity: { "@id": ids.person },
      primaryImageOfPage: { "@id": ids.portrait },
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
