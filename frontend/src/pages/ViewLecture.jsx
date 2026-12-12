import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FaPlayCircle } from 'react-icons/fa';
import { FaArrowLeftLong } from "react-icons/fa6";
import { FaCheckCircle } from "react-icons/fa";
import { toast } from 'react-toastify';
import { serverUrl } from '../App';

function ViewLecture() {
  const { courseId } = useParams();
  const location = useLocation();
  const { courseData } = useSelector((state) => state.course);
  const { userData } = useSelector((state) => state.user);
  const selectedCourse = courseData?.find((course) => course._id === courseId);
  const navigate = useNavigate();
  const [lectures, setLectures] = useState([]);
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasFullAccess, setHasFullAccess] = useState(false);
  const [progress, setProgress] = useState(null);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const previewOnly = location.pathname.startsWith('/preview/');

  const courseCreator = userData?._id === (selectedCourse?.creator?._id || selectedCourse?.creator)
    ? userData
    : null;

  const goBack = () => {
    if (previewOnly) {
      navigate(`/viewcourse/${courseId}`);
    } else if (userData?.role === 'student') {
      navigate('/enrolledcourses');
    } else {
      navigate(`/addcourses/${courseId}`);
    }
  };

  useEffect(() => {
    if (!selectedCourse) return;
    let cancelled = false;

    const loadLectures = async () => {
      setLoading(true);
      try {
        let availableLectures;
        if (!previewOnly) {
          const result = await axios.get(
            `${serverUrl}/api/course/getcourselectures/${courseId}`,
            { withCredentials: true }
          );
          availableLectures = result.data.lectures || [];
          if (!cancelled) setHasFullAccess(true);
          if (userData?.role === 'student') {
            try {
              const progressResult = await axios.get(`${serverUrl}/api/progress/${courseId}`, { withCredentials: true });
              if (!cancelled) setProgress(progressResult.data);
            } catch (progressError) {
              if (!cancelled) {
                const message = progressError.response?.status === 404
                  ? 'Course progress API was not found. Redeploy the latest backend on Render.'
                  : !progressError.response
                    ? 'Could not reach the progress API. Check the Render deployment and CLIENT_URL settings.'
                    : progressError.response.data?.message || 'Could not load course progress.';
                toast.error(message);
              }
            }
          }
        } else {
          availableLectures = (selectedCourse.lectures || []).filter(lecture => lecture.isPreviewFree);
          if (!cancelled) {
            setHasFullAccess(false);
            setProgress(null);
          }
        }

        if (!cancelled) {
          setLectures(availableLectures);
          setSelectedLecture(availableLectures[0] || null);
        }
      } catch (error) {
        if (!cancelled && !previewOnly && error.response?.status === 403) {
          const previewLectures = (selectedCourse.lectures || []).filter(lecture => lecture.isPreviewFree);
          setHasFullAccess(false);
          setProgress(null);
          setLectures(previewLectures);
          setSelectedLecture(previewLectures[0] || null);
        } else if (!cancelled) {
          setLectures([]);
          setSelectedLecture(null);
          toast.error(error.response?.data?.message || 'Could not load course lectures.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLectures();
    return () => { cancelled = true; };
  }, [selectedCourse, previewOnly, courseId, userData?.role]);

  const markLectureComplete = async () => {
    if (!selectedLecture || savingCompletion) return;
    setSavingCompletion(true);
    try {
      const result = await axios.post(
        `${serverUrl}/api/progress/${courseId}/lectures/${selectedLecture._id}/complete`,
        {},
        { withCredentials: true }
      );
      setProgress(result.data);
      toast.success('Lecture marked complete.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save lecture completion.');
    } finally {
      setSavingCompletion(false);
    }
  };

  const downloadCertificate = async () => {
    try {
      const response = await axios.get(`${serverUrl}/api/certificate/${courseId}`, {
        withCredentials: true,
        responseType: 'blob'
      });
      const fileUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = `${selectedCourse?.title || 'course'}-certificate.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(fileUrl);
    } catch (error) {
      toast.error('Could not download your certificate. Complete every lecture and pass the quiz first.');
    }
  };

  const completedLectureIds = new Set(progress?.completedLectureIds || []);
  const selectedLectureIsComplete = selectedLecture && completedLectureIds.has(String(selectedLecture._id));

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col md:flex-row gap-6">
      <div className="w-full md:w-2/3 bg-white rounded-2xl shadow-md p-6 border border-gray-200">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-5 text-gray-800">
            <FaArrowLeftLong className="text-black w-[22px] h-[22px] cursor-pointer" onClick={goBack} />
            {selectedCourse?.title}
          </h1>
          <div className="mt-2 flex gap-4 text-sm text-gray-500 font-medium">
            <span>Category: {selectedCourse?.category}</span>
            <span>Level: {selectedCourse?.level}</span>
          </div>
        </div>

        <div className="aspect-video bg-black rounded-xl overflow-hidden mb-4 border border-gray-300">
          {selectedLecture?.videoUrl ? (
            <video src={selectedLecture.videoUrl} controls playsInline className="w-full h-full object-contain" />
          ) : (
            <div className="flex items-center justify-center h-full text-white text-center px-4">
              {loading ? 'Loading lectures…' : 'No playable lecture is available yet.'}
            </div>
          )}
        </div>

        <h2 className="text-lg font-semibold text-gray-800">{selectedLecture?.lectureTitle}</h2>
        {hasFullAccess && userData?.role === 'student' && selectedLecture && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              onClick={markLectureComplete}
              disabled={savingCompletion || selectedLectureIsComplete}
              className="rounded-lg bg-indigo-700 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {selectedLectureIsComplete ? 'Lecture completed' : savingCompletion ? 'Saving…' : 'Mark lecture complete'}
            </button>
            {selectedLectureIsComplete && <FaCheckCircle className="text-green-600" aria-label="Completed" />}
          </div>
        )}
        {hasFullAccess && userData?.role === 'student' && progress && (
          <div className="mt-5 rounded-xl border bg-gray-50 p-4">
            <p className="font-semibold text-gray-800">
              Lecture progress: {progress.completedLectureIds.length} / {lectures.length}
            </p>
            {!progress.allLecturesCompleted ? (
              <p className="mt-1 text-sm text-gray-600">Mark each lecture complete to unlock the course quiz.</p>
            ) : !progress.quizPassed ? (
              <button onClick={() => navigate(`/quiz/${courseId}`)} className="mt-3 rounded-lg bg-indigo-700 px-4 py-2 font-medium text-white">
                All lectures complete — take the quiz
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-sm font-medium text-green-700">Course complete and quiz passed!</p>
                <button onClick={downloadCertificate} className="rounded-lg bg-green-700 px-4 py-2 font-medium text-white">
                  Download certificate PDF
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="w-full md:w-1/3 bg-white rounded-2xl shadow-md p-6 border border-gray-200 h-fit">
        <h2 className="text-xl font-bold mb-4 text-gray-800">{hasFullAccess ? 'All Lectures' : 'Preview Lectures'}</h2>
        <div className="flex flex-col gap-3 mb-6">
          {loading ? (
            <p className="text-gray-500">Loading lectures…</p>
          ) : lectures.length ? (
            lectures.map(lecture => (
              <button
                key={lecture._id}
                onClick={() => setSelectedLecture(lecture)}
                className={`flex items-center justify-between p-3 rounded-lg border transition text-left ${
                  selectedLecture?._id === lecture._id ? 'bg-gray-200 border-gray-500' : 'hover:bg-gray-50 border-gray-300'
                }`}
              >
                <span className="text-sm font-semibold text-gray-800">{lecture.lectureTitle}</span>
                <span className="flex items-center gap-2">
                  {hasFullAccess && completedLectureIds.has(String(lecture._id)) && <FaCheckCircle className="text-green-600" />}
                  <FaPlayCircle className="text-black text-xl" />
                </span>
              </button>
            ))
          ) : (
            <p className="text-gray-500">No preview lectures are available. Enroll in the course to watch all lectures.</p>
          )}
        </div>

        {courseCreator && (
          <div className="mt-4 border-t pt-4">
            <h3 className="text-md font-semibold text-gray-700 mb-3">Instructor</h3>
            <div className="flex items-center gap-4">
              <img src={courseCreator.photoUrl || '/default-avatar.png'} alt="Instructor" className="w-14 h-14 rounded-full object-cover border" />
              <div>
                <h4 className="text-base font-medium text-gray-800">{courseCreator.name}</h4>
                <p className="text-sm text-gray-600">{courseCreator.description || 'No bio available.'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ViewLecture;
