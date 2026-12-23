import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"

export function SearchField({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (value: string) => void
}) {
  return (
    <label className="relative block w-44 max-w-full">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        className="h-9 rounded-lg border-border bg-background pl-9"
      />
    </label>
  )
}

export function matches(query: string, ...fields: string[]) {
  const term = query.trim().toLowerCase()
  return fields.some((field) => field.toLowerCase().includes(term))
}
