import { useEffect } from "react";

const DEFAULT_TITLE = "HomeSpace — Modern Furniture Marketplace";
const DEFAULT_DESC =
  "Discover, compare and order modern furniture from trusted sellers on HomeSpace.";

/** Sets the document title + meta description for a page. */
export function usePageMeta(title, description = DEFAULT_DESC) {
  useEffect(() => {
    document.title = title ? `${title} · HomeSpace` : DEFAULT_TITLE;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", description || DEFAULT_DESC);
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title, description]);
}

export default usePageMeta;
