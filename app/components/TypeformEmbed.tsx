import { useEffect, useRef } from "react";

declare global {
  interface Window {
    tf?: { load: () => void };
  }
}

const scriptUrl = "https://embed.typeform.com/next/embed.js";

/** Loads Typeform's script only on pages that show a form. */
export function TypeformEmbed({ id }: { id: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = container.current;
    if (!parent) return;

    // Typeform rewrites its element, so keep that element out of React's control.
    const form = document.createElement("div");
    form.dataset.tfLive = id;
    form.style.height = "100%";
    parent.replaceChildren(form);

    if (window.tf) {
      window.tf.load();
    } else if (!document.querySelector(`script[src="${scriptUrl}"]`)) {
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.async = true;
      document.body.append(script);
    }
    return () => parent.replaceChildren();
  }, [id]);

  return <div ref={container} style={{ width: "100%", height: 500 }} />;
}
