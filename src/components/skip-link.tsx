/** The first stop for a keyboard: past the header, straight to the page. Seen only while it has focus. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only z-50 bg-white px-5 py-3 text-[0.95rem] font-semibold text-black outline-2 outline-offset-0 outline-black focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:px-5 focus:py-3"
    >
      Skip to content
    </a>
  );
}
