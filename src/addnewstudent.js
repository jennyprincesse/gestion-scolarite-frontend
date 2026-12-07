// addnewstudent.js — REPURPOSED
// Clicking "ADD NEW STUDENT" from the Students menu now goes
// straight to Fees > Register New Student. Students can only
// be created through fee registration.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function AddStudents() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/fees/register', { replace: true });
  }, [navigate]);

  return null;
}

export default AddStudents;
