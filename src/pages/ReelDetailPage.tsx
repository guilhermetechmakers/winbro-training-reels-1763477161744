import { useParams } from "react-router-dom"

export default function ReelDetailPage() {
  const { id } = useParams<{ id: string }>()
  
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Reel Detail</h1>
        <p className="text-muted-foreground">Reel ID: {id}</p>
        <p className="text-muted-foreground">Reel detail functionality coming soon</p>
      </div>
    </div>
  )
}
