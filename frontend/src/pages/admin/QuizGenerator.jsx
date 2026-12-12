import { useEffect, useState } from 'react'
import axios from 'axios'
import { FaArrowLeftLong, FaWandMagicSparkles } from 'react-icons/fa6'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { serverUrl } from '../../App'

const optionLetters = ['A', 'B', 'C', 'D']

function QuizGenerator() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const [courseTitle, setCourseTitle] = useState('Course')
  const [count, setCount] = useState(5)
  const [difficulty, setDifficulty] = useState('Intermediate')
  const [sourceText, setSourceText] = useState('')
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const loadSavedQuiz = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/quiz/${courseId}/manage`, { withCredentials: true })
        setCourseTitle(result.data.courseTitle || 'Course')
        setQuestions(result.data.questions || [])
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not load this course quiz.')
      }
    }
    loadSavedQuiz()
  }, [courseId])

  const generateQuiz = async event => {
    event.preventDefault()
    setLoading(true)
    try {
      const result = await axios.post(`${serverUrl}/api/quiz/${courseId}/generate`, {
        count: Number(count), difficulty, sourceText
      }, { withCredentials: true })
      setQuestions(result.data.questions)
      toast.success('Draft questions generated. Review them before saving.')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not generate questions.')
    } finally {
      setLoading(false)
    }
  }

  const updateQuestion = (questionIndex, changes) => {
    setQuestions(current => current.map((question, index) => index === questionIndex ? { ...question, ...changes } : question))
  }

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions(current => current.map((question, index) => {
      if (index !== questionIndex) return question
      const options = [...question.options]
      options[optionIndex] = value
      return { ...question, options }
    }))
  }

  const saveQuiz = async () => {
    setSaving(true)
    try {
      await axios.put(`${serverUrl}/api/quiz/${courseId}`, { questions }, { withCredentials: true })
      toast.success('Reviewed quiz saved for enrolled students.')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save the quiz.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-4xl">
        <button onClick={() => navigate(`/addcourses/${courseId}`)} className="mb-6 flex items-center gap-2 text-gray-700 hover:text-black">
          <FaArrowLeftLong /> Back to course details
        </button>
        <h1 className="text-3xl font-bold">Quiz Generator</h1>
        <p className="mt-2 text-gray-600">{courseTitle} · Generate a draft, check the answers, then save it for enrolled students.</p>
        <p className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">Quiz generation sends the course description, lesson titles, and any notes you enter to Google Gemini. Video contents are not transcribed.</p>

        <form onSubmit={generateQuiz} className="mt-7 space-y-5 rounded-2xl border bg-white p-5 shadow-sm md:p-7">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Number of questions
              <select value={count} onChange={event => setCount(event.target.value)} className="rounded-lg border px-3 py-2.5">
                {[3, 5, 8, 10, 12].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              Difficulty
              <select value={difficulty} onChange={event => setDifficulty(event.target.value)} className="rounded-lg border px-3 py-2.5">
                {['Beginner', 'Intermediate', 'Advanced'].map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Lesson notes or source material <span className="font-normal text-gray-500">Optional. The generator also uses the course description and lesson titles. Video contents are not transcribed.</span>
            <textarea value={sourceText} onChange={event => setSourceText(event.target.value)} maxLength={12000} rows={5} placeholder="Paste notes or lesson text to make questions more specific..." className="rounded-lg border px-3 py-2.5 font-normal" />
            <span className="text-right font-normal text-gray-500">{sourceText.length}/12,000</span>
          </label>
          <button type="submit" disabled={loading} className="flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-3 font-medium text-white hover:bg-indigo-800 disabled:opacity-60">
            <FaWandMagicSparkles /> {loading ? 'Generating draft…' : 'Generate quiz draft'}
          </button>
        </form>

        {questions.length > 0 && (
          <section className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Review questions ({questions.length})</h2>
              <button onClick={saveQuiz} disabled={saving} className="rounded-lg bg-black px-5 py-3 font-medium text-white disabled:opacity-60">
                {saving ? 'Saving…' : 'Save reviewed quiz'}
              </button>
            </div>
            {questions.map((question, questionIndex) => (
              <article key={questionIndex} className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
                <label className="block text-sm font-medium">Question {questionIndex + 1}
                  <textarea value={question.question} onChange={event => updateQuestion(questionIndex, { question: event.target.value })} rows={2} className="mt-2 w-full rounded-lg border px-3 py-2 font-normal" />
                </label>
                <div className="grid gap-3 md:grid-cols-2">
                  {question.options.map((option, optionIndex) => (
                    <label key={optionIndex} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                      <input type="radio" name={`correct-${questionIndex}`} checked={Number(question.correctAnswer) === optionIndex} onChange={() => updateQuestion(questionIndex, { correctAnswer: optionIndex })} />
                      <span className="font-semibold">{optionLetters[optionIndex]}</span>
                      <input aria-label={`Question ${questionIndex + 1}, option ${optionLetters[optionIndex]}`} value={option} onChange={event => updateOption(questionIndex, optionIndex, event.target.value)} className="min-w-0 flex-1 outline-none" />
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500">Select the radio button beside the correct answer.</p>
                <label className="block text-sm font-medium">Explanation
                  <textarea value={question.explanation || ''} onChange={event => updateQuestion(questionIndex, { explanation: event.target.value })} rows={2} className="mt-2 w-full rounded-lg border px-3 py-2 font-normal" />
                </label>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  )
}

export default QuizGenerator
