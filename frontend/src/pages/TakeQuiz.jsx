import { useEffect, useState } from 'react'
import axios from 'axios'
import { FaArrowLeftLong } from 'react-icons/fa6'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { serverUrl } from '../App'

function TakeQuiz() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const [courseTitle, setCourseTitle] = useState('Course quiz')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const response = await axios.get(`${serverUrl}/api/quiz/${courseId}`, { withCredentials: true })
        setCourseTitle(response.data.courseTitle || 'Course quiz')
        setQuestions(response.data.questions || [])
        setAnswers(Array(response.data.questions?.length || 0).fill(null))
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Could not load this quiz.')
      } finally {
        setLoading(false)
      }
    }
    loadQuiz()
  }, [courseId])

  const submitQuiz = async event => {
    event.preventDefault()
    if (answers.some(answer => answer === null)) {
      toast.error('Please answer every question before submitting.')
      return
    }
    setSubmitting(true)
    try {
      const response = await axios.post(`${serverUrl}/api/quiz/${courseId}/submit`, { answers }, { withCredentials: true })
      setResult(response.data)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Could not submit your answers.')
    } finally {
      setSubmitting(false)
    }
  }

  const downloadCertificate = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/certificate/${courseId}`, {
        withCredentials: true,
        responseType: 'blob'
      })
      const fileUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = fileUrl
      link.download = `${courseTitle}-certificate.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(fileUrl)
    } catch {
      toast.error('Could not download your certificate. Complete every lecture and pass the quiz first.')
    }
  }

  if (loading) return <p className="p-10 text-center">Loading quiz…</p>

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-3xl">
        <button onClick={() => navigate(`/viewlecture/${courseId}`)} className="mb-6 flex items-center gap-2 text-gray-700 hover:text-black">
          <FaArrowLeftLong /> Back to course
        </button>
        <h1 className="text-3xl font-bold">{courseTitle} quiz</h1>

        {error ? (
          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">{error}</p>
        ) : result ? (
          <section className="mt-6 space-y-4">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-lg font-semibold">Your score: {result.score} / {result.total}</p>
              <p className="text-gray-600">{Math.round((result.score / result.total) * 100)}% correct</p>
              {result.passed ? (
                <div className="mt-4 rounded-lg bg-green-50 p-4 text-green-800">
                  <p className="font-semibold">You passed! Your course certificate is ready.</p>
                  <button onClick={downloadCertificate} className="mt-3 rounded-lg bg-green-700 px-4 py-2 font-medium text-white">
                    Download certificate PDF
                  </button>
                </div>
              ) : (
                <div className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900">
                  <p>You need {result.passPercent}% to pass. Review the course and try again.</p>
                  <button onClick={() => { setResult(null); setAnswers(Array(questions.length).fill(null)); }} className="mt-3 rounded-lg bg-indigo-700 px-4 py-2 font-medium text-white">
                    Try quiz again
                  </button>
                </div>
              )}
            </div>
            {result.results.map((item, index) => (
              <article key={index} className={`rounded-xl border bg-white p-5 ${item.correct ? 'border-green-200' : 'border-red-200'}`}>
                <h2 className="font-semibold">{index + 1}. {item.question}</h2>
                <p className={`mt-2 text-sm font-medium ${item.correct ? 'text-green-700' : 'text-red-700'}`}>
                  {item.correct ? 'Correct' : `Correct answer: ${String.fromCharCode(65 + item.correctAnswer)}`}
                </p>
                {item.explanation && <p className="mt-2 text-sm text-gray-600">{item.explanation}</p>}
              </article>
            ))}
          </section>
        ) : questions.length ? (
          <form onSubmit={submitQuiz} className="mt-6 space-y-5">
            {questions.map((question, questionIndex) => (
              <fieldset key={questionIndex} className="space-y-3 rounded-xl border bg-white p-5 shadow-sm">
                <legend className="font-semibold">{questionIndex + 1}. {question.question}</legend>
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-gray-50">
                    <input type="radio" name={`answer-${questionIndex}`} checked={answers[questionIndex] === optionIndex} onChange={() => setAnswers(current => current.map((answer, index) => index === questionIndex ? optionIndex : answer))} />
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            <button type="submit" disabled={submitting} className="rounded-lg bg-indigo-700 px-5 py-3 font-medium text-white disabled:opacity-60">
              {submitting ? 'Checking…' : 'Submit answers'}
            </button>
          </form>
        ) : <p className="mt-6 text-gray-600">No quiz questions are available for this course yet.</p>}
      </div>
    </main>
  )
}

export default TakeQuiz
