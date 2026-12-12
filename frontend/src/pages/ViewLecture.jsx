import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FaPlayCircle } from 'react-icons/fa';
import { FaArrowLeftLong } from "react-icons/fa6";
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

  const hasFullAccess = useMemo(() => {
    if (location.pathname.startsWith('/preview/')) return false;
    if (!selectedCourse || !userData?._id) return false;
    const creatorId = selectedCourse.creator?._id || selectedCourse.creator;
    const isCreator = String(creatorId) === String(userData._id);
    const isEnrolled = userData.enrolledCourses?.some(enrollment =>
      String(enrollment?._id || enrollment) === String(courseId)
    );
    return isCreator || isEnrolled;
  }, [selectedCourse, userData, courseId, location.pathname]);

  const courseCreator = userData?._id === (selectedCourse?.creator?._id || selectedCourse?.creator)
    ? userData
    : null;

  useEffect(() => {
    if (!selectedCourse) return;
    let cancelled = false;

    const loadLectures = async () => {
      setLoading(true);
      try {
        let availableLectures;
        if (hasFullAccess) {
          const result = await axios.get(
            `${serverUrl}/api/course/getcourselectures/${courseId}`,
            { withCredentials: true }
          );
          availableLectures = result.data.lectures || [];
        } else {
          availableLectures = (selectedCourse.lectures || []).filter(lecture => lecture.isPreviewFree);
        }

        if (!cancelled) {
          setLectures(availableLectures);
          setSelectedLecture(availableLectures[0] || null);
        }
      } catch (error) {
        if (!cancelled) {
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
  }, [selectedCourse, hasFullAccess, courseId]);

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col md:flex-row gap-6">
      <div className="w-full md:w-2/3 bg-white rounded-2xl shadow-md p-6 border border-gray-200">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-5 text-gray-800">
            <FaArrowLeftLong className="text-black w-[22px] h-[22px] cursor-pointer" onClick={() => navigate(-1)} />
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
                <FaPlayCircle className="text-black text-xl" />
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
