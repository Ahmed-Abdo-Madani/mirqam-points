/* Mirqam wordmark with the product name after a hairline, as drawn in the studio design.
   `inverse` is for the navy rail; elsewhere the white version takes over in dark mode (studio.css). */
export default function StudioBrand({ label, alt, inverse = false }) {
  return (
    <span className={`brand ${inverse ? 'brand-inverse' : ''}`}>
      {!inverse && <img className="brand-day" src="/brand/studio-logo.svg" alt={alt} width="66" height="49" />}
      <img className="brand-night" src="/brand/studio-white.svg" alt={inverse ? alt : ''} width="66" height="49" />
      <span aria-hidden="true">{label}</span>
    </span>
  )
}
