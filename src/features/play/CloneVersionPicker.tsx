import { copy } from '../../content/copy'
import { errorMessage } from '../../content/errors'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCloneVersions } from '../../api/client'
import { routes } from '../../config/routes'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { CloneVersionInfo } from '../../types'

export function CloneVersionPicker({ locked }: { locked: boolean }) {
  const { username, selectedVersion, setSelectedVersion } = useActiveUser()
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<{
    username: string
    reload: number
    versions: CloneVersionInfo[]
    error?: string
  }>()
  useEffect(() => {
    if (!username) return
    let active = true
    void getCloneVersions(username)
      .then((data) => {
        if (active) setResult({ username, reload, versions: data?.versions ?? [] })
      })
      .catch((error) => {
        if (active)
          setResult({
            username,
            reload,
            versions: [],
            error: errorMessage(error, 'Could not load your clone versions.'),
          })
      })
    return () => {
      active = false
    }
  }, [username, reload])
  if (!username)
    return <p className="control-label">{copy.presentation.thisIsTheBaseOpponentImportYourGames}</p>
  if (!result || result.username !== username || result.reload !== reload)
    return (
      <p aria-busy="true" className="control-label">
        {copy.presentation.loadingCloneVersions}
      </p>
    )
  if (result.error)
    return (
      <div className="control-label">
        <p>
          {copy.presentation.cloneVersionsAreUnavailable}
          {result.error}
        </p>
        <button className="btn btn-ghost" onClick={() => setReload((n) => n + 1)}>
          {copy.presentation.reloadVersions}
        </button>
      </div>
    )
  if (!result.versions.length)
    return (
      <p className="control-label">
        {copy.presentation.noTrainedVersionIsAvailable}
        <Link to={routes.versions.path}>{copy.presentation.checkMyClone}</Link>
      </p>
    )
  return (
    <div>
      <label className="control-label" htmlFor="play-version">
        {copy.presentation.cloneVersion}
      </label>
      <select
        id="play-version"
        className="select"
        disabled={locked}
        value={selectedVersion}
        onChange={(e) => setSelectedVersion(e.target.value)}
      >
        {!result.versions.some((v) => v.version === selectedVersion) && (
          <option value={selectedVersion}>
            {selectedVersion}
            {copy.presentation.unavailable}
          </option>
        )}
        {result.versions.map((v) => (
          <option key={v.version} value={v.version}>
            {v.version}
            {v.version === result.versions.at(-1)?.version ? ' · latest' : ' · past self'}
          </option>
        ))}
      </select>
      {locked && <p className="control-label">{copy.presentation.startANewGameToChangeVersions}</p>}
    </div>
  )
}
