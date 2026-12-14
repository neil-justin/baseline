import "./profile.css";

/**
 * Route skeleton — Profile (TEXT-FREE).
 * Mirrors the route's DEFAULT tab (Credentials — the Skills tab is removed;
 * skills live on My Plan / Careers): the named band with the initials seal
 * leading the identity cluster, the SHARED ScoreSequence composite with the
 * four-channel read (SP 45 · TP 30 · AR 15 · CC 10) → the bare 2-tab strip →
 * the Credentials panel's TWO cards (ledger card · professional-presence
 * card). NO real text — every label is a shape bar; one polite status
 * region announces. Pulse gated by prefers-reduced-motion (../v7.css .skel).
 */
export default function Loading() {
  return (
    <div className="v7profile" role="status" aria-busy="true" aria-label="Loading Profile">
      <div aria-hidden="true">
        <section className="scoreband">
          <div className="band">
            <div className="bandrow">
              <div className="who">
                <span className="skel" style={{ width: 88, height: 88, borderRadius: "50%", flex: "none" }} />
                <div>
                  <span className="skel" style={{ width: 84, height: 20 }} />
                  <span className="skel" style={{ width: "min(310px, 100%)", height: 17, marginTop: 6, display: "block" }} />
                </div>
              </div>
              <div className="composite-wrap">
                <div className="composite">
                  <span className="skel" style={{ width: 52, height: 46 }} />
                  <span className="skel" style={{ width: 34, height: 17 }} />
                </div>
                <span className="skel" style={{ width: "min(236px, 100%)", height: 13, marginTop: 8, display: "block" }} />
                <span className="skel" style={{ width: "min(250px, 100%)", height: 13, marginTop: 5, display: "block" }} />
              </div>
              <ul className="chanlist">
                {Array.from([45, 30, 15, 10], (w, i) => (
                  <li className="chan-row" key={i}>
                    <span className="skel" style={{ width: 116, height: 15, borderRadius: 6 }} />
                    <span className="chan-track">
                      <i style={{ width: 0 }} />
                    </span>
                    <span className="skel" style={{ width: 40, height: 15, borderRadius: 6 }} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* the bare tab strip — Credentials · Account (Skills tab removed) */}
        <div className="ptabs" role="presentation">
          {Array.from({ length: 2 }, (_, i) => (
            <div className="skel" style={{ width: i === 0 ? 116 : 96, height: 30, borderRadius: 6 }} key={i} />
          ))}
        </div>

        {/* the DEFAULT tab's committed stage: the Credentials panel */}
        <div className="plancards">
          {/* ledger card: head line + entry rows + caption lines */}
          <div className="card">
            <div className="head">
              <span className="skel" style={{ width: 110, height: 19 }} />
              <span className="skel" style={{ width: "min(260px, 100%)", height: 16 }} />
            </div>
            <div className="ledger">
              {Array.from({ length: 3 }, (_, r) => (
                <div className="lrow" key={r}>
                  <span className="skel" style={{ width: 20, height: 20, borderRadius: "50%", flex: "none" }} />
                  <span className="skel" style={{ width: "min(220px, 60%)", height: 17 }} />
                  <span className="skel" style={{ width: 84, height: 20, borderRadius: 999 }} />
                  <span className="skel" style={{ width: "min(300px, 100%)", height: 14, display: "block" }} />
                </div>
              ))}
            </div>
            <p className="lcap num">
              <span className="skel" style={{ width: "min(280px, 100%)", height: 15 }} />
              <br />
              <span className="skel" style={{ width: "min(240px, 100%)", height: 15 }} />
            </p>
          </div>

          {/* professional-presence card: head + declaration lines */}
          <div className="card">
            <div className="head">
              <span className="skel" style={{ width: 170, height: 19 }} />
              <span className="skel" style={{ width: "min(230px, 100%)", height: 16 }} />
            </div>
            <span className="skel" style={{ width: "min(320px, 100%)", height: 38, display: "block", borderRadius: 8 }} />
            <span className="skel" style={{ width: "min(260px, 100%)", height: 38, display: "block", borderRadius: 8, marginTop: 10 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
