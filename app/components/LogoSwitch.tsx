import { useEffect, useState } from "react";

const storageKey = "pmp-logo";

/** The green tree. Clicking it swaps it for our original logo and back, and the choice is remembered. */
export function LogoSwitch() {
  const [tree, setTree] = useState(true);
  // Storage can be blocked by the browser, in which case the choice just isn't remembered.
  useEffect(() => {
    try {
      setTree(localStorage.getItem(storageKey) !== "logo");
    } catch {}
  }, []);

  function swap() {
    setTree(!tree);
    try {
      localStorage.setItem(storageKey, tree ? "logo" : "tree");
    } catch {}
  }

  return (
    <button type="button" className="logo-switch" onClick={swap} aria-label={tree ? "Switch to our original logo" : "Switch to the green tree logo"}>
      <img src={tree ? "/images/logo-tree.svg" : "/images/logo.webp"} alt="" width="72" height="72" />
    </button>
  );
}
