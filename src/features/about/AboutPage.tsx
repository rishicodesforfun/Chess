import { copy } from '../../content/copy'
export function AboutPage() {
  return (
    <section
      style={{
        maxWidth: '680px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
      }}
      aria-label={copy.AboutPage.aboutAndLicence}
    >
      <div className="tool-section">
        <h1 style={{ marginTop: 0 }}>{copy.AboutPage.aboutPlayYourself}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.AboutPage.playYourselfIsALocalFirstChess}
        </p>
      </div>

      <div className="tool-section">
        <h2 style={{ marginTop: 0, fontSize: 'var(--text-lg)' }}>
          {copy.AboutPage.privacyLocalStorage}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          {copy.AboutPage.yourGamesSQLiteDatabaseStockfishEvaluationCache}
        </p>
      </div>

      <div className="tool-section">
        <h2 style={{ marginTop: 0, fontSize: 'var(--text-lg)' }}>
          {copy.AboutPage.licenceCredits}
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.AboutPage.licensedUnder}{' '}
          <strong>{copy.AboutPage.gNUGeneralPublicLicenseV30Or}</strong>
          {copy.AboutPage.text}
        </p>
        <ul
          style={{
            margin: 0,
            paddingLeft: 'var(--space-5)',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <li>
            <strong>{copy.AboutPage.lichessOrgChessground}</strong>{' '}
            {copy.AboutPage.interactiveChessboardUIGPL30Or}
          </li>
          <li>
            <strong>{copy.AboutPage.chessJs}</strong>{' '}
            {copy.AboutPage.moveGenerationAndRuleValidationBSD2}
          </li>
          <li>
            <strong>{copy.AboutPage.maia}</strong>{' '}
            {copy.AboutPage.openWeightHumanLikeChessNeuralNetwork}
          </li>
          <li>
            <strong>{copy.AboutPage.stockfish}</strong>{' '}
            {copy.AboutPage.openSourceChessEngineUsedForBlunder}
          </li>
          <li>
            <strong>{copy.presentation.motion}</strong>
            {copy.presentation.componentAnimationMIT}
          </li>
          <li>
            <strong>{copy.presentation.lenis}</strong>
            {copy.presentation.smoothScrollingOnExpressiveScreensMIT}
          </li>
          <li>
            <strong>{copy.presentation.frauncesInterJetBrainsMono}</strong>
            {copy.presentation.selfHostedFontsSILOpenFontLicense1}
          </li>
        </ul>
        <p>
          <a href="/THIRD_PARTY_NOTICES.txt">{copy.presentation.thirdPartyLicenceNotices}</a>
        </p>
      </div>
    </section>
  )
}
