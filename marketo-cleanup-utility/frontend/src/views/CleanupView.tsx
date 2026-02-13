export default function CleanupView() {
  return (
    <div className="view">
      <div className="view-header">
        <h1>Cleanup Tool</h1>
        <p>Manage and clean up your Marketo lists</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Coming Soon</h3>
        </div>
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px', opacity: 0.3 }}>🧹</div>
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>Advanced cleanup tools are being developed</h3>
          <p style={{ fontSize: '14px' }}>Check back soon for automated list cleanup and optimization features</p>
        </div>
      </div>
    </div>
  )
}
