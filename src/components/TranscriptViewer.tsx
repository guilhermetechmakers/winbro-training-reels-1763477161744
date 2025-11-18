import { useState, useEffect, useRef } from "react"
import { Search, Play } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Transcript, TranscriptSegment, TranscriptWord } from "@/types"

interface TranscriptViewerProps {
  transcript: Transcript
  currentTime?: number
  onSegmentClick?: (segment: TranscriptSegment) => void
  onWordClick?: (word: TranscriptWord, segment: TranscriptSegment) => void
  searchable?: boolean
  className?: string
}

export default function TranscriptViewer({
  transcript,
  currentTime = 0,
  onSegmentClick,
  onWordClick,
  searchable = true,
  className,
}: TranscriptViewerProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [highlightedSegmentId, setHighlightedSegmentId] = useState<string | null>(null)
  const segmentRefs = useRef<{ [key: string]: HTMLDivElement | null }>({})

  // Find current segment based on currentTime
  useEffect(() => {
    const currentSegment = transcript.segments.find(
      (segment) =>
        currentTime >= segment.start_time && currentTime <= segment.end_time
    )

    if (currentSegment) {
      setHighlightedSegmentId(currentSegment.id)
      // Scroll to segment
      const segmentElement = segmentRefs.current[currentSegment.id]
      if (segmentElement) {
        segmentElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        })
      }
    }
  }, [currentTime, transcript.segments])

  const handleSegmentClick = (segment: TranscriptSegment) => {
    setHighlightedSegmentId(segment.id)
    onSegmentClick?.(segment)
  }

  const handleWordClick = (word: TranscriptWord, segment: TranscriptSegment) => {
    onWordClick?.(word, segment)
    // Also trigger segment click to seek video
    handleSegmentClick(segment)
  }

  const filteredSegments = searchQuery
    ? transcript.segments.filter((segment) =>
        segment.text.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : transcript.segments

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const highlightText = (text: string, query: string) => {
    if (!query) return text

    const parts = text.split(new RegExp(`(${query})`, "gi"))
    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={index} className="bg-primary/20 text-primary font-medium">
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {searchable && (
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search transcript..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2">
        {filteredSegments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchQuery ? "No results found" : "No transcript available"}
          </div>
        ) : (
          filteredSegments.map((segment) => {
            const isActive = highlightedSegmentId === segment.id
            const isCurrent =
              currentTime >= segment.start_time &&
              currentTime <= segment.end_time

            return (
              <div
                key={segment.id}
                ref={(el) => {
                  segmentRefs.current[segment.id] = el
                }}
                className={cn(
                  "p-4 rounded-lg border transition-colors cursor-pointer",
                  isCurrent
                    ? "bg-primary/10 border-primary"
                    : isActive
                    ? "bg-muted border-border"
                    : "bg-card border-border hover:bg-muted/50"
                )}
                onClick={() => handleSegmentClick(segment)}
              >
                <div className="flex items-start gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSegmentClick(segment)
                    }}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-muted-foreground font-mono">
                        {formatTime(segment.start_time)} -{" "}
                        {formatTime(segment.end_time)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">
                      {searchQuery
                        ? highlightText(segment.text, searchQuery)
                        : segment.text}
                    </p>
                    {segment.words && segment.words.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {segment.words.map((word, wordIndex) => (
                          <button
                            key={wordIndex}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleWordClick(word, segment)
                            }}
                            className={cn(
                              "text-xs px-2 py-1 rounded transition-colors",
                              currentTime >= word.start_time &&
                                currentTime <= word.end_time
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground hover:bg-muted-foreground/20"
                            )}
                            title={`${formatTime(word.start_time)} - ${formatTime(word.end_time)}`}
                          >
                            {word.word}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
