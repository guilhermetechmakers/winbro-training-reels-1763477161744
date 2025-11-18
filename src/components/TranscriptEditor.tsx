import { useState, useEffect, useRef } from "react"
import { Play, Save, Undo2, Plus, Minus, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Transcript, TranscriptSegment, TranscriptWord } from "@/types"

interface TranscriptEditorProps {
  transcript: Transcript
  currentTime?: number
  onSeek?: (time: number) => void
  onSave?: (segments: TranscriptSegment[]) => void
  onCancel?: () => void
  className?: string
}

export default function TranscriptEditor({
  transcript,
  currentTime = 0,
  onSeek,
  onSave,
  onCancel,
  className,
}: TranscriptEditorProps) {
  const [editedSegments, setEditedSegments] = useState<TranscriptSegment[]>(transcript.segments)
  const [hasChanges, setHasChanges] = useState(false)
  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null)
  const [highlightedSegmentId, setHighlightedSegmentId] = useState<string | null>(null)
  const segmentRefs = useRef<{ [key: string]: HTMLDivElement | null }>({})

  // Find current segment based on currentTime
  useEffect(() => {
    const currentSegment = editedSegments.find(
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
  }, [currentTime, editedSegments])

  // Check for changes
  useEffect(() => {
    const segmentsChanged = JSON.stringify(editedSegments) !== JSON.stringify(transcript.segments)
    setHasChanges(segmentsChanged)
  }, [editedSegments, transcript.segments])

  const handleSegmentClick = (segment: TranscriptSegment) => {
    setHighlightedSegmentId(segment.id)
    onSeek?.(segment.start_time)
  }

  const handleWordClick = (word: TranscriptWord, segment: TranscriptSegment) => {
    onSeek?.(word.start_time)
    handleSegmentClick(segment)
  }

  const updateSegment = (segmentId: string, updates: Partial<TranscriptSegment>) => {
    setEditedSegments((prev) =>
      prev.map((seg) =>
        seg.id === segmentId ? { ...seg, ...updates } : seg
      )
    )
  }

  const adjustTimestamp = (segmentId: string, field: 'start_time' | 'end_time', delta: number) => {
    setEditedSegments((prev) =>
      prev.map((seg) => {
        if (seg.id === segmentId) {
          const newValue = Math.max(0, seg[field] + delta)
          return { ...seg, [field]: newValue }
        }
        return seg
      })
    )
  }

  const handleSave = () => {
    onSave?.(editedSegments)
  }

  const handleCancel = () => {
    setEditedSegments(transcript.segments)
    setHasChanges(false)
    onCancel?.()
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 1000)
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}`
  }

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <Card className="flex-1 flex flex-col">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Edit Transcript</CardTitle>
            <div className="flex items-center gap-2">
              {hasChanges && (
                <Badge variant="outline" className="text-xs">
                  Unsaved changes
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={!hasChanges}
              >
                <Undo2 className="h-4 w-4 mr-2" />
                Reset
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={!hasChanges}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto space-y-4">
          {editedSegments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No transcript segments available
            </div>
          ) : (
            editedSegments.map((segment) => {
              const isActive = highlightedSegmentId === segment.id
              const isCurrent =
                currentTime >= segment.start_time &&
                currentTime <= segment.end_time
              const isEditing = editingSegmentId === segment.id

              return (
                <div
                  key={segment.id}
                  ref={(el) => {
                    segmentRefs.current[segment.id] = el
                  }}
                  className={cn(
                    "p-4 rounded-lg border transition-all",
                    isCurrent
                      ? "bg-primary/10 border-primary shadow-sm"
                      : isActive
                      ? "bg-muted border-border"
                      : "bg-card border-border hover:bg-muted/50"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 flex-shrink-0"
                      onClick={() => handleSegmentClick(segment)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                          <Clock className="h-3 w-3" />
                          <span>{formatTime(segment.start_time)}</span>
                          <span>-</span>
                          <span>{formatTime(segment.end_time)}</span>
                        </div>
                        <div className="flex items-center gap-1 ml-auto">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => adjustTimestamp(segment.id, 'start_time', -0.1)}
                            title="Decrease start time by 0.1s"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => adjustTimestamp(segment.id, 'start_time', 0.1)}
                            title="Increase start time by 0.1s"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <Textarea
                            value={segment.text}
                            onChange={(e) =>
                              updateSegment(segment.id, { text: e.target.value })
                            }
                            className="min-h-[80px]"
                            onBlur={() => setEditingSegmentId(null)}
                            autoFocus
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingSegmentId(null)}
                            >
                              Done
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="cursor-text"
                          onClick={() => setEditingSegmentId(segment.id)}
                        >
                          <p className="text-sm leading-relaxed">{segment.text}</p>
                        </div>
                      )}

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

                      {segment.confidence !== undefined && (
                        <div className="text-xs text-muted-foreground">
                          Confidence: {Math.round(segment.confidence * 100)}%
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
