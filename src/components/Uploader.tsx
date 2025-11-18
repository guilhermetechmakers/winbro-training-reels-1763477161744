import { useState, useRef, type DragEvent, type ChangeEvent } from "react"
import { Upload, X, FileVideo, Loader2, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface UploaderProps {
  onUpload: (file: File) => Promise<void>
  accept?: string
  maxSize?: number
  className?: string
  disabled?: boolean
}

export default function Uploader({
  onUpload,
  accept = "video/mp4,video/webm,video/quicktime,video/x-msvideo",
  maxSize = 500 * 1024 * 1024, // 500MB default
  className,
  disabled = false,
}: UploaderProps) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = (selectedFile: File): string | null => {
    if (selectedFile.size > maxSize) {
      return `File size exceeds maximum of ${formatFileSize(maxSize)}`
    }
    // Basic MIME type check
    if (accept && !accept.split(',').some(type => selectedFile.type.includes(type.split('/')[0]))) {
      return "File type not supported"
    }
    return null
  }

  const handleFile = async (selectedFile: File) => {
    const validationError = validateFile(selectedFile)
    if (validationError) {
      setError(validationError)
      return
    }

    setFile(selectedFile)
    setError(null)
    setSuccess(false)
    setProgress(0)
    setUploading(true)

    try {
      // Simulate progress for demo (in real app, use actual upload progress)
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      await onUpload(selectedFile)

      clearInterval(progressInterval)
      setProgress(100)
      setSuccess(true)
      setUploading(false)

      // Reset after 2 seconds
      setTimeout(() => {
        setFile(null)
        setSuccess(false)
        setProgress(0)
      }, 2000)
    } catch (err: any) {
      setError(err.message || "Upload failed")
      setUploading(false)
      setProgress(0)
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)

    if (disabled || uploading) return

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      handleFile(droppedFile)
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled && !uploading) {
      setIsDragActive(true)
    }
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      handleFile(selectedFile)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i]
  }

  const removeFile = () => {
    setFile(null)
    setError(null)
    setSuccess(false)
    setProgress(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && !uploading && fileInputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50",
          disabled || uploading
            ? "opacity-50 cursor-not-allowed"
            : "",
          error
            ? "border-destructive bg-destructive/5"
            : ""
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileInput}
          className="hidden"
          disabled={disabled || uploading}
        />
        <div className="flex flex-col items-center gap-4">
          {uploading ? (
            <>
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
              <div className="w-full max-w-xs">
                <Progress value={progress} className="mb-2" />
                <p className="text-sm text-muted-foreground">
                  Uploading... {Math.round(progress)}%
                </p>
              </div>
            </>
          ) : success ? (
            <>
              <CheckCircle2 className="h-12 w-12 text-success" />
              <p className="text-sm font-medium text-success">
                Upload successful!
              </p>
            </>
          ) : error ? (
            <>
              <AlertCircle className="h-12 w-12 text-destructive" />
              <p className="text-sm font-medium text-destructive">{error}</p>
            </>
          ) : (
            <>
              <Upload className="h-12 w-12 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground mb-1">
                  {isDragActive
                    ? "Drop the file here"
                    : "Drag & drop a video file here, or click to select"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Supported formats: MP4, WebM, MOV, AVI (max {formatFileSize(maxSize)})
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {file && !uploading && !success && (
        <div className="mt-4 p-4 bg-card border border-border rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileVideo className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(file.size)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              removeFile()
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
