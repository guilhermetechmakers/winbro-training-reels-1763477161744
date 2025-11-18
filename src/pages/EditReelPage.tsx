import { useParams } from "react-router-dom"

export default function EditReelPage() {
  const { id } = useParams<{ id: string }>()
  
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Edit Reel</h1>
        <p className="text-muted-foreground">Reel ID: {id}</p>
        <p className="text-muted-foreground">Edit reel functionality coming soon</p>
      </div>
    </div>
  )
}
