function GatePanel({ children }: { children: React.ReactNode }) {
  return (
    <section className="design-gate">
      <div className="design-gate-intro">
        <div className="design-gate-copy">
          <p className="design-eyebrow">ALAZAB · Design</p>
          <h1>One workspace.<br />A clearer project portfolio.</h1>
          <p>Bring engineering project activity, governance and shared Autodesk data together.</p>
        </div>
        <div className="design-gate-features">
          <div><strong>Projects</strong><span>Inventory, lifecycle and closeout</span></div>
          <div><strong>People & access</strong><span>Memberships and permissions</span></div>
          <div><strong>Insights</strong><span>Activity, review and data health</span></div>
        </div>
      </div>
      <div className="design-gate-action">{children}</div>
    </section>
  );
}

export function SetupRequired({ problems }: { problems: string[] }) {
  return (
    <GatePanel>
      <span className="design-config-state">Setup required</span>
      <h2>Configuration incomplete</h2>
      <p>Ask your deployment administrator to complete the Autodesk integration, then restart the application.</p>
      <details className="design-setup-details">
        <summary>Configuration details</summary>
        <p>Set the required environment variables on the server using <code>.env.example</code> as a reference.</p>
        <ul>{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
      </details>
    </GatePanel>
  );
}

export function SignInRequired() {
  return (
    <GatePanel>
      <div className="design-autodesk">
        <span className="design-autodesk-mark"><img src="/autodesk-logo.png" alt="Autodesk" width={1619} height={1109} className="h-7 w-auto" /></span>
        <span>Autodesk Forma connection</span>
      </div>
      <h2>Welcome to ALAZAB Design</h2>
      <p>Sign in with your Autodesk account to access your authorized hub portfolio.</p>
      <a href="/api/aps/login" className="design-login-button">Sign in with Autodesk <span aria-hidden="true">→</span></a>
      <div className="design-access-note">
        <strong>Access requirements</strong>
        <p>Hub Admin or Executive Overview access is required. Administrative changes remain restricted to Hub Admin.</p>
      </div>
    </GatePanel>
  );
}
