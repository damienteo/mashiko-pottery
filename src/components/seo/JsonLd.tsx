export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Safe: serialized from server-side catalog objects via JSON.stringify
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
