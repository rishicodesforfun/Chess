import { useOutletContext } from 'react-router-dom'
import { routeAt } from '../config/routes'
import { copy } from '../content/copy'
import { useLocation } from 'react-router-dom'

export function PlaceholderPage() {
  const route = routeAt(useLocation().pathname)!
  const { goBack } = useOutletContext<{ goBack: () => void }>()
  return (
    <section className="placeholder-page">
      <span className="tag">{copy.soon}</span>
      <h1>{route.label}</h1>
      <p>{route.description}</p>
      <p className="privacy-note">{copy.planned(route.day)}</p>
      <button type="button" className="btn btn-primary" onClick={goBack}>
        {copy.backToPrevious}
      </button>
    </section>
  )
}
