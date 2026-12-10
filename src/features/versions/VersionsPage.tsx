import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCloneVersions, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useToast } from '../../state/ToastContext'
import type { VersionsResponse } from '../../types'

export function VersionsPage() {
  const navigate = useNavigate()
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
          error: err instanceof Error ? err.message : copy.VersionsPage.unableToLoadCloneVersions,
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
      navigate(routes.progress.path, { state: { username } })
    } catch (err) {
      pushToast(err instanceof Error ? err.message : copy.VersionsPage.couldNotStartCloneUpdate, 'error')
    } finally {
      setUpdating(false)
    }
  }

  if (!username) {
    return (
      <section className="card" style={{ maxWidth: '540px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ marginTop: 0 }}>{copy.VersionsPage.noCloneVersionsYet}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.VersionsPage.importYourGamesAndTrainYourFirst}</p>
        <Link to={routes.home.path} className="btn btn-primary">
          {copy.VersionsPage.goToOnboarding}</Link>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="card" aria-busy="true">
        <p style={{ margin: 0 }}>{copy.VersionsPage.loadingCloneVersionsFor}{username}{copy.VersionsPage.text}</p>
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
          {copy.VersionsPage.retry}</button>
      </section>
    )
  }

  const versions = data?.versions ?? []
  const newGames = data?.newGamesSinceLastTrain ?? 0

  return (
    <section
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
          <h1 style={{ margin: 0 }}>{copy.VersionsPage.cloneVersionsFor}{username}</h1>
          <p
            style={{
              margin: 'var(--space-1) 0 0',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            {copy.VersionsPage.activeOnBoard}<strong>{selectedVersion}</strong> {copy.VersionsPage.text2}{' '}
            <span className="tabular-nums">{newGames}</span> {copy.VersionsPage.newGamesSinceLastTraining}</p>
        </div>

        {newGames >= 100 && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={updating}
            onClick={() => void handleUpdateClone()}
          >
            {updating ? copy.VersionsPage.startingUpdate : copy.VersionsPage.updateYourCloneNewGames(newGames)}
          </button>
        )}
      </div>

      {versions.length === 0 ? (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{copy.VersionsPage.noSavedCloneWeights}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {copy.VersionsPage.trainYourFirstCloneV1ToUnlock}</p>
          <Link to={routes.home.path} className="btn btn-primary">
            {copy.VersionsPage.buildV1}</Link>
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
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <strong style={{ fontSize: 'var(--text-lg)' }}>{ver.version}</strong>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      {ver.earlySignal && <span className="tag tag-warning">{copy.VersionsPage.earlySignal}</span>}
                      {isSelected && <span className="tag">{copy.VersionsPage.selected}</span>}
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                  >
                    {copy.VersionsPage.gamesUsed}{ver.gamesUsed} {copy.VersionsPage.match}{ver.fineTunedAccuracy.toFixed(1)}{copy.VersionsPage.base}{' '}
                    {ver.baselineAccuracy.toFixed(1)}{copy.VersionsPage.text3}</div>
                  <button
                    type="button"
                    className={idx === versions.length - 1 && newGames < 100 ? 'btn btn-primary' : 'btn btn-secondary'}
                    onClick={() => handlePlayVersion(ver.version)}
                  >
                    {isPastSelf ? copy.VersionsPage.playYourPastSelf(ver.version) : copy.VersionsPage.play(ver.version)}
                  </button>
                </div>
              )
            })}
          </div>

          <div className="card">
            <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>
              {copy.VersionsPage.versionComparison}</h2>
            {versions.length < 2 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {copy.VersionsPage.notEnoughDataYetTrainV2Once}</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{copy.VersionsPage.version}</th>
                      <th>{copy.VersionsPage.heldOutAccuracy}</th>
                      <th>{copy.VersionsPage.openingShift}</th>
                      <th>{copy.VersionsPage.blunderRateGame}</th>
                      <th>{copy.VersionsPage.signal}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((ver) => (
                      <tr key={ver.version}>
                        <td>
                          <strong>{ver.version}</strong>
                        </td>
                        <td className="tabular-nums">{ver.fineTunedAccuracy.toFixed(1)}{copy.VersionsPage.text4}</td>
                        <td>{ver.topOpeningShift ?? '—'}</td>
                        <td className="tabular-nums">
                          {ver.blunderRatePerGame !== undefined
                            ? ver.blunderRatePerGame.toFixed(2)
                            : '—'}
                        </td>
                        <td>
                          {ver.earlySignal ? (
                            <span className="tag tag-warning">{copy.VersionsPage.earlySignal}</span>
                          ) : (
                            <span className="tag">{copy.VersionsPage.established}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
