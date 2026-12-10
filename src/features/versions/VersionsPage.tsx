import { errorMessage } from '../../content/errors'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getCloneVersions, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useToast } from '../../state/ToastContext'
import type { ExportedClonePayload, VersionsResponse } from '../../types'

import { VersionsCompare } from './VersionsCompare'
import './versions.css'

export function VersionsPage() {
  const navigate = useNavigate()
  const comparing = useLocation().pathname === routes.compare.path
  const { username, selectedVersion, setSelectedVersion } = useActiveUser()
  const { pushToast } = useToast()

  const [result, setResult] = useState<{
    username: string
    reloadKey: number
    data: VersionsResponse | null
    error: string | null
  } | null>(null)
  const [updating, setUpdating] = useState(false)

  const [reloadKey, setReloadKey] = useState(0)
  const loading = result?.username !== username || result?.reloadKey !== reloadKey
  const data = result?.data
  const error = result?.error

  useEffect(() => {
    if (!username) return
    let cancelled = false

    void (async () => {
      try {
        const res = await getCloneVersions(username)
        if (cancelled) return
        setResult({ username, reloadKey, data: res, error: null })
      } catch (err) {
        if (cancelled) return
        setResult({
          username,
          reloadKey,
          data: null,
          error: errorMessage(err, copy.VersionsPage.unableToLoadCloneVersions),
        })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [username, reloadKey])

  const handlePlayVersion = (version: string) => {
    setSelectedVersion(version)
    pushToast(copy.VersionsPage.selectedClone(version), 'success')
    navigate(`${routes.play.path}?mode=clone`)
  }

  const handleUpdateClone = async () => {
    if (!username) return
    setUpdating(true)
    try {
      await startCloneJob(username, 'lichess')
      try {
        localStorage.setItem('playyourself.job.v1', username)
      } catch {
        /* Job remains reachable via progress. */
      }
      navigate(routes.progress.path, { state: { username } })
    } catch (err) {
      pushToast(errorMessage(err, copy.VersionsPage.couldNotStartCloneUpdate), 'error')
    } finally {
      setUpdating(false)
    }
  }

  if (!username) {
    return (
      <section className="empty-state" style={{ maxWidth: '540px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ marginTop: 0 }}>{copy.VersionsPage.noCloneVersionsYet}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.VersionsPage.importYourGamesAndTrainYourFirst}
        </p>
        <Link to={routes.home.path} className="btn btn-primary">
          {copy.VersionsPage.goToOnboarding}
        </Link>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="empty-state" aria-busy="true">
        <h1>{copy.presentation.myClone}</h1>
        <p style={{ margin: 0 }}>
          {copy.VersionsPage.loadingCloneVersionsFor}
          {username}
          {copy.VersionsPage.text}
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="card" role="alert">
        <h1 style={{ marginTop: 0 }}>{copy.VersionsPage.couldNotLoadVersions}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setReloadKey((k) => k + 1)
          }}
        >
          {copy.VersionsPage.retry}
        </button>
      </section>
    )
  }

  const versions = data?.versions ?? []
  const newGames = data?.newGamesSinceLastTrain ?? 0
  const exportMetadata = () => {
    const version = versions.find((v) => v.version === selectedVersion) ?? versions.at(-1)
    if (!version) return
    const payload: ExportedClonePayload = {
      formatVersion: 1,
      username,
      version: version.version,
      exportedAt: new Date().toISOString(),
      metadata: version,
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `${username}-${version.version}-metadata.json`
    link.click()
    URL.revokeObjectURL(url)
  }
  if (comparing)
    return (
      <section className="versions-page">
        <div className="page-heading">
          <p className="section-label">{copy.presentation.mYCLONE}</p>
          <h1>{copy.presentation.compareVersions}</h1>
        </div>
        <VersionsCompare versions={versions} />
        <Link to={routes.versions.path}>{copy.presentation.viewAllVersions}</Link>
      </section>
    )

  return (
    <section
      className="versions-page"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}
      aria-label={copy.VersionsPage.cloneVersions}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>
            {copy.VersionsPage.cloneVersionsFor}
            {username}
          </h1>
          <p
            style={{
              margin: 'var(--space-1) 0 0',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            {copy.VersionsPage.activeOnBoard}
            <strong>{selectedVersion}</strong> {copy.VersionsPage.text2}{' '}
            <span className="tabular-nums">{newGames}</span>{' '}
            {copy.VersionsPage.newGamesSinceLastTraining}
          </p>
        </div>

        {newGames >= 100 && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={updating}
            onClick={() => void handleUpdateClone()}
          >
            {updating
              ? copy.VersionsPage.startingUpdate
              : copy.VersionsPage.updateYourCloneNewGames(newGames)}
          </button>
        )}
      </div>

      {versions.length === 0 ? (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{copy.VersionsPage.noSavedCloneWeights}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {copy.VersionsPage.trainYourFirstCloneV1ToUnlock}
          </p>
          <Link to={routes.home.path} className="btn btn-primary">
            {copy.VersionsPage.buildV1}
          </Link>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            {versions.map((ver, idx) => {
              const isPastSelf = idx < versions.length - 1
              const isSelected = ver.version === selectedVersion
              return (
                <div
                  key={ver.version}
                  className="card version-card"
                  style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <strong className="clone-label" style={{ fontSize: 'var(--text-lg)' }}>
                      {ver.version}
                    </strong>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      {ver.earlySignal && (
                        <span className="tag tag-warning">{copy.VersionsPage.earlySignal}</span>
                      )}
                      {isSelected && <span className="tag">{copy.VersionsPage.selected}</span>}
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                  >
                    {copy.VersionsPage.gamesUsed}
                    {ver.gamesUsed} {copy.VersionsPage.match}
                    {ver.fineTunedAccuracy.toFixed(1)}
                    {copy.VersionsPage.base} {ver.baselineAccuracy.toFixed(1)}
                    {copy.VersionsPage.text3}
                  </div>
                  <time dateTime={ver.createdAt}>
                    {copy.presentation.created}
                    {new Date(ver.createdAt).toLocaleDateString()}
                  </time>
                  <button
                    type="button"
                    className={
                      idx === versions.length - 1 && newGames < 100
                        ? 'btn btn-primary'
                        : 'btn btn-secondary'
                    }
                    onClick={() => handlePlayVersion(ver.version)}
                  >
                    {isPastSelf
                      ? copy.VersionsPage.playYourPastSelf(ver.version)
                      : copy.VersionsPage.play(ver.version)}
                  </button>
                </div>
              )
            })}
          </div>

          <div className="tool-section">
            <h2>{copy.presentation.everyVersionIsADifferentYou}</h2>
            <p>{copy.presentation.compareSavedClonesWithoutOverwritingYourPastSelf}</p>
            <Link className="btn btn-secondary" to={routes.compare.path}>
              {copy.presentation.compareVersions}
            </Link>
          </div>
        </>
      )}
      <div className="version-transfer">
        <p>{copy.presentation.metadataFilesContainVersionDetailsNotTrainedModel}</p>
        <button className="btn btn-secondary" disabled={!versions.length} onClick={exportMetadata}>
          {copy.presentation.exportVersionMetadata}
        </button>
        <Link className="btn btn-secondary" to={`${routes.settings.path}#local-data`}>
          {copy.presentation.importVersionMetadata}
        </Link>
        <Link to={routes.export.path}>{copy.presentation.completeCloneTransferSoon}</Link>
      </div>
    </section>
  )
}
