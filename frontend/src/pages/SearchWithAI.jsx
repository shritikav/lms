import { useMemo, useState } from 'react'
import { FaArrowLeftLong, FaMagnifyingGlass } from 'react-icons/fa6'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Nav from '../components/Nav'
import Card from '../components/Card'

const ignoredWords = new Set(['a', 'an', 'and', 'for', 'i', 'in', 'learn', 'me', 'of', 'on', 'the', 'to', 'with', 'want'])
const relatedTerms = {
  coding: ['programming', 'development', 'web'],
  design: ['ui', 'ux', 'designing'],
  data: ['analytics', 'science'],
  ai: ['artificial', 'intelligence', 'machine', 'learning'],
  beginner: ['basics', 'fundamentals', 'starting'],
  website: ['web', 'development'],
  websites: ['web', 'development'],
  app: ['application', 'development'],
  apps: ['application', 'development'],
}

function getSearchTerms(query) {
  return [...new Set(query.toLowerCase().match(/[a-z0-9]+/g) || [])]
    .filter(term => !ignoredWords.has(term))
    .flatMap(term => [term, ...(relatedTerms[term] || [])])
}

function SearchWithAI() {
  const navigate = useNavigate()
  const { courseData = [] } = useSelector(state => state.course)
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')

  const results = useMemo(() => {
    const terms = getSearchTerms(submittedQuery)
    if (!terms.length) return []

    return courseData
      .map(course => {
        const title = (course.title || '').toLowerCase()
        const category = (course.category || '').toLowerCase()
        const details = `${course.subTitle || ''} ${course.description || ''} ${course.level || ''}`.toLowerCase()
        const score = terms.reduce((total, term) => {
          if (title.includes(term)) return total + 4
          if (category.includes(term)) return total + 3
          if (details.includes(term)) return total + 1
          return total
        }, 0)
        return { course, score }
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.course)
  }, [courseData, submittedQuery])

  const handleSearch = event => {
    event.preventDefault()
    setSubmittedQuery(query.trim())
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav />
      <main className="mx-auto max-w-6xl px-5 pb-16 pt-32">
        <button onClick={() => navigate('/allcourses')} className="mb-8 flex items-center gap-2 text-gray-700 hover:text-black">
          <FaArrowLeftLong /> Back to courses
        </button>
        <section className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold md:text-4xl">Find a course with AI</h1>
          <p className="mt-3 text-gray-600">Describe what you want to learn, or enter a topic, skill, or course level.</p>
          <form onSubmit={handleSearch} className="mt-8 flex gap-2 rounded-xl border border-gray-300 bg-white p-2 shadow-sm">
            <input
              aria-label="Describe the course you are looking for"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="e.g. beginner course for building websites"
              className="min-w-0 flex-1 rounded-lg px-3 py-3 outline-none"
            />
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800">
              <FaMagnifyingGlass /> Search
            </button>
          </form>
        </section>

        {submittedQuery && (
          <section className="mt-12">
            <h2 className="mb-5 text-xl font-semibold">{results.length ? `${results.length} matching courses` : 'No matching courses found'}</h2>
            {results.length ? (
              <div className="flex flex-wrap justify-center gap-6 md:justify-start">
                {results.map(course => (
                  <Card key={course._id} thumbnail={course.thumbnail} title={course.title} price={course.price} category={course.category} id={course._id} reviews={course.reviews} />
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Try a broader topic such as web development, data, design, or AI.</p>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default SearchWithAI
