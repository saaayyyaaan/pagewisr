/**
 * A block of schema.org JSON-LD.
 *
 * The `<` escape is not decoration. Some of this data is a hostname somebody
 * else chose and a summary a model wrote about their page, and a `</script>`
 * appearing anywhere inside a JSON string would close the tag and put the rest
 * of the payload into the document as markup. `<` is valid inside a JSON
 * string and parses back to the same character, so the data survives intact
 * and the tag cannot be broken out of.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
