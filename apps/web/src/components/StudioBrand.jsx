/* Mirqam wordmark with the product name after a hairline, as drawn in the studio design.
   `inverse` selects the white wordmark for the navy rail. */
export default function StudioBrand({ label, alt, inverse = false }) {
  return (
    <span className={`brand ${inverse ? 'brand-inverse' : ''}`}>
      <img src={inverse ? '/brand/studio-white.svg' : '/brand/studio-logo.svg'} alt={alt} width="66" height="49" />
      <span aria-hidden="true">{label}</span>
    </span>
  )
}
