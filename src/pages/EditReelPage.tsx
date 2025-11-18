import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
  ArrowLeft,
  Save,
  History,
  RotateCcw,
  RefreshCw,
  FileText,
  Lock,
  ChevronRight,
  XCircle,
} from "lucide-react"
import { useReel, useUpdateReel } from "@/hooks/useReels"
import {
  useReelVersions,
  useReelChangeHistory,
  useRevertVersion,
  useUpdateTranscript,
  useReprocessVideo,
  useReprocessJob,
  useReelPermissions,
  useUpdatePermissions,
} from "@/hooks/useReelManagement"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { format } from "date-fns"
import VideoPlayer from "@/components/VideoPlayer"
import TranscriptEditor from "@/components/TranscriptEditor"
import { cn } from "@/lib/utils"
import type { TranscriptSegment } from "@/types"

const metadataSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  machine_model: z.string().optional(),
  tooling: z.string().optional(),
  process_step: z.string().optional(),
  tags: z.string().optional(),
  skill_level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  status: z.enum(["draft", "pending", "published", "archived"]).optional(),
  change_note: z.string().optional(),
})

type MetadataFormData = z.infer<typeof metadataSchema>

export default function EditReelPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [currentTime, setCurrentTime] = useState(0)
  const [showRevertDialog, setShowRevertDialog] = useState(false)
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null)
  const [reprocessJobId, setReprocessJobId] = useState<string | null>(null)

  const { data: reel, isLoading: isLoadingReel } = useReel(id || "")
  const { data: versions } = useReelVersions(id || "")
  const { data: changeHistory } = useReelChangeHistory(id || "")
  const { data: permissions } = useReelPermissions(id || "")
  const { data: reprocessJob } = useReprocessJob(id || "", reprocessJobId || undefined)

  const updateReel = useUpdateReel()
  const revertVersion = useRevertVersion()
  const updateTranscript = useUpdateTranscript()
  const reprocessVideo = useReprocessVideo()
  const updatePermissions = useUpdatePermissions()

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    watch,
  } = useForm<MetadataFormData>({
    resolver: zodResolver(metadataSchema),
    defaultValues: {
      title: reel?.title || "",
      description: reel?.description || "",
      machine_model: reel?.machine_model || "",
      tooling: reel?.tooling || "",
      process_step: reel?.process_step || "",
      tags: reel?.tags?.join(", ") || "",
      skill_level: reel?.skill_level,
      status: reel?.status,
    },
  })

  // Reset form when reel data loads
  useEffect(() => {
    if (reel) {
      reset({
        title: reel.title,
        description: reel.description,
        machine_model: reel.machine_model || "",
        tooling: reel.tooling || "",
        process_step: reel.process_step || "",
        tags: reel.tags?.join(", ") || "",
        skill_level: reel.skill_level,
        status: reel.status,
      })
    }
  }, [reel, reset])

  const onSubmit = async (data: MetadataFormData) => {
    if (!id) return

    const tags = data.tags
      ? data.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
      : []

    updateReel.mutate(
      {
        id,
        updates: {
          title: data.title,
          description: data.description,
          machine_model: data.machine_model,
          tooling: data.tooling,
          process_step: data.process_step,
          tags,
          skill_level: data.skill_level,
          status: data.status,
          change_note: data.change_note,
        },
      },
      {
        onSuccess: () => {
          reset(data)
        },
      }
    )
  }

  const handleRevertVersion = () => {
    if (!id || !selectedVersionId) return

    revertVersion.mutate(
      { reelId: id, versionId: selectedVersionId },
      {
        onSuccess: () => {
          setShowRevertDialog(false)
          setSelectedVersionId(null)
        },
      }
    )
  }

  const handleSaveTranscript = (segments: TranscriptSegment[]) => {
    if (!id) return

    updateTranscript.mutate({
      reelId: id,
      transcript: {
        segments: segments.map((seg) => ({
          id: seg.id,
          start_time: seg.start_time,
          end_time: seg.end_time,
          text: seg.text,
          words: seg.words,
        })),
      },
    })
  }

  const handleReprocess = (formats: string[]) => {
    if (!id) return

    reprocessVideo.mutate(
      {
        reelId: id,
        options: {
          output_formats: formats,
        },
      },
      {
        onSuccess: (job) => {
          setReprocessJobId(job.id)
          toast.success("Video reprocessing started!")
        },
      }
    )
  }

  const handleUpdatePermissions = (visibility: "tenant" | "public" | "internal") => {
    if (!id) return

    updatePermissions.mutate({
      reelId: id,
      permissions: {
        visibility,
      },
    })
  }

  const handleSeek = (time: number) => {
    setCurrentTime(time)
  }

  if (isLoadingReel) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!reel) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <XCircle className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">Reel not found</h2>
        <p className="text-muted-foreground">The reel you're looking for doesn't exist.</p>
        <Button onClick={() => navigate("/library")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Library
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/library")}
            className="btn-hover"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link
                to="/library"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Library
              </Link>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Edit Reel</span>
            </div>
            <h1 className="text-3xl font-bold">{reel.title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={reel.status === "published" ? "success" : "archived"}
            className="text-xs"
          >
            {reel.status?.toUpperCase()}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="metadata" className="space-y-6">
        <TabsList>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
          <TabsTrigger value="transcript">Transcript</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="reprocess">Reprocess</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        {/* Metadata Tab */}
        <TabsContent value="metadata" className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Form */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Edit Metadata</CardTitle>
                    <CardDescription>
                      Update the reel's metadata and information
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title *</Label>
                      <Input
                        id="title"
                        {...register("title")}
                        className={cn(errors.title && "border-destructive")}
                      />
                      {errors.title && (
                        <p className="text-sm text-destructive">{errors.title.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        {...register("description")}
                        rows={4}
                        className={cn(errors.description && "border-destructive")}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="machine_model">Machine Model</Label>
                        <Input
                          id="machine_model"
                          {...register("machine_model")}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="tooling">Tooling</Label>
                        <Input
                          id="tooling"
                          {...register("tooling")}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="process_step">Process Step</Label>
                      <Input
                        id="process_step"
                        {...register("process_step")}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tags">Tags (comma-separated)</Label>
                      <Input
                        id="tags"
                        {...register("tags")}
                        placeholder="e.g., setup, maintenance, troubleshooting"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="skill_level">Skill Level</Label>
                        <Select
                          value={watch("skill_level") || ""}
                          onValueChange={(value) =>
                            reset({ ...watch(), skill_level: value as any })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select skill level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="beginner">Beginner</SelectItem>
                            <SelectItem value="intermediate">Intermediate</SelectItem>
                            <SelectItem value="advanced">Advanced</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select
                          value={watch("status") || ""}
                          onValueChange={(value) =>
                            reset({ ...watch(), status: value as any })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="change_note">Change Note (optional)</Label>
                      <Textarea
                        id="change_note"
                        {...register("change_note")}
                        rows={2}
                        placeholder="Describe what you changed and why..."
                      />
                    </div>
                  </CardContent>
                  <div className="flex justify-end gap-2 p-6 pt-0">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => reset()}
                      disabled={!isDirty}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={!isDirty || updateReel.isPending}
                    >
                      {updateReel.isPending ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              </div>

              {/* Change History Sidebar */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <History className="h-5 w-5" />
                      Change History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {changeHistory && changeHistory.length > 0 ? (
                      <div className="space-y-4 max-h-[600px] overflow-y-auto">
                        {changeHistory.map((change) => (
                          <div
                            key={change.id}
                            className="pb-4 border-b last:border-0 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{change.field_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(change.changed_at), "MMM d, yyyy")}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground space-y-1">
                              {change.old_value && (
                                <div>
                                  <span className="font-medium">From:</span> {change.old_value}
                                </div>
                              )}
                              {change.new_value && (
                                <div>
                                  <span className="font-medium">To:</span> {change.new_value}
                                </div>
                              )}
                            </div>
                            {change.change_note && (
                              <p className="text-xs text-muted-foreground italic">
                                {change.change_note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        No change history available
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </TabsContent>

        {/* Transcript Tab */}
        <TabsContent value="transcript" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Video Player</CardTitle>
              </CardHeader>
              <CardContent>
                <VideoPlayer
                  videoUrl={reel.video_url}
                  thumbnailUrl={reel.thumbnail_url}
                  transcriptSegments={reel.transcript?.segments}
                  onTimeUpdate={setCurrentTime}
                  onSeek={handleSeek}
                  currentTime={currentTime}
                  className="aspect-video"
                />
              </CardContent>
            </Card>

            {reel.transcript ? (
              <TranscriptEditor
                transcript={reel.transcript}
                currentTime={currentTime}
                onSeek={handleSeek}
                onSave={handleSaveTranscript}
                className="h-full"
              />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center min-h-[400px]">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Transcript Available</h3>
                  <p className="text-sm text-muted-foreground text-center mb-4">
                    This reel doesn't have a transcript yet. You can request transcription from the
                    upload page.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Versions Tab */}
        <TabsContent value="versions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Version History
              </CardTitle>
              <CardDescription>
                View and revert to previous versions of this reel
              </CardDescription>
            </CardHeader>
            <CardContent>
              {versions && versions.length > 0 ? (
                <div className="space-y-4">
                  {versions.map((version) => (
                    <div
                      key={version.id}
                      className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              Version {version.version_number}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {format(new Date(version.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {version.change_note && (
                            <p className="text-sm text-muted-foreground max-w-md text-right">
                              {version.change_note}
                            </p>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedVersionId(version.id)
                              setShowRevertDialog(true)
                            }}
                          >
                            <RotateCcw className="h-4 w-4 mr-2" />
                            Revert
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No version history available
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reprocess Tab */}
        <TabsContent value="reprocess" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                Reprocess Video
              </CardTitle>
              <CardDescription>
                Re-encode the video in different formats or quality settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {reprocessJob && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Reprocessing Status</span>
                        <Badge
                          variant={
                            reprocessJob.status === "completed"
                              ? "success"
                              : reprocessJob.status === "failed"
                              ? "destructive"
                              : "default"
                          }
                        >
                          {reprocessJob.status.toUpperCase()}
                        </Badge>
                      </div>
                      {reprocessJob.progress !== undefined && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{reprocessJob.progress}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${reprocessJob.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                      {reprocessJob.error_message && (
                        <p className="text-sm text-destructive">{reprocessJob.error_message}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-4">
                <div>
                  <Label>Output Formats</Label>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    {["HLS", "MP4", "WebM", "DASH"].map((format) => (
                      <Button
                        key={format}
                        variant="outline"
                        onClick={() => handleReprocess([format])}
                        disabled={reprocessVideo.isPending}
                        className="justify-start"
                      >
                        {format}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Permissions & Visibility
              </CardTitle>
              <CardDescription>
                Control who can view and edit this reel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Visibility</Label>
                <Select
                  value={permissions?.visibility || "tenant"}
                  onValueChange={(value: "tenant" | "public" | "internal") =>
                    handleUpdatePermissions(value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tenant">Tenant Only</SelectItem>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="internal">Internal</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {permissions?.visibility === "tenant" &&
                    "Only users in your organization can view this reel"}
                  {permissions?.visibility === "public" &&
                    "Anyone can view this reel"}
                  {permissions?.visibility === "internal" &&
                    "Only internal team members can view this reel"}
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>View Permission</Label>
                    <p className="text-xs text-muted-foreground">
                      Users can view this reel
                    </p>
                  </div>
                  <Badge variant={permissions?.can_view ? "success" : "outline"}>
                    {permissions?.can_view ? "Enabled" : "Disabled"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Edit Permission</Label>
                    <p className="text-xs text-muted-foreground">
                      Users can edit this reel
                    </p>
                  </div>
                  <Badge variant={permissions?.can_edit ? "success" : "outline"}>
                    {permissions?.can_edit ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Revert Version Dialog */}
      <Dialog open={showRevertDialog} onOpenChange={setShowRevertDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revert to Previous Version?</DialogTitle>
            <DialogDescription>
              This will restore the reel to the selected version. All changes made after that
              version will be lost. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRevertDialog(false)
                setSelectedVersionId(null)
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRevertVersion}
              disabled={revertVersion.isPending}
            >
              {revertVersion.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Reverting...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Revert Version
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
