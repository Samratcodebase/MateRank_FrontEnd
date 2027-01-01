import './FeatureFlagsView.css'

export function FeatureFlagsView({ features, displayedFeatures, toggleFeature }) {
  return (
    <section>
      <div className="admin-page-heading"><div><span>System controls</span><h1>Feature flags</h1></div></div>
      <div className="feature-list">{displayedFeatures.map((feature) => (
        <label key={feature.key} className={feature.key === 'materank.public' ? 'public-feature-row' : ''}>
          <span><strong>{feature.key === 'materank.public' ? 'Public MateRank app' : feature.key === 'topthree.public' ? 'Who Is Your Top Three public mode' : feature.label || feature.key}</strong><small>{feature.description}</small></span>
          <input type="checkbox" checked={feature.enabled} onChange={() => toggleFeature(feature)} />
        </label>
      ))}{!features.length && <div className="feature-notice">Only the public app flag is shown. Other flags will appear when returned by the API.</div>}</div>
    </section>
  )
}
