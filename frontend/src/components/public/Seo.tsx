import { useEffect } from "react";

const siteName = "AFSHCI — Association des Femmes du Secteur Hôtelier de Côte d'Ivoire";

function setMeta(name: string, content: string, attribute: "name" | "property" = "name") {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function Seo({
  title,
  description,
  image,
  type = "website",
}: {
  title: string;
  description: string;
  image?: string;
  type?: "website" | "article";
}) {
  useEffect(() => {
    const pageTitle = title === "Accueil" ? siteName : `${title} | AFSHCI`;
    document.title = pageTitle;
    setMeta("description", description);
    setMeta("og:title", pageTitle, "property");
    setMeta("og:description", description, "property");
    setMeta("og:type", type, "property");
    setMeta("og:url", `${window.location.origin}${window.location.pathname}`, "property");
    if (image) {
      setMeta("og:image", new URL(image, window.location.origin).href, "property");
    } else {
      document.head.querySelector('meta[property="og:image"]')?.remove();
    }

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}${window.location.pathname}`;
  }, [description, image, title, type]);

  return null;
}
