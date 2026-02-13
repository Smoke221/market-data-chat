interface LoadingOverlayProps {
  visible: boolean
  text: string
}

export default function LoadingOverlay({ visible, text }: LoadingOverlayProps) {
  return (
    <div className={`loading-overlay ${!visible ? 'hidden' : ''}`}>
      <div className="spinner"></div>
      <p>{text}</p>
    </div>
  )
}
