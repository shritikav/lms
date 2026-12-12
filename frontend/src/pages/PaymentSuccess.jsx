import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { serverUrl } from '../App'

export default function PaymentSuccess() {
  const navigate = useNavigate()
  const { courseId } = useParams()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session_id')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId || !courseId) {
        setError("Invalid payment details.")
        setLoading(false)
        return
      }

      try {
        await axios.post(
          `${serverUrl}/api/payment/verify-payment`,
          { sessionId, courseId },
          { withCredentials: true }
        )
        setLoading(false)
      } catch (err) {
        console.error(err)
        setError(err.response?.data?.message || "Payment verification failed.")
        setLoading(false)
      }
    }

    if (sessionId) {
      verifyPayment()
    } else {
      setLoading(false)
      setError("No session ID found.")
    }
  }, [sessionId, courseId])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <h2 className="text-xl font-semibold text-gray-700">Verifying Payment...</h2>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="bg-white shadow-md rounded-lg p-8 max-w-xl text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Payment Verification Failed ⚠️</h1>
          <p className="text-gray-700 mb-6">{error}</p>
          <button onClick={() => navigate('/')} className="px-4 py-2 bg-gray-200 rounded">Back to Home</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="bg-white shadow-md rounded-lg p-8 max-w-xl text-center">
        <h1 className="text-2xl font-bold text-green-600 mb-4">Payment Successful 🎉</h1>
        <p className="text-gray-700 mb-6">Thank you for your purchase. Your enrollment is confirmed.</p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate('/enrolledcourses')} className="px-4 py-2 bg-blue-600 text-white rounded">Go to My Courses</button>
          <button onClick={() => navigate('/')} className="px-4 py-2 bg-gray-200 rounded">Back to Home</button>
        </div>
      </div>
    </div>
  )
}
