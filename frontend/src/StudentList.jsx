
import { useEffect, useState } from "react";

const API_URL = "http://localhost:8080/api/students";

function StudentList() {
  const [students, setStudents] = useState([]);
  const [studentName, setStudentName] = useState("");
  const [className, setClassName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadStudents() {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Student list load aagala.");
      }

      const data = await response.json();
      setStudents(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          studentName,
          className,
          dateOfBirth,
          parentName,
          phone
        })
      });

      if (!response.ok) {
        throw new Error(
          "Save failed. Backend response: " + response.status
        );
      }

      setMessage("Student saved successfully!");

      setStudentName("");
      setClassName("");
      setDateOfBirth("");
      setParentName("");
      setPhone("");

      await loadStudents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h2>Add Student</h2>

      <form onSubmit={handleSubmit}>
        <p>
          <input
            placeholder="Student Name"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            required
          />
        </p>

        <p>
          <input
            placeholder="Class"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            required
          />
        </p>

        <p>
          <label>Date of Birth: </label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            required
          />
        </p>

        <p>
          <input
            placeholder="Parent Name"
            value={parentName}
            onChange={(e) => setParentName(e.target.value)}
            required
          />
        </p>

        <p>
          <input
            type="tel"
            placeholder="Parent Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </p>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Student"}
        </button>
      </form>

      {message && <p>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <h2>Student List</h2>

      <button type="button" onClick={loadStudents}>
        Refresh List
      </button>

      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>ID</th>
            <th>Student Name</th>
            <th>Class</th>
            <th>Date of Birth</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>{student.id}</td>
              <td>{student.studentName}</td>
              <td>{student.className}</td>
              <td>{student.dateOfBirth}</td>
              <td>{student.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StudentList;
